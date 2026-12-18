import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  CSSDOC_MODEL_SCHEMA_VERSION,
  CssDocConfiguration,
  CssDocTagDefinition,
  type CssDocEntry,
  parseCssDocs,
  toJson,
} from "@cssdoc/core";
import { ArkErrors, createModelJsonSchemas, validateCssDocModel } from "@cssdoc/core/schema";
import type { CssDocModelSnapshot } from "@cssdoc/core/schema";
import { createIndex } from "@cssdoc/index";
import { Ajv } from "ajv";
import { expect, test } from "vite-plus/test";

import { cssDocEntrySchema, cssDocSchema, renderJson, writeJson } from "../src/index.ts";

const CSS = `
/**
 * @component button - The primary action control.
 * @annotation 1 - Keep the focus ring visible.
 * @ref 1
 * @sealed
 * @modifier -color-secondary — A lower-emphasis action.
 * @cssstate loading — Awaiting a response.
 * @token --r — The corner radius token.
 * @remarks usage - Import the sheet and apply the class.
 * @remarks compat - Uses :state(); needs a recent browser.
 * @related link — A textual action.
 */
.button { border-radius: var(--r); }
.button.-color-secondary { color: blue; }
.button:state(loading) { opacity: 0.5; }
@property --button-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }
@keyframes spin { to { rotate: 360deg; } }
`;

const validateModel = new Ajv({ allErrors: true }).compile<CssDocModelSnapshot>(cssDocSchema);

test("serializes typed custom blocks with their portable contracts and private content removed", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      allowMultiple: true,
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["low", "high"] },
        inlineTags: ["private"],
      },
    }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "boilerplate", syntaxKind: "block" }),
  );
  const entries = parseCssDocs(
    `/** @component card
 * @priority high - See {@link secret | details}.
 * @priority urgent - Invalid.
 * @priority low {@private} - Private.
 * @boilerplate - Additional context.
 */ .card {}
/** @component secret {@private} */ .secret {}`,
    { configuration },
  );
  const json = renderJson(entries, { configuration });
  const model: unknown = JSON.parse(json);

  expect(validateModel(model)).toBe(true);

  if (!validateModel(model)) throw new Error("Generated model failed validation.");

  const data = model.entries[0].customBlockData!;

  expect(data.declarations).toMatchObject([{ identity: "example/priority", revision: 1 }]);
  expect(data.occurrences.map(({ state }) => state)).toEqual(["valid", "invalid", "untyped"]);
  expect(data.occurrences[0]).toMatchObject({ value: "high", prose: "See details." });
  expect(json).not.toContain("secret");
  expect(json).not.toContain("Private.");
});

test("serializes only publicly resolvable selector contexts", () => {
  const [owner, visible, hidden] = parseCssDocs(
    `/** @component card */ .card {}
/** @component button */ .button {}
/** @component secret {@private} */ .secret {}`,
    { fileName: "components.css" },
  );
  owner.selectorContexts = ["button", "secret"].map((name) => ({
    target: { name, kind: "component", sourceKey: "components.css" },
    start: 5,
    end: 14,
  }));
  const model: unknown = JSON.parse(renderJson([owner, visible, hidden]));

  expect(validateModel(model)).toBe(true);

  if (!validateModel(model)) throw new Error("Generated model failed validation.");

  expect(model.entries[0].selectorContexts?.map(({ target }) => target.name)).toEqual(["button"]);
  expect(JSON.stringify(model)).not.toContain("secret");
});

test("removes stale generated record files and optional indexes without touching authored files", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-stale-"));
  try {
    writeJson({
      css: "/** @component secret */ .secret {}",
      sourceKey: "card.css",
      outDir,
      perRecord: true,
      schema: true,
    });
    writeFileSync(join(outDir, "records", "authored.json"), "keep");
    writeJson({ css: "/** @component public */ .public {}", sourceKey: "card.css", outDir });

    expect(existsSync(join(outDir, "records", "secret.json"))).toBe(false);
    expect(existsSync(join(outDir, "index.json"))).toBe(false);
    expect(existsSync(join(outDir, "model.schema.json"))).toBe(false);
    expect(readFileSync(join(outDir, "records", "authored.json"), "utf8")).toBe("keep");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects unsafe JSON manifests before modifying output", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-manifest-"));
  try {
    writeFileSync(join(outDir, "model.json"), "keep");
    writeFileSync(
      join(outDir, ".cssdoc-json-pages.json"),
      JSON.stringify({ version: 1, pages: ["model.json"] }),
    );

    expect(() => writeJson({ css: "", sourceKey: "card.css", outDir })).toThrow(
      /Invalid CSS page manifest/u,
    );
    expect(readFileSync(join(outDir, "model.json"), "utf8")).toBe("keep");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

function parseModel(json: string): CssDocEntry[] {
  const value: unknown = JSON.parse(json);
  if (!validateModel(value)) {
    throw new Error(`Invalid model JSON: ${JSON.stringify(validateModel.errors)}`);
  }
  return value.entries;
}

function snapshot(entries: readonly unknown[]): unknown {
  return { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries };
}

test("serializes and validates dynamic part-family metadata", () => {
  const css =
    "/** @component card\n * @part .card__item-* - Dynamic items.\n */ .card {} .card__item-aaaa {}";
  const start = css.indexOf("aaaa");
  const entries = parseCssDocs(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(parseModel(renderJson(entries))[0].parts).toContainEqual(
    expect.objectContaining({ name: "card__item-*", pattern: true, description: "Dynamic items." }),
  );
});

test("resolves embedded interpolations before writing the model", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-interpolation-"));
  try {
    const result = writeJson({
      css: "/** @component card */ const style = css`.card {} .card--${size} {}`;",
      sourceKey: "card.js",
      lang: "js",
      outDir,
      resolveInterpolations: (_source, projection) =>
        projection.interpolations.map((range) => ({ ...range, kind: "literal", value: "big" })),
    });

    expect(parseModel(readFileSync(result.modelPath, "utf8"))[0].modifiers).toMatchObject([
      { name: "card--big" },
    ]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("public JSON doesn't expose private relationship targets or their prose headers", () => {
  const entries = parseCssDocs(`/** @component parent
 * @related secret - Secret relation.
 * @member secret
 */ .parent {}
/** @component secret {@private} */ .secret {}`);
  const json = renderJson(entries);

  expect(json).not.toContain("secret");
  expect(parseModel(json)[0]?.related).toEqual([]);
  expect(parseModel(json)[0]?.members).toEqual([]);
});

test("public JSON projects private links before aggregate, record, and index output", () => {
  const css = `/** @component visible - Read {@link secret | **Authored**} and {@link secret}.
 * @remarks - Read {@link other} as well.
 * @example docs - {@link secret | [literal](https://example.test)}
 */ .visible {}
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`;
  const index = createIndex(css, { file: "card.css" });
  const lookup = { workspace: { complete: true, sources: [{ index, sourceKey: "card.css" }] } };
  const options = { lookupFor: () => lookup };
  const original = JSON.stringify(index.entries);
  const aggregate = parseModel(renderJson(index.entries, options));

  expect(aggregate).toHaveLength(2);

  const visible = aggregate.find((entry) => entry.name === "visible")!;

  expect(visible.summary).toBe("Read **Authored** and reference.");
  expect(visible.remarks).toBe("Read {@link other} as well.");
  expect(visible.examples.map((example) => example.text)).toEqual([
    "[literal](https://example.test)",
  ]);
  expect(JSON.stringify(visible)).not.toContain("{@link secret");
  expect(JSON.stringify(index.entries)).toBe(original);
  expect(new Ajv().compile(cssDocSchema)(snapshot(aggregate))).toBe(true);

  for (const input of [{ entries: index.entries }, { css, sourceKey: "card.css" }]) {
    const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-link-"));
    const output = writeJson({ ...input, ...options, outDir, perRecord: true });

    expect(parseModel(readFileSync(output.modelPath, "utf8"))).toEqual(
      aggregate.toSorted((a, b) => a.name.localeCompare(b.name)),
    );

    const record: unknown = JSON.parse(
      readFileSync(join(outDir, "records", "visible.json"), "utf8"),
    );

    expect(record).toEqual(snapshot([visible]));
    expect(new Ajv().compile(cssDocSchema)(record)).toBe(true);
    expect(output.entries.find((entry) => entry.name === "visible")).toMatchObject(visible);

    const rows: unknown = JSON.parse(readFileSync(output.indexPath!, "utf8"));

    expect(rows).toContainEqual(
      expect.objectContaining({ name: "visible", summary: "Read **Authored** and reference." }),
    );
    expect(readFileSync(output.indexPath!, "utf8")).not.toContain("{@link secret");
  }

  expect(renderJson(index.entries, { includePrivate: true })).toContain("{@link secret");
  expect(parseModel(renderJson(index.entries))).toEqual(aggregate);

  const incomplete = renderJson(index.entries, {
    lookupFor: () => ({ workspace: { complete: false, sources: [{ index }] } }),
  });

  expect(incomplete).not.toContain("{@link secret");
  expect(parseModel(incomplete)[0].summary).toContain("reference");
});

test("requires a single identified source for JSON output", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-source-"));
  try {
    expect(() => writeJson({ css: CSS, outDir })).toThrow(/sourceKey/u);
    expect(() => writeJson({ css: CSS, sourceKey: "../card.css", outDir })).toThrow(/sourceKey/u);
    expect(() =>
      // @ts-expect-error Arrays are rejected for single-source builds.
      writeJson({ css: [CSS], sourceKey: "card.css", outDir }),
    ).toThrow(/single source/u);
    expect(() => writeJson({ entries: [], css: CSS, sourceKey: "card.css", outDir })).toThrow(
      /either entries/u,
    );
    expect(() => writeJson({ outDir })).toThrow(/required/u);
    expect(writeJson({ css: CSS, sourceKey: "card.css", outDir }).entries[0].source?.file).toBe(
      "card.css",
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renders missing links as labels with default options", () => {
  const entries = parseCssDocs(
    "/** @component button - See {@link missing | details}. */ .button {}",
  );
  const [entry] = parseModel(renderJson(entries));

  expect(entry.summary).toBe("See details. ");
  expect(JSON.stringify(entry)).not.toContain("{@link missing");
});

test("default public JSON retains resolved structured links on parsed prose", () => {
  const entries = parseCssDocs(`/** @component button - 😀 See {@link card | details}.
 * @example - Visit {@link url("https://example.test") | guide}.
 */ .button {}
/** @component card */ .card {}`);
  const [entry] = parseModel(renderJson(entries));
  const body = entry.prose?.find((item) => item.field === "summary");

  expect(body?.links).toMatchObject([
    { start: 7, label: "details", status: "resolved", target: { name: "card" } },
  ]);
  expect(body?.text.slice(body.links![0].start, body.links![0].end)).toBe("{@link card | details}");
  expect(entry.examples[0].prose?.links).toMatchObject([
    { label: "guide", target: { url: "https://example.test" }, status: "resolved" },
  ]);
});

test("JSON retains structured deprecation prose and resolved links", () => {
  const entries = parseCssDocs(`/** @component button
 * @deprecated - Use {@link card | cards} instead.
 */ .button {}
/** @component card */ .card {}`);
  const [entry] = parseModel(renderJson(entries));
  const body = entry.prose?.find((item) => item.tag === "deprecated");

  expect(entry.deprecated).toContain("{@link card | cards}");
  expect(body?.text).toContain("Use {@link card | cards} instead.");
  expect(body?.links).toMatchObject([
    { label: "cards", status: "resolved", target: { name: "card" } },
  ]);
  expect(body?.text.slice(body.links![0].start, body.links![0].end)).toBe("{@link card | cards}");
});

test("JSON retains replacement references separately from deprecation guidance", () => {
  const entries = parseCssDocs(`/** @component button
 * @deprecated card - Use the new layout.
 */ .button {}
/** @component card */ .card {}`);
  const [entry] = parseModel(renderJson(entries));

  expect(entry.deprecatedReplacement).toBe("card");
  expect(entry.deprecated).toBe("Use the new layout.");
});

test("JSON removes private link targets from deprecation prose", () => {
  const entries = parseCssDocs(`/** @component button
 * @deprecated - Use {@link secret | the replacement}.
 */ .button {}
/** @component secret {@private} */ .secret {}`);
  const json = renderJson(entries);

  expect(json).not.toContain("secret");

  const [entry] = parseModel(json);

  expect(entry.deprecated).toContain("the replacement");
  expect(entry.prose?.find((body) => body.tag === "deprecated")?.text).toContain("the replacement");
});

test("public JSON omits inherited private-base prose while internal output retains it", () => {
  const entries = parseCssDocs(`/** @component base {@private} - Secret summary.
 * @example - Secret example.
 */ .base {}
/** @component child
 * @extends base
 */ .child {}`);
  const publicEntries = parseModel(renderJson(entries));

  expect(publicEntries).toHaveLength(1);
  expect(publicEntries[0].name).toBe("child");
  expect(publicEntries[0].summary).toBeUndefined();
  expect(publicEntries[0].examples).toEqual([]);
  expect(JSON.stringify(publicEntries)).not.toContain("Secret");

  const internalEntries = parseModel(renderJson(entries, { includePrivate: true }));

  expect(internalEntries.find(({ name }) => name === "child")?.summary).toBe("Secret summary.");
  expect(internalEntries.find(({ name }) => name === "child")?.examples[0].text).toBe(
    "Secret example.",
  );
});

test("public JSON projects metadata-free legacy examples", () => {
  const css = `/** @component visible
 * @example docs - See {@link component:card}.
 */ .visible {}
/** @component card {@private} */ .card {}`;
  const index = createIndex(css);
  index.entries[0].examples.unshift({ text: "See {@link component:card}." });
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const projected = parseModel(renderJson(index.entries, { lookupFor: () => lookup }));
  const visible = projected.find((entry) => entry.name === "visible")!;

  expect(visible.examples.map((example) => example.text)).toEqual([
    "See reference.",
    "See reference.",
  ]);
  expect(JSON.stringify(visible)).not.toContain("component:card");
});

test("public JSON omits private annotation prose while preserving reference identity", () => {
  const entries = parseCssDocs(`/** @component card
 * @annotation 1 - Public explanation.
 * @annotation 2 {@private} - Private explanation.
 * @ref 1
 * @ref 2 {@private} - Private reference.
 */ .card {}`);
  const output = parseModel(renderJson(entries))[0];

  expect(output.annotations).toEqual([{ ref: 1, text: "Public explanation." }]);
  expect(output.refs).toEqual([1, { ref: 2, attachment: "record" }]);
  expect(JSON.stringify(output)).not.toContain("Private");
  expect(renderJson(entries, { includePrivate: true })).toContain("Private reference.");
});

test("JSON validates and projects record-header summaries", () => {
  const index = createIndex(`/** @component visible - Read {@link secret | Hidden}.
 */ .visible {}
/** @component secret {@private} - Secret summary.
 */ .secret {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const publicEntries = parseModel(
    renderJson(index.entries, { includeInternal: true, lookupFor: () => lookup }),
  );

  expect(publicEntries.find((entry) => entry.name === "visible")?.summary).toBe("Read Hidden.");
  expect(publicEntries.find((entry) => entry.name === "secret")?.summary).toBeUndefined();
  expect(JSON.stringify(publicEntries)).not.toContain("Secret summary");

  const internalEntries = parseModel(
    renderJson(index.entries, { includeInternal: true, includePrivate: true }),
  );

  expect(internalEntries.find((entry) => entry.name === "secret")?.summary).toBe("Secret summary.");
  expect(internalEntries.find((entry) => entry.name === "visible")?.summary).toContain(
    "{@link secret | Hidden}",
  );
});

test("renderJson produces valid JSON of the model", () => {
  const entries = parseCssDocs(CSS);
  const parsed = parseModel(renderJson(entries));
  const button = parsed.find((e) => e.name === "button")!;

  expect(button).toBeDefined();
  // cssPropertiesConsumed is now an array of { name, description? } objects.
  expect(button.cssPropertiesConsumed).toContainEqual({
    name: "--r",
    description: "The corner radius token.",
  });
  expect(button.annotations).toEqual([{ ref: 1, text: "Keep the focus ring visible." }]);
  expect(button.refs).toEqual([1]);
  expect(button.decorators).toEqual(["sealed"]);
  expect(button.prose?.find((body) => body.remarkKind === "usage")?.text).toBe(
    "Import the sheet and apply the class.",
  );
  expect(button.prose?.find((body) => body.remarkKind === "compat")?.text).toBe(
    "Uses :state(); needs a recent browser.",
  );
  expect(button.related).toEqual([{ name: "link", description: "A textual action." }]);
});

test("core and JSON producers version empty model snapshots", () => {
  const expected = {
    modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION,
    entries: [],
  };

  expect(JSON.parse(renderJson([]))).toEqual(expected);
  expect(JSON.parse(toJson([]))).toEqual(expected);
});

test("JSON output omits internal records by default and includes them on request", () => {
  const entries = parseCssDocs(`
/** @component public-card */
.public-card {}

/** @component author-note {@private} */
.author-note {}
`);

  expect(parseModel(renderJson(entries)).map((entry) => entry.name)).toEqual(["public-card"]);
  expect(
    parseModel(renderJson(entries, { includeInternal: true })).map((entry) => entry.name),
  ).toEqual(["public-card", "author-note"]);
  expect(entries[1].visibility).toBe("internal");
});

test('lang: "js" extracts and emits records from a tagged template', () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-js-"));
  const ts = `import styled from "styled-components";
/**
 * @component button - The primary action control.
 */
const Button = styled.button\`color: red;\`;`;
  const result = writeJson({ css: ts, sourceKey: "component.ts", lang: "js", outDir });
  const model = parseModel(readFileSync(result.modelPath, "utf8"));

  expect(model).toHaveLength(1);
  expect(model[0]).toMatchObject({ name: "button", summary: "The primary action control." });
});

test("the shipped JSON Schema validates the model output (schema stays in step with the model)", () => {
  const ajv = new Ajv({ allErrors: true });
  const validate = ajv.compile(cssDocSchema);
  const entries = parseCssDocs(CSS);
  const ok = validate(JSON.parse(renderJson(entries)));
  if (!ok) console.error(validate.errors);

  expect(ok).toBe(true);
});

test("model validation preserves parsed models with explicit optional undefined values", () => {
  const entries = parseCssDocs(CSS);

  expect(validateCssDocModel(entries)).toBe(entries);
  expect(validateModel(snapshot(entries))).toBe(true);

  const invalid = [{ ...entries[0], unrecognizedField: undefined }];

  expect(validateCssDocModel(invalid)).toBeInstanceOf(ArkErrors);
  expect(validateModel(snapshot(invalid))).toBe(false);
});

test("both generated draft-07 schemas validate recursive records independently", () => {
  const entry = {
    ...parseModel(renderJson(parseCssDocs(CSS)))[0],
    structure: [
      {
        selector: ".button",
        children: [
          {
            selector: ".icon",
            cardinality: "max-03",
            children: [],
            variants: [{ nodes: [{ selector: ".label", children: [] }] }],
          },
        ],
      },
    ],
  };
  const validateEntry = new Ajv({ allErrors: true }).compile(cssDocEntrySchema);
  const validateRuntimeEntry = new Ajv({ allErrors: true }).compile(createModelJsonSchemas().entry);

  expect(cssDocSchema.$schema).toBe("http://json-schema.org/draft-07/schema#");
  expect(cssDocEntrySchema.$schema).toBe("http://json-schema.org/draft-07/schema#");
  expect(validateModel(snapshot([entry]))).toBe(true);
  expect(validateEntry(entry)).toBe(true);
  expect(validateRuntimeEntry(entry)).toBe(true);

  const input = [entry];

  expect(validateCssDocModel(input)).toBe(input);

  const invalid = {
    ...entry,
    structure: [{ selector: ".button", children: [{ selector: false, children: [] }] }],
  };

  expect(validateEntry(invalid)).toBe(false);
  expect(validateRuntimeEntry(invalid)).toBe(false);
  expect(validateModel(snapshot([invalid]))).toBe(false);
  expect(validateCssDocModel([invalid])).toBeInstanceOf(ArkErrors);
});

test("ArkType 3 model schema retains RC.1 validation behavior across the revision change", () => {
  const previousSchema: unknown = JSON.parse(
    readFileSync(
      new URL("../../../docs/releases/1.0.0-rc.1/snapshot/model.schema.json", import.meta.url),
      "utf8",
    ),
  );
  if (
    typeof previousSchema !== "object" ||
    previousSchema === null ||
    Array.isArray(previousSchema)
  ) {
    throw new TypeError("Expected the published RC.1 schema object");
  }
  const previous = new Ajv({ allErrors: true }).compile(previousSchema);
  const [entry] = parseModel(renderJson(parseCssDocs(CSS)));
  const cases = [
    entry,
    { ...entry, kind: "invalid" },
    { ...entry, examples: [{ text: "Example", labels: ["docs", "docs"] }] },
    { ...entry, examples: [{ text: "Example", labels: ["Docs"] }] },
    { ...entry, parts: [{ name: "icon", extra: true }] },
    {
      ...entry,
      structure: [{ selector: ".button", children: [{ selector: false, children: [] }] }],
    },
    { ...entry, structure: [{ selector: ".button", children: [], cardinality: "max-03" }] },
  ];

  for (const candidate of cases) {
    const before = previous({ modelSchemaVersion: "1.0.0-preview.16", entries: [candidate] });
    const after = validateModel({
      modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION,
      entries: [candidate],
    });

    expect(after).toBe(before);
    expect(validateCssDocModel([candidate]) instanceof ArkErrors).toBe(!after);
  }
});

test.each([
  {
    title: "valid labels",
    patch: { examples: [{ text: "Example", labels: ["docs", "interactive-demo"] }] },
    valid: true,
  },
  {
    title: "duplicate labels",
    patch: { examples: [{ text: "Example", labels: ["docs", "docs"] }] },
    valid: false,
  },
  { title: "empty labels", patch: { examples: [{ text: "Example", labels: [] }] }, valid: false },
  {
    title: "invalid label",
    patch: { examples: [{ text: "Example", labels: ["Docs"] }] },
    valid: false,
  },
  {
    title: "invalid privacy",
    patch: { examples: [{ text: "Example", private: 1 }] },
    valid: false,
  },
  { title: "legacy example", patch: { examples: ["Example"] }, valid: false },
  { title: "nonfinite number", patch: { source: { line: Infinity } }, valid: false },
  {
    title: "undeclared nested field",
    patch: { parts: [{ name: "icon", extra: true }] },
    valid: false,
  },
])("runtime and generated model schemas agree on $title", ({ patch, valid }) => {
  const input = [{ ...parseModel(renderJson(parseCssDocs(CSS)))[0], ...patch }];

  expect(validateModel(snapshot(input))).toBe(valid);

  const result = validateCssDocModel(input);

  expect(result instanceof ArkErrors).toBe(!valid);
  expect(result === input).toBe(valid);
});

test("effective prose associations survive public JSON projection and schema validation", () => {
  const entries = parseCssDocs(`/** @component button
 * @remarks - Public remarks.
 * @remarks todo - Private remarks.
 * @remarks usage - Public usage.
 * @example {@private} - Private example.
 */
.button {}`);
  const model = parseModel(renderJson(entries));
  const validate = new Ajv({ allErrors: true }).compile(cssDocSchema);
  const valid = validate(snapshot(model));
  if (!valid) console.error(validate.errors);

  expect(valid).toBe(true);
  expect(model[0].prose!.map((body) => body.remarkKind)).toEqual([undefined, "usage"]);
  expect(JSON.stringify(model)).not.toContain("Private");
});

test("supplied private effective prose fields are removed from public JSON", () => {
  const [entry] = parseCssDocs(`/** @component button
 * @remarks - Secret remark.
 * @remarks usage - Secret usage.
 */ .button {}`);
  const supplied = {
    ...entry,
    prose: entry.prose?.map((body) => ({ ...body, private: true })),
  };
  const output = parseModel(renderJson([supplied]))[0];

  expect(output.remarks).toBeUndefined();
  expect(output.prose?.some((body) => body.remarkKind === "usage")).not.toBe(true);
  expect(JSON.stringify(output)).not.toContain("Secret");
  expect(supplied.remarks).toBe("Secret remark.");
  expect(new Ajv().compile(cssDocSchema)(snapshot([output]))).toBe(true);
});

test("the model schema rejects the removed record kind", () => {
  const entries = parseCssDocs(CSS);
  const removedKind = entries.map((entry, i) => (i === 0 ? { ...entry, kind: "layout" } : entry));

  expect(new Ajv().compile(cssDocSchema)(snapshot(removedKind))).toBe(false);
});

test("@member lists round-trip through JSON and validate against the schema", () => {
  const css = `
/**
 * @component tabs - Tabs.
 * @member tab, panel
 */
.tabs {}
`;
  const entries = parseCssDocs(css);
  const parsed = parseModel(renderJson(entries));

  expect(parsed[0].members).toEqual(["tab", "panel"]);

  const ajv = new Ajv({ allErrors: true });
  const validate = ajv.compile(cssDocSchema);
  const ok = validate(snapshot(parseModel(renderJson(entries))));
  if (!ok) console.error(validate.errors);

  expect(ok).toBe(true);
});

test("example labels round-trip with their example items", () => {
  const entries = parseCssDocs(`
/** @component button
 * @example - Unlabeled.
 * @example docs, demo -
 * ### Primary action
 */
.button {}
`);
  const model = parseModel(renderJson(entries));

  expect(model[0]).toMatchObject({
    examples: [
      expect.objectContaining({ text: "Unlabeled." }),
      expect.objectContaining({ text: "### Primary action", labels: ["docs", "demo"] }),
    ],
  });
  expect(new Ajv().compile(cssDocSchema)(snapshot(model))).toBe(true);
});

test("public JSON removes private examples while preserving public labels", () => {
  const entries = parseCssDocs(`
/** @component button
 * @example docs - First.
 * @example secret {@private} - Sensitive example.
 * @remarks todo - Private work item.
 * @remarks {@private} - Private details.
 * @example demo - Last.
 */
.button {}
`);
  const publicModel = parseModel(renderJson(entries));

  expect(publicModel[0].examples.map(({ text, labels }) => ({ text, labels }))).toEqual([
    { text: "First.", labels: ["docs"] },
    { text: "Last.", labels: ["demo"] },
  ]);
  expect(JSON.stringify(publicModel)).not.toContain("Sensitive");
  expect(JSON.stringify(publicModel)).not.toContain("secret");
  expect(JSON.stringify(publicModel)).not.toContain("Private work item");
  expect(JSON.stringify(publicModel)).not.toContain("Private details");
  expect(publicModel[0].examples.map((example) => example.prose?.text)).toEqual([
    "First.",
    "Last.",
  ]);
  expect(toJson(entries)).not.toContain("Sensitive");
  expect(toJson(entries)).not.toContain("Private work item");
  expect(new Ajv().compile(cssDocSchema)(snapshot(publicModel))).toBe(true);

  const privateModel = parseModel(renderJson(entries, { includePrivate: true }));

  expect(privateModel[0].examples[1]).toMatchObject({ text: "Sensitive example.", private: true });
  expect(JSON.stringify(privateModel)).toContain("Private work item");

  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-private-"));
  const output = writeJson({ entries, outDir, perRecord: true });

  expect(readFileSync(output.modelPath, "utf8")).not.toContain("Sensitive");
  expect(readFileSync(output.recordPaths[0], "utf8")).not.toContain("Sensitive");
});

test("public JSON omits private remarks and to-dos without mutating the model", () => {
  const entries = parseCssDocs(`/** @component button
 * @remarks {@private} - Internal design detail.
 * @remarks todo - Internal work item.
 * @remarks todo - Another internal work item.
 */
.button {}`);
  const original = JSON.stringify(entries);
  const publicJson = renderJson(entries);

  expect(publicJson).not.toContain("Internal design detail");
  expect(publicJson).not.toContain("Internal work item");
  expect(publicJson).not.toContain("Another internal work item");
  expect(toJson(entries)).not.toContain("Internal design detail");
  expect(toJson(entries)).not.toContain("Internal work item");
  expect(toJson(entries)).not.toContain("Another internal work item");
  expect(renderJson(entries, { includePrivate: true })).toContain("Internal design detail");
  expect(renderJson(entries, { includePrivate: true })).toContain("Internal work item");
  expect(renderJson(entries, { includePrivate: true })).toContain("Another internal work item");
  expect(JSON.stringify(entries)).toBe(original);
  expect(new Ajv().compile(cssDocSchema)(JSON.parse(publicJson))).toBe(true);

  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-private-notes-"));
  const output = writeJson({ entries, outDir, perRecord: true });
  for (const path of [output.modelPath, output.recordPaths[0]]) {
    const written = readFileSync(path, "utf8");

    expect(written).not.toContain("Internal design detail");
    expect(written).not.toContain("Internal work item");
    expect(written).not.toContain("Another internal work item");
  }
});

test("record header privacy applies regardless of legacy visibility tags", () => {
  const entries = parseCssDocs(`
/** @component secret {@private} - Internal control.
 * @visibility public
 */
.secret {}
/** @component public - Mentions {@private} in prose. */
.public {}
/** @component literal {@link other | {@private} } */
.literal {}
/** @component escaped \\{@private} */
.escaped {}
`);

  expect(entries.map((entry) => [entry.name, entry.visibility])).toEqual([
    ["secret", "internal"],
    ["public", undefined],
    ["literal", undefined],
    ["escaped", undefined],
  ]);
  expect(parseModel(renderJson(entries)).map((entry) => entry.name)).toEqual([
    "public",
    "literal",
    "escaped",
  ]);
  expect(renderJson(entries, { includeInternal: true })).toContain('"name": "secret"');
});

test("structureVariants (from @variant blocks) round-trips through JSON and validates against the schema", () => {
  const VARIANT_CSS = `
/**
 * @component progress - An upload progress control.
 * @structure
 * @variant wrapped {
 *   label { progress {} }
 * }
 * @variant labelled {
 *   label {}
 *   progress {}
 * }
 */
.progress {}
`;
  const entries = parseCssDocs(VARIANT_CSS);
  const parsed = parseModel(renderJson(entries));
  const progress = parsed.find((e) => e.name === "progress")!;

  expect(progress.structureVariants).toHaveLength(2);
  expect(progress.structureVariants![0].name).toBe("wrapped");
  expect(progress.structureVariants![1].name).toBe("labelled");

  const ajv = new Ajv({ allErrors: true });
  const validate = ajv.compile(cssDocSchema);
  const ok = validate(JSON.parse(renderJson(entries)));
  if (!ok) console.error(validate.errors);

  expect(ok).toBe(true);
});

test("bounded max-N cardinality and a nested @variant group round-trip through JSON and validate against the schema", () => {
  const ACTION_ROW_CSS = `
/**
 * @component action-row - A single action, or a small group of them.
 * @structure
 * .action-row {
 *   slot {}
 *   @variant single {
 *     @component button:optional {}
 *   }
 *   @variant group {
 *     .button-group:optional {
 *       @component button:one-or-more:max-2 {}
 *     }
 *   }
 * }
 */
.action-row {}
`;
  const entries = parseCssDocs(ACTION_ROW_CSS);
  const parsed = parseModel(renderJson(entries));
  const row = parsed.find((e) => e.name === "action-row")!;
  const variantGroup = row.structure![0].children[1];

  expect(variantGroup.selector).toBe("");
  expect(variantGroup.variants).toHaveLength(2);
  expect(variantGroup.variants![1].nodes[0].children[0].cardinality).toBe("one-or-more-max-2");

  const ajv = new Ajv({ allErrors: true });
  const validate = ajv.compile(cssDocSchema);
  const ok = validate(JSON.parse(renderJson(entries)));
  if (!ok) console.error(validate.errors);

  expect(ok).toBe(true);
});

test("writeJson writes the model, per-record files, an index, and the schema", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-"));
  const result = writeJson({
    css: CSS,
    sourceKey: "component.css",
    outDir,
    perRecord: true,
    schema: true,
  });

  expect(parseModel(readFileSync(result.modelPath, "utf8"))).toHaveLength(1);
  expect(result.recordPaths).toHaveLength(1);

  const record: unknown = JSON.parse(readFileSync(result.recordPaths[0], "utf8"));

  expect(record).toEqual(JSON.parse(readFileSync(result.modelPath, "utf8")));
  expect(new Ajv().compile(cssDocSchema)(record)).toBe(true);

  const index: unknown = JSON.parse(readFileSync(result.indexPath!, "utf8"));

  expect(index).toEqual([
    expect.objectContaining({ name: "button", kind: "component", path: "records/button.json" }),
  ]);

  const schema: unknown = JSON.parse(readFileSync(result.schemaPath!, "utf8"));

  expect(schema).toEqual(cssDocSchema);
});

test("per-record output preflights collisions and supports nested destinations", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-destinations-"));
  try {
    const entries = parseCssDocs(`/** @component card - Component. */
.card {}
/** @utility card - Utility. */
.utility {}`);
    writeFileSync(join(outDir, "model.json"), "unchanged");

    expect(() => writeJson({ entries, outDir, perRecord: true })).toThrow("collision");
    expect(readFileSync(join(outDir, "model.json"), "utf8")).toBe("unchanged");
    expect(() =>
      writeJson({
        entries,
        outDir,
        perRecord: true,
        destinations: { "component:card": "../escaped" },
      }),
    ).toThrow("escapes");
    expect(readFileSync(join(outDir, "model.json"), "utf8")).toBe("unchanged");

    const result = writeJson({
      entries,
      outDir,
      perRecord: true,
      destinations: { "component:card": "components/card", "utility:card": "utilities/card" },
    });

    expect(result.recordPaths).toEqual([
      join(outDir, "records/components/card.json"),
      join(outDir, "records/utilities/card.json"),
    ]);
    expect(JSON.parse(readFileSync(result.indexPath!, "utf8"))).toEqual([
      expect.objectContaining({ kind: "component", path: "records/components/card.json" }),
      expect.objectContaining({ kind: "utility", path: "records/utilities/card.json" }),
    ]);
    expect(JSON.parse(readFileSync(result.recordPaths[0], "utf8"))).toMatchObject({
      entries: [{ kind: "component" }],
    });
    expect(JSON.parse(readFileSync(result.recordPaths[1], "utf8"))).toMatchObject({
      entries: [{ kind: "utility" }],
    });
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("preflights the records directory even when there are no records", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-empty-records-"));
  try {
    writeFileSync(join(outDir, "records"), "not a directory");
    writeFileSync(join(outDir, "model.json"), "unchanged");

    expect(() => writeJson({ entries: [], outDir, perRecord: true })).toThrow(/not a directory/u);
    expect(readFileSync(join(outDir, "model.json"), "utf8")).toBe("unchanged");
    expect(readFileSync(join(outDir, "records"), "utf8")).toBe("not a directory");
    expect(() => writeJson({ entries: [], outDir })).not.toThrow();
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("per-record output distinguishes source-qualified destinations", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-source-destinations-"));
  try {
    const css = "/** @component card - Card. */ .card {}";
    const entries = [
      ...parseCssDocs(css, { fileName: "src/a.css" }),
      ...parseCssDocs(css, { fileName: "src/b.css" }),
    ];
    const result = writeJson({
      entries,
      outDir,
      perRecord: true,
      destinations: {
        'source("src/a.css")::component:card': "a/card",
        'source("src/b.css")::component:card': "b/card",
      },
    });

    expect(result.recordPaths).toEqual([
      join(outDir, "records/a/card.json"),
      join(outDir, "records/b/card.json"),
    ]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("per-record output rejects a symlinked records directory before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-json-symlink-"));
  const outside = mkdtempSync(join(tmpdir(), "cssdoc-json-outside-"));
  try {
    symlinkSync(outside, join(outDir, "records"), "dir");
    writeFileSync(join(outDir, "model.json"), "unchanged");

    expect(() =>
      writeJson({ css: CSS, sourceKey: "component.css", outDir, perRecord: true }),
    ).toThrow("symbolic link");
    expect(readFileSync(join(outDir, "model.json"), "utf8")).toBe("unchanged");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
});
