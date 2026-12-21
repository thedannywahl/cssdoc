import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

import {
  CSSDOC_MODEL_SCHEMA_VERSION,
  CssDocConfiguration,
  CssDocTagDefinition,
  mergeInheritedEntry,
  parseCssDocs,
  type CssDocEntry,
} from "@cssdoc/core";
import { projectPublicSnapshot } from "@cssdoc/index";
import { afterEach, expect, test, vi } from "vite-plus/test";

import { CssDocConfigFile } from "../src/CssDocConfigFile.ts";
import { createProviderLoader, resolveProviders } from "../src/providers.ts";
import * as utf8 from "../src/read-utf8.ts";

const directories: string[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture(providers: object[]) {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-resolution-"));
  directories.push(dir);
  const config = join(dir, "cssdoc.json");
  writeFileSync(config, JSON.stringify({ configVersion: 1, providers }));
  return { dir, config: CssDocConfigFile.loadFile(config) };
}

function modelSnapshot(entries: ReturnType<typeof parseCssDocs>) {
  return { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries };
}

test.each([
  [
    "cross-realm error",
    (): unknown => runInNewContext('new TypeError("read failed")'),
    "read failed",
  ],
  ["native error", (): unknown => new TypeError("read failed"), "read failed"],
  ["non-error", (): unknown => "read rejected", "read rejected"],
  [
    "error-like object",
    (): unknown => Object.setPrototypeOf({ message: "lookalike" }, Error.prototype),
    "Error: lookalike",
  ],
])("reports a provider %s", (_kind, makeError, message) => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  writeFileSync(join(dir, "model.json"), "{}");
  const error = makeError();
  vi.spyOn(utf8, "readUtf8File").mockImplementation(() => {
    throw error;
  });

  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.messages).toEqual([
    `Cannot load provider "./model.json" (resolved to "${join(dir, "model.json")}"): ${message}`,
  ]);
});

test("reports ArkType 3 provider validation issues with JSON pointer paths", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const [entry] = parseCssDocs("/** @component button */ .button {}");
  writeFileSync(
    join(dir, "model.json"),
    JSON.stringify({
      modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION,
      entries: [{ ...entry, kind: "bad" }],
    }),
  );

  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.entries).toEqual([]);
  expect(result.messages).toEqual([
    expect.stringContaining('/entries/0/kind: must be "component", "declaration" or "utility"'),
  ]);
});

test("loads a 1.0 provider snapshot with the published model contract", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const entries = parseCssDocs("/** @component button - Starts an action. */ .button {}");
  writeFileSync(join(dir, "model.json"), JSON.stringify({ modelSchemaVersion: "1.0.0", entries }));

  const result = resolveProviders(config);

  expect(result.complete).toBe(true);
  expect(result.messages).toEqual([]);
  expect(result.entries).toEqual(entries);
});

test("normalizes 1.0 custom blocks without inventing types or alias information", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const [entry] = parseCssDocs("/** @component button */ .button {}");
  entry.customBlocks = { priority: ["- high", "- low"], boilerplate: ["- Text."] };
  writeFileSync(
    join(dir, "model.json"),
    JSON.stringify({ modelSchemaVersion: "1.0.0", entries: [entry] }),
  );

  const result = resolveProviders(config);

  expect(result.complete).toBe(true);
  expect(result.entries[0].customBlocks).toEqual(entry.customBlocks);
  expect(result.entries[0].customBlockData).toEqual({
    declarations: [],
    occurrences: [
      { state: "untyped", tagName: "priority", rawText: "- high", private: false },
      { state: "untyped", tagName: "priority", rawText: "- low", private: false },
      { state: "untyped", tagName: "boilerplate", rawText: "- Text.", private: false },
    ],
  });
});

test("rejects provider values that don't match their portable declaration", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["low", "high"] },
      },
    }),
  );
  const entries = parseCssDocs("/** @component button\n * @priority high\n */ .button {}", {
    configuration,
  });
  const data = entries[0].customBlockData!;
  const occurrence = data.occurrences[0];
  if (occurrence.state === "untyped") throw new Error("Expected a typed occurrence.");
  occurrence.value = "forged";
  writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot(entries)));

  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.entries).toEqual([]);
  expect(result.messages).toEqual([expect.stringContaining("does not match its declaration")]);
});

test("round-trips public typed and untyped blocks through a provider without inheriting them", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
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
    `/** @component base
 * @priority high - Visible.
 * @priority urgent - Invalid.
 * @priority low {@private} - Secret.
 * @boilerplate - Reusable wording.
 * @part .base__body {@as body} - Body.
 * @pseudo body::before - Decoration.
 * @cssstate body:disabled {@private} - Secret state.
 * @modifier .base__body--compact - Compact.
 */ .base {}
.base__body::before {}
.base__body:disabled {}
.base__body--compact {}`,
    { configuration },
  );
  const projected = projectPublicSnapshot(entries, { configuration });
  writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot([...projected])));

  const result = resolveProviders(config);

  expect(result.complete).toBe(true);
  expect(result.messages).toEqual([]);
  expect(result.entries).toEqual(projected);
  expect(result.entries[0].customBlockData?.occurrences.map(({ state }) => state)).toEqual([
    "valid",
    "invalid",
    "untyped",
  ]);
  expect(result.entries[0].parts[0]).toMatchObject({
    name: "body",
    pseudoElements: [{ name: "before", description: "Decoration." }],
    states: [{ name: "disabled" }],
    modifiers: [{ name: "base__body--compact", description: "Compact." }],
  });
  expect(result.entries[0].parts[0].states?.[0].description).toBeUndefined();
  expect(JSON.stringify(result.entries)).not.toContain("Secret");

  const [child] = parseCssDocs("/** @component child */ .child {}");
  const merged = mergeInheritedEntry(child, result.entries[0], configuration);

  expect(merged.customBlockData).toBeUndefined();
  expect(merged.customBlocks).toBeUndefined();
});

test("reports a missing root property in a 1.0 provider snapshot", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  writeFileSync(join(dir, "model.json"), JSON.stringify({ modelSchemaVersion: "1.0.0" }));

  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.messages).toEqual([
    expect.stringContaining("/: must have required property 'entries'"),
  ]);
});

test("round-trips generated roots in 1.1 providers but rejects them as 1.0", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json", baseHref: "/docs/" }]);
  const entries = parseCssDocs("/** @component card */ &:disabled {}", {
    generatedRootOffsets: [0],
  });
  const path = join(dir, "model.json");
  writeFileSync(path, JSON.stringify(modelSnapshot(entries)));

  const current = resolveProviders(config);

  expect(current.complete).toBe(true);
  expect(current.messages).toEqual([]);
  expect(current.entries).toEqual(entries);
  expect(current.entries[0]).not.toHaveProperty("className");
  expect(current.href("card")).toBeUndefined();

  writeFileSync(path, JSON.stringify({ modelSchemaVersion: "1.0.0", entries }));
  const legacy = resolveProviders(config);

  expect(legacy.complete).toBe(false);
  expect(legacy.entries).toEqual([]);
  expect(legacy.messages).toEqual([expect.stringContaining("Invalid provider model:")]);
});

test("does not accept 1.1-only data under the 1.0 provider model version", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.parts = [{ name: "card__*", pattern: true }];
  writeFileSync(
    join(dir, "model.json"),
    JSON.stringify({ modelSchemaVersion: "1.0.0", entries: [entry] }),
  );

  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.entries).toEqual([]);
  expect(result.messages).toEqual([expect.stringContaining("Invalid provider model:")]);
});

test("still rejects unsafe source keys in a 1.0 provider model", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const entries = parseCssDocs("/** @component card */ .card {}", { fileName: "../private.css" });
  writeFileSync(join(dir, "model.json"), JSON.stringify({ modelSchemaVersion: "1.0.0", entries }));

  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.entries).toEqual([]);
  expect(result.messages).toEqual([expect.stringContaining("source keys must be portable")]);
});

test("rejects unsafe composition provenance in provider models", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.cssPropertiesDeclared = [
    {
      name: "--tone",
      composedFrom: [{ name: "shared", kind: "component", sourceKey: "../secret" }],
    },
  ];
  writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot([entry])));

  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.entries).toEqual([]);
  expect(result.messages).toEqual([expect.stringContaining("source keys must be portable")]);
});

test("cached provider files refresh on source, config-chain, and glob changes", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./vendor/*.css" }]);
  const vendor = join(dir, "vendor");
  mkdirSync(vendor);
  const base = join(dir, "base.json");
  const file = join(vendor, "button.css");
  writeFileSync(base, '{"configVersion": 1}');
  writeFileSync(join(vendor, "cssdoc.json"), '{"configVersion": 1, "extends": ["../base.json"]}');
  writeFileSync(file, "/** @component button - First. */ .button {}");
  const load = createProviderLoader();
  const reads = vi.spyOn(utf8, "readUtf8File");
  const initial = load(config);

  expect(load(config).entries).toEqual(initial.entries);
  expect(reads).toHaveBeenCalledWith(file);
  expect(reads.mock.calls[1]).toBeUndefined();

  initial.entries[0].name = "mutated";

  expect(load(config).entries[0].name).toBe("button");

  writeFileSync(file, "/** @component button - Updated. */ .button {} .button.-color-x {}");
  const changed = load(config);

  expect(changed.entries[0]).not.toBe(initial.entries[0]);
  expect(changed.entries[0].summary).toContain("Updated.");

  expect(changed.entries[0].modifiers).toHaveLength(0);

  writeFileSync(base, '{"configVersion": 1, "modifierConvention": "rscss"}');
  const changedConfig = load(config);

  expect(changedConfig.entries[0].modifiers.map((item) => item.name)).toEqual(["-color-x"]);

  writeFileSync(join(vendor, "card.css"), "/** @component card */ .card {}");

  expect(load(config).entries.map((entry) => entry.name)).toEqual(["button", "card"]);

  rmSync(join(vendor, "card.css"));

  expect(load(config).entries.map((entry) => entry.name)).toEqual(["button"]);

  writeFileSync(base, "{ invalid");

  expect(() => load(config)).toThrow("Cannot load provider");

  writeFileSync(base, '{"configVersion": 1}');

  expect(load(config).entries[0].name).toBe("button");
});

test("updating a full provider cache preserves FIFO eviction order", () => {
  const { dir, config } = fixture([{ path: "./vendor/*.css" }]);
  const vendor = join(dir, "vendor");
  mkdirSync(vendor);
  const file = (index: number) => join(vendor, `${String(index).padStart(3, "0")}.css`);
  for (let index = 0; index < 256; index++) {
    writeFileSync(file(index), `/** @component c${index} */ .c${index} {}`);
  }
  const singleConfig = (index: number) => {
    const path = join(dir, `single-${index}.json`);
    const relative = `./vendor/${String(index).padStart(3, "0")}.css`;
    writeFileSync(path, JSON.stringify({ configVersion: 1, providers: [{ path: relative }] }));
    return CssDocConfigFile.loadFile(path);
  };
  const first = singleConfig(0);
  const second = singleConfig(1);
  const extra = singleConfig(256);
  const load = createProviderLoader();
  const reads = vi.spyOn(utf8, "readUtf8File");
  load(config);

  writeFileSync(file(0), "/** @component c0 - Updated. */ .c0 {}");

  expect(load(first).entries[0].summary).toContain("Updated.");

  writeFileSync(file(256), "/** @component c256 */ .c256 {}");
  load(extra);
  reads.mockClear();

  expect(load(second).entries[0].name).toBe("c1");
  expect(reads).not.toHaveBeenCalledWith(file(1));
  expect(load(first).entries[0].name).toBe("c0");
  expect(reads).toHaveBeenCalledWith(file(0));
});

test("cached provider files follow newly added and removed nearest configs", () => {
  const { dir, config } = fixture([{ path: "./vendor/button.css" }]);
  const vendor = join(dir, "vendor");
  const nearest = join(vendor, "cssdoc.json");
  mkdirSync(vendor);
  writeFileSync(
    join(vendor, "button.css"),
    "/** @component button */ .button {} .button.-color-x {}",
  );
  const load = createProviderLoader();

  expect(load(config).entries[0].modifiers).toHaveLength(0);

  writeFileSync(nearest, '{"configVersion": 1, "modifierConvention": "rscss"}');

  expect(load(config).entries[0].modifiers.map((item) => item.name)).toEqual(["-color-x"]);

  rmSync(nearest);

  expect(load(config).entries[0].modifiers).toHaveLength(0);
});

test("applies the selected policy when provider paths repeat", () => {
  const { dir, config } = fixture([{ path: "./button.css" }, { path: "./button.css" }]);
  writeFileSync(join(dir, "button.css"), "/** @component button */ .button {}");
  const warning = resolveProviders(config);

  expect(warning.entries.map((entry) => entry.name)).toEqual(["button", "button"]);
  expect(warning.messages).toEqual([expect.stringContaining("Circular provider reference")]);
  expect(warning.complete).toBe(true);

  for (const mode of ["first", "ignore"] as const) {
    const result = resolveProviders(config, { circularReferenceMode: mode });

    expect(result.entries.map((entry) => entry.name)).toEqual(["button"]);
    expect(result.messages).toEqual([]);
    expect(result.complete).toBe(true);
  }

  expect(() => resolveProviders(config, { circularReferenceMode: "error" })).toThrow(
    "Circular provider reference",
  );
});

test("records provider stylesheet provenance relative to its governing config", () => {
  const { dir, config } = fixture([{ path: "./styles/button.css" }]);
  mkdirSync(join(dir, "styles"));
  writeFileSync(
    join(dir, "styles", "button.css"),
    `/** @component base - Base. */
.base {}
/** @component button
 * @extends base
 */
.button {}`,
  );
  const result = resolveProviders(config);

  expect(result.complete).toBe(true);
  expect(result.entries[0].source?.file).toBe("styles/button.css");
  expect(result.entries[1].inheritedFrom?.file).toBe("styles/button.css");
  expect(result.entries[1].inheritedFields?.summary).toEqual({
    name: "base",
    file: "styles/button.css",
  });
});

test.each(["provider.css", "model.json"])(
  "marks the provider incomplete when %s contains invalid UTF-8",
  (file) => {
    const { dir, config } = fixture([{ id: "ui", path: `./${file}` }]);
    writeFileSync(join(dir, file), Buffer.from([0xff]));
    const result = resolveProviders(config);

    expect(result.byId.get("ui")).toMatchObject({ complete: false, entries: [] });
    expect(result.messages).toEqual([expect.stringContaining(`Cannot load provider "./${file}"`)]);
  },
);

test("rejects non-portable selector context provenance in provider snapshots", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const [entry] = parseCssDocs("/** @component button */ .button {}");
  entry.selectorContexts = [
    { target: { name: "base", kind: "component", sourceKey: "../base.css" }, start: 0, end: 1 },
  ];
  writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot([entry])));

  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.messages.join("\n")).toContain("source keys must be portable");
});

test("rejects provider snapshots with non-portable source provenance", () => {
  const { dir, config } = fixture([{ id: "ui", path: "./model.json" }]);
  const [entry] = parseCssDocs("/** @component button - Button. */ .button {}");
  const invalid: CssDocEntry[] = [
    { ...entry, source: { file: "/private/button.css" } },
    { ...entry, inheritedFrom: { name: "base", file: "../base.css" } },
    { ...entry, inheritedFields: { summary: { name: "base", file: "../base.css" } } },
    {
      ...entry,
      examples: [{ text: "Example", inheritedFrom: { name: "base", file: "../base.css" } }],
    },
    {
      ...entry,
      tokenProse: [{ text: "Text", inheritedFrom: { name: "base", file: "../base.css" } }],
    },
    {
      ...entry,
      related: [{ name: "other", inheritedFrom: { name: "base", file: "../base.css" } }],
    },
    {
      ...entry,
      examples: [
        {
          text: "Example",
          prose: {
            tag: "example",
            header: "@example ",
            text: "Example",
            mode: "markdown",
            span: { start: 0, end: 7 },
            inheritedFrom: { name: "base", file: "/private/base.css" },
          },
        },
      ],
    },
    {
      ...entry,
      prose: entry.prose?.map((body) => ({
        ...body,
        inheritedFrom: { name: "base", file: String.raw`C:\private\base.css` },
      })),
    },
    ...(["source", "provider"] as const).map((kind) => ({
      ...entry,
      prose: entry.prose?.map((body) => ({
        ...body,
        links: [
          {
            start: 0,
            end: 1,
            label: "target",
            status: "resolved" as const,
            target: {
              name: "target",
              scope:
                kind === "source"
                  ? { kind, sourceKey: "../secret.css" }
                  : { kind, providerId: "ui", sourceKey: "/private/secret.css" },
            },
          },
        ],
      })),
    })),
  ];
  for (const record of invalid) {
    writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot([record])));
    const result = resolveProviders(config);

    expect(result.byId.get("ui")).toMatchObject({ complete: false, entries: [] });
    expect(result.messages).toEqual([expect.stringContaining("source keys must be portable")]);
  }
  writeFileSync(
    join(dir, "model.json"),
    JSON.stringify(modelSnapshot([{ ...entry, source: { file: "src/button.css" } }])),
  );

  expect(resolveProviders(config).byId.get("ui")?.complete).toBe(true);
});

test("keeps provider identity and availability separate", () => {
  const { dir, config } = fixture([
    { id: "first", path: "./button.css" },
    { id: "second", path: "./button.css" },
    { id: "missing", path: "./missing/*.css" },
  ]);
  writeFileSync(join(dir, "button.css"), "/** @component button */ .button {}");
  const result = resolveProviders(config);

  expect(result.complete).toBe(false);
  expect(result.sourcePaths).toEqual([join(dir, "button.css")]);
  expect(result.byId.get("first")?.entries.map((entry) => entry.name)).toEqual(["button"]);
  expect(result.byId.get("second")?.entries.map((entry) => entry.name)).toEqual(["button"]);
  expect(result.byId.get("first")?.complete).toBe(true);
  expect(result.byId.get("second")?.complete).toBe(true);
  expect(result.byId.get("missing")).toMatchObject({
    entries: [],
    complete: false,
    messages: [expect.stringContaining("matched no files")],
  });
});

test("reports package resolution failures and leaves globs literal when disabled", () => {
  const { dir, config } = fixture([
    { path: "missing-cssdoc-provider-package" },
    { path: "./generated/*.css" },
  ]);
  mkdirSync(join(dir, "generated"));
  writeFileSync(join(dir, "generated", "button.css"), "/** @component button */ .button {}");
  const expanded = resolveProviders(config);

  expect(expanded.entries.map((entry) => entry.name)).toEqual(["button"]);
  expect(expanded.messages[0]).toContain("Cannot resolve provider");
  expect(expanded.complete).toBe(false);

  const literal = resolveProviders(config, { expandGlobs: false });

  expect(literal.entries).toEqual([]);
  expect(literal.sourcePaths).toEqual([join(dir, "generated", "*.css")]);
  expect(literal.messages).toHaveLength(2);
  expect(literal.messages[1]).toContain("Cannot load provider");
  expect(literal.complete).toBe(false);
});

test("reports a provider scope incomplete when a declared glob matches no files", () => {
  const { config } = fixture([{ path: "./missing/*.css" }]);
  const result = resolveProviders(config);

  expect(result.entries).toEqual([]);
  expect(result.messages).toEqual(['Provider "./missing/*.css": glob pattern matched no files']);
  expect(result.complete).toBe(false);
});

test("prefix replacement preserves selectors without a matching class prefix", () => {
  const { dir, config } = fixture([
    { path: "./model.json", prefix: { from: "vendor-", to: "new-" } },
  ]);
  const [entry] = parseCssDocs("/** @component button */ .button {}");
  const model = [entry, { ...entry, name: "host", className: ":host" }];
  writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot(model)));
  const result = resolveProviders(config);

  expect(result.messages).toEqual([]);
  expect(result.complete).toBe(true);
  expect(result.entries.map((item) => item.className)).toEqual([".button", ":host"]);
});
