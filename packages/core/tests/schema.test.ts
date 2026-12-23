import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { modelSchemaSource } from "../../../scripts/generation/sync-model-schema.mts";
import { rootPackageVersion, schemaId } from "../../../scripts/release/schema-release.mts";
import { CSSDOC_MODEL_SCHEMA_VERSION } from "../src/model-version.ts";
import { parseCssDocs } from "../src/parse.ts";
import { ArkErrors, validateCssDocModel, validateCssDocModelSnapshot } from "../src/schema.ts";

function expectValidAndInvalidModel(valid: unknown, invalid: unknown): void {
  expect(validateCssDocModel([valid])).not.toBeInstanceOf(ArkErrors);
  expect(validateCssDocModel([invalid])).toBeInstanceOf(ArkErrors);
}

test("keeps the published model schema immutable for each format version", () => {
  const hashes: Readonly<Record<string, string>> = {
    "1.0.0-preview.5": "94a6740889f07b75d43c1185ca471eeddddc6596f48ba14eaaf3802f8518fb61",
    "1.0.0-preview.6": "ab28c7269a643e48ed5169f5d090754e42e00b0451807610b376a10d9f2308d7",
    "1.0.0-preview.7": "ab27bb042ec0fcbc6cc11749587f6add8029721f6ca85f5fc433f03436298717",
    "1.0.0-preview.8": "5559ecec2cfec134dd47eb533c1eb6bc11302360b2e17d6a57a810d49f9ca773",
    "1.0.0-preview.9": "a3be6ac9072e6af89b35e7df0e763a1a4c8e50ba7da9c557cf83709e298c9458",
    "1.0.0-preview.10": "871e2a5b3b5001d83851d11c47bc899232cbf032d0725747ac7cbd80d7aee399",
    "1.0.0-preview.11": "1d248d1d03173c121484ce96b978900aa4a72ca73795942275a8f870a0ce7588",
    "1.0.0-preview.12": "f61710a3f4e0eb46fc3b5cafab548ffe9ac17feecd36b6e4c3f34e8ad0d4a503",
    "1.0.0-preview.13": "f8bf2b7cf927d25f626da513de5570aa97666de820330328520e5cbe915095c8",
    "1.0.0-preview.14": "d211f01d70fd796f6e37ee622d1fe316d6b5a9d9d1627753ca46baa8558fdb43",
    "1.0.0-preview.15": "ec2d3b92890508e92f1a556fa6ce3a153c9cc714d62fc45aea5ce130352ea506",
    "1.0.0-preview.16": "8ca43a397beb61a4f473abe6ba1d94cf295ad5895e5eccdb40b048883e9cd58a",
    "1.0.0-preview.17": "773f18e1871e9ae66d7c167944eff49fa4def9c52de12c411082f353228918ff",
    "1.0.0": "95f75db8d01c533e414c249499f85a7677ef345e4041a5171938b854eedb7f9f",
    "1.1.0": "c3441c9a75c99b2c2ec508dea8dfb5f2848784281a684a296e4b007649ee2c39",
  };
  const root = fileURLToPath(new URL("../../..", import.meta.url));
  const id = schemaId(rootPackageVersion(root)).replace(
    "/cssdoc.schema.json",
    "/model.schema.json",
  );
  const schema = readFileSync(
    new URL("../src/generated/model-schema.ts", import.meta.url),
    "utf8",
  ).replaceAll("\r\n", "\n");

  expect(modelSchemaSource(rootPackageVersion(root))).toBe(schema);
  expect(schema.split(`"$id": "${id}"`)).toHaveLength(2);

  // The format is immutable, but the release line controls the published schema ID.
  const normalized = schema.replace(id, "https://cssdoc.dev/schemas/next/model.schema.json");
  const hash = createHash("sha256").update(normalized).digest("hex");

  expect(hashes[CSSDOC_MODEL_SCHEMA_VERSION], "Add a fingerprint for each new model version").toBe(
    hash,
  );
});

test("validates parsed models without changing them", () => {
  const entries = parseCssDocs(
    "/**\n * @component button\n * @element button {@profile compact} - Rationale.\n */\n.button {}",
  );

  expect(entries).toHaveLength(1);
  expect(validateCssDocModel(entries)).toBe(entries);
});

test("validates generated roots without accepting invalid selector types", () => {
  const [entry] = parseCssDocs("/** @component card */ &:disabled {}", {
    generatedRootOffsets: [0],
  });

  expect(validateCssDocModel([entry])).not.toBeInstanceOf(ArkErrors);
  expect(validateCssDocModel([{ ...entry, className: 42 }])).toBeInstanceOf(ArkErrors);
});

test("validates nonempty source-qualified composition provenance", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.cssPropertiesDeclared = [
    {
      name: "--tone",
      composedFrom: [{ name: "shared", kind: "component", sourceKey: "shared.ts" }],
    },
  ];

  expect(validateCssDocModel([entry])).not.toBeInstanceOf(ArkErrors);

  entry.cssPropertiesDeclared[0].composedFrom = [];

  expect(validateCssDocModel([entry])).toBeInstanceOf(ArkErrors);
});

test("validates part-family metadata", () => {
  expect.hasAssertions();

  const [entry] = parseCssDocs("/** @component card */ .card {}");

  expectValidAndInvalidModel(
    { ...entry, parts: [{ name: "card__*", pattern: true }] },
    { ...entry, parts: [{ name: "card__*", pattern: "yes" }] },
  );
});

test("validates part-owned pseudo-elements and their CSS identity", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  const part = {
    name: "body",
    selector: ".card__body",
    pseudoElements: [{ name: "swatch", selector: "::before", description: "Decoration." }],
  };
  const snapshot = {
    modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION,
    entries: [{ ...entry, parts: [part] }],
  };

  const json = JSON.stringify(snapshot);

  expect(validateCssDocModelSnapshot(JSON.parse(json))).not.toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([
      { ...entry, parts: [{ ...part, pseudoElements: [{ name: "bad", selector: 2 }] }] },
    ]),
  ).toBeInstanceOf(ArkErrors);
});

test("validates source-qualified selector context shapes", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  const context = {
    target: { name: "button", kind: "component", sourceKey: "card.ts" },
    start: 5,
    end: 14,
  };

  expect(validateCssDocModel([{ ...entry, selectorContexts: [context] }])).not.toBeInstanceOf(
    ArkErrors,
  );
  expect(
    validateCssDocModel([{ ...entry, selectorContexts: [{ ...context, start: -1 }] }]),
  ).toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([{ ...entry, selectorContexts: [{ ...context, end: context.start }] }]),
  ).toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([
      { ...entry, selectorContexts: [{ ...context, target: { ...context.target, extra: true } }] },
    ]),
  ).toBeInstanceOf(ArkErrors);
});

test("validates host binding metadata", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  const binding = { name: "Card", kind: "component", exportedNames: ["Card", "default"] };

  expect(
    validateCssDocModel([{ ...entry, source: { ...entry.source, binding } }]),
  ).not.toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([
      { ...entry, source: { ...entry.source, binding: { ...binding, kind: "other" } } },
    ]),
  ).toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([
      { ...entry, source: { ...entry.source, binding: { ...binding, exportedNames: [1] } } },
    ]),
  ).toBeInstanceOf(ArkErrors);
});

test("rejects non-finite model numbers even when ArkType allows infinity globally", () => {
  const schema = new URL("../src/schema.ts", import.meta.url).href;
  const parser = new URL("../src/parse.ts", import.meta.url).href;
  const script = `
    import { strict as assert } from "node:assert";
    import { configure } from "arktype/config";
    configure({ numberAllowsInfinity: true });
    const { ArkErrors, validateCssDocModel } = await import(${JSON.stringify(schema)});
    const { parseCssDocs } = await import(${JSON.stringify(parser)});
    const [entry] = parseCssDocs("/** @component card */ .card {}");
    for (const value of [Infinity, -Infinity, NaN]) {
      assert.ok(validateCssDocModel([{ ...entry, source: { line: value } }]) instanceof ArkErrors);
    }
    assert.ok(!(validateCssDocModel([{ ...entry, source: { line: 42 } }]) instanceof ArkErrors));
  `;

  expect(() =>
    execFileSync(process.execPath, ["--input-type=module", "-e", script], {
      cwd: fileURLToPath(new URL("../../..", import.meta.url)),
    }),
  ).not.toThrow();
});

test("rejects removed legacy record fields while preserving named remark prose", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @remarks usage - Usage.
 * @remarks a11y - Accessibility.
 * @remarks compat - Compatibility.
 * @remarks see - References.
 * @remarks {@private} - Internal.
 */ .card {}`);

  expect(
    entry.prose?.filter((body) => body.tag === "remarks").map((body) => body.remarkKind),
  ).toEqual(["usage", "a11y", "compat", "see", undefined]);
  expect(validateCssDocModel([entry])).not.toBeInstanceOf(ArkErrors);

  for (const [field, value] of Object.entries({
    usage: "legacy",
    accessibility: "legacy",
    privateRemarks: "legacy",
    see: [],
    compat: [],
  })) {
    expect(validateCssDocModel([{ ...entry, [field]: value }])).toBeInstanceOf(ArkErrors);
  }
});

test("validates structured prose links with portable targets", () => {
  const [entry] = parseCssDocs(
    '/** @component button - {@link card} {@link url("https://example.com") | Guide}. */ .button {}',
  );
  const prose = entry.prose?.[0];
  if (!prose) throw new Error("Missing prose");
  prose.links = [
    {
      start: 0,
      end: 12,
      label: "card",
      target: { scope: { kind: "source", sourceKey: "card.css" }, name: "card" },
      status: "resolved",
    },
    {
      start: 13,
      end: prose.text.length - 1,
      label: "Guide",
      target: { url: "https://example.com" },
      status: "resolved",
    },
  ];

  expect(validateCssDocModel([entry])).not.toBeInstanceOf(ArkErrors);

  prose.links[0].status = "missing";

  expect(validateCssDocModel([entry])).not.toBeInstanceOf(ArkErrors);
});

test("validates inherited field provenance in model snapshots", () => {
  const entries = parseCssDocs(
    "/** @component base - Base. */ .base {} /** @component child\n * @extends base\n */ .child {}",
    { fileName: "styles.css" },
  );

  expect(entries[1].inheritedFields?.summary).toEqual({ name: "base", file: "styles.css" });

  entries[1].inheritedFields!.summary!.providerId = "ui";
  entries[1].inheritance = { status: "resolved" };
  const snapshot = { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries };

  expect(validateCssDocModelSnapshot(snapshot)).toBe(snapshot);
});

test("validates versioned model snapshots, including empty models", () => {
  const entries = parseCssDocs("/**\n * @component button\n */\n.button {}");
  const snapshot = { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries };

  expect(validateCssDocModelSnapshot(snapshot)).toBe(snapshot);
  expect(
    validateCssDocModelSnapshot({
      modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION,
      entries: [],
    }),
  ).not.toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModelSnapshot({ modelSchemaVersion: "1.0.0-preview.1", entries }),
  ).toBeInstanceOf(ArkErrors);
});

test("rejects malformed entries and reports their paths", () => {
  const entries = parseCssDocs("/**\n * @component button\n */\n.button {}");
  const result = validateCssDocModel([{ ...entries[0], kind: "invalid" }]);

  expect(result).toBeInstanceOf(ArkErrors);

  if (!(result instanceof ArkErrors)) throw new TypeError("Expected model validation errors");

  expect(result.summary).toContain("[0].kind");

  const issue = result.issues.find(({ path }) => path[0] === 0 && path[1] === "kind");

  expect(issue?.message).toContain("component");
});

test("rejects removed legacy property defaults", () => {
  expect.hasAssertions();

  const [entry] = parseCssDocs("/** @component card */ .card {}");

  expectValidAndInvalidModel(
    { ...entry, cssPropertiesDeclared: [{ name: "--color", initialValue: "red" }] },
    { ...entry, cssPropertiesDeclared: [{ name: "--color", defaultValue: "red" }] },
  );
});

test("validates label uniqueness and stored structure cardinality", () => {
  const [entry] = parseCssDocs("/**\n * @component button\n */\n.button {}");
  const valid = {
    ...entry,
    examples: [{ text: "Example", labels: ["demo", "docs"], private: true }],
    structure: [{ selector: ".button", children: [], cardinality: "one-or-more-max-3" }],
  };

  expect(validateCssDocModel([valid])).not.toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([{ ...valid, examples: [{ text: "Example", labels: ["demo", "demo"] }] }]),
  ).toBeInstanceOf(ArkErrors);
  expect(validateCssDocModel([{ ...valid, examples: ["legacy"] }])).toBeInstanceOf(ArkErrors);
  expect(
    validateCssDocModel([
      { ...valid, structure: [{ selector: ".button", children: [], cardinality: "never" }] },
    ]),
  ).toBeInstanceOf(ArkErrors);
});
