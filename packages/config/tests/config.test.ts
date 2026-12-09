import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CSSDOC_MODEL_SCHEMA_VERSION,
  type CssDocEntry,
  parseCssDocs,
  selectExamples,
} from "@cssdoc/core";
import { RULE_CATALOG } from "@cssdoc/core/lite";
import { expect, test } from "vite-plus/test";

import { findSchemaDrift } from "../../../scripts/generation/sync-schema.mts";
import { CssDocConfigFile, resolveProviders } from "../src/index.ts";

const fixture = (name: string): string =>
  fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
const fixturesDir = fileURLToPath(new URL("./fixtures/", import.meta.url));
const writeConfigFile = (file: string, value: object): void =>
  writeFileSync(file, JSON.stringify({ configVersion: 1, ...value }));
const modelSnapshot = (entries: readonly unknown[]) => ({
  modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION,
  entries,
});

test("loads a BOM-prefixed JSONC config", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-bom-config-"));
  const file = join(dir, "cssdoc.jsonc");
  try {
    writeFileSync(file, '\uFEFF{ "configVersion": 1, // comment\n "sources": ["*.css"] }');
    const config = CssDocConfigFile.loadFile(file);

    expect(config.hasErrors).toBe(false);
    expect(config.sources).toEqual(["*.css"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("source globs replace inherited lists and null restores discovery", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-sources-"));
  const write = (file: string, value: object) => writeConfigFile(join(dir, file), value);
  try {
    write("base.json", { sources: ["src/**/*.css"] });
    write("cssdoc.json", { extends: ["./base.json"] });
    const config = () => CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config().sources).toEqual(["src/**/*.css"]);

    write("cssdoc.json", { extends: ["./base.json"], sources: ["styles/**/*.scss"] });

    expect(config().sources).toEqual(["styles/**/*.scss"]);

    write("cssdoc.json", { extends: ["./base.json"], sources: [] });

    expect(config().sources).toEqual([]);

    write("cssdoc.json", { extends: ["./base.json"], sources: null });

    expect(config().sources).toBeUndefined();

    write("cssdoc.json", { sources: [""] });

    expect(config().hasErrors).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validates explicitly assigned provider identities", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-ids-"));
  const file = join(dir, "cssdoc.json");
  try {
    writeConfigFile(file, { providers: [{ id: "design-system", path: "./model.json" }] });

    expect(CssDocConfigFile.loadFile(file).hasErrors).toBe(false);

    writeConfigFile(file, { providers: [{ id: "Bad_ID", path: "./model.json" }] });

    expect(CssDocConfigFile.loadFile(file).getErrorSummary()).toContain("/providers/0/id");

    writeConfigFile(file, {
      providers: [
        { id: "design-system", path: "./first.json" },
        { id: "design-system", path: "./second.json" },
      ],
    });

    expect(CssDocConfigFile.loadFile(file).getErrorSummary()).toContain(
      'Duplicate provider ID "design-system"',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("prose settings inherit, reset, and report unknown tags during loading", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-prose-"));
  const write = (file: string, value: object) => writeConfigFile(join(dir, file), value);
  try {
    write("base.json", {
      prose: { mode: "plain", tags: { "@component": "auto" }, remarkKinds: { usage: "markdown" } },
    });
    write("cssdoc.json", {
      extends: ["./base.json"],
      prose: { tags: { "@name": null }, remarkKinds: { usage: null } },
    });
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config.hasErrors).toBe(false);
    expect(config.toConfiguration().proseModeFor("@component")).toBe("plain");
    expect(config.toConfiguration().proseModeFor("@remarks", "usage")).toBe("plain");

    write("cssdoc.json", { prose: { tags: { "@unknown": "plain" } } });
    const invalid = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(invalid.getErrorSummary()).toContain("Unknown prose block tag");
    expect(invalid.toConfiguration().proseModeFor("@part")).toBe("markdown");

    write("cssdoc.json", { prose: { mode: "other" } });

    expect(CssDocConfigFile.loadFile(join(dir, "cssdoc.json")).hasErrors).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("remark-kind policies inherit and reset through config layers", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-remarks-"));
  const write = (file: string, value: object) => writeConfigFile(join(dir, file), value);
  try {
    write("base.json", {
      remarks: {
        kinds: {
          todo: { visibility: "public" },
          troubleshooting: { enabled: true, visibility: "private" },
        },
      },
    });
    write("cssdoc.json", {
      extends: ["./base.json"],
      remarks: { kinds: { todo: { visibility: null } } },
    });
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");

    const configuration = config.toConfiguration();

    expect(configuration.remarkVisibilityFor("todo")).toBe("private");
    expect(configuration.isRemarkKindEnabled("troubleshooting")).toBe(true);
    expect(configuration.remarkVisibilityFor("troubleshooting")).toBe("private");

    write("cssdoc.json", {
      extends: ["./base.json"],
      remarks: { kinds: { troubleshooting: null } },
    });
    const resetKind = CssDocConfigFile.loadFile(join(dir, "cssdoc.json")).toConfiguration();

    expect(resetKind.isRemarkKindKnown("troubleshooting")).toBe(false);

    write("cssdoc.json", { extends: ["./base.json"], remarks: null });
    const resetAll = CssDocConfigFile.loadFile(join(dir, "cssdoc.json")).toConfiguration();

    expect(resetAll.remarkVisibilityFor("todo")).toBe("private");
    expect(resetAll.isRemarkKindKnown("troubleshooting")).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("example filters inherit by surface and select without changing the model", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-example-filters-"));
  const write = (file: string, value: object) => writeConfigFile(join(dir, file), value);
  write("base.json", {
    render: {
      exampleFilters: {
        markdown: { labels: ["docs"], includeUnlabeled: false },
        html: { labels: ["demo"] },
        hover: { labels: ["docs"] },
      },
    },
  });
  write("cssdoc.json", {
    extends: ["./base.json"],
    render: { exampleFilters: { markdown: { labels: ["docs"] }, hover: null } },
  });
  const file = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

  expect(file.messages).toEqual([]);
  expect(file.hasErrors).toBe(false);

  const filters = file.render.exampleFilters;

  expect(filters).toEqual({
    markdown: { labels: ["docs"] },
    html: { labels: ["demo"] },
  });

  const entry = {
    examples: [
      { text: "Unlabeled" },
      { text: "Shared", labels: ["docs", "demo"] },
      { text: "Accessibility fixture", labels: ["a11y"] },
      { text: "Demo", labels: ["demo"] },
    ],
  };
  const selectConfiguredExamples = (filter: NonNullable<typeof filters>["markdown"]) =>
    selectExamples(entry, filter === "all" ? undefined : filter);

  expect(selectConfiguredExamples(filters?.markdown)).toEqual(["Unlabeled", "Shared"]);
  expect(selectConfiguredExamples(filters?.html)).toEqual(["Unlabeled", "Shared", "Demo"]);
  expect(selectConfiguredExamples(filters?.hover)).toEqual(entry.examples.map(({ text }) => text));
  expect(selectExamples(entry, { labels: [], includeUnlabeled: false })).toEqual([]);

  write("cssdoc.json", { render: { exampleFilters: { hover: { labels: ["INVALID"] } } } });

  expect(CssDocConfigFile.loadFile(join(dir, "cssdoc.json")).hasErrors).toBe(true);
});

test("loadFile applies tagDefinitions, extends, and supportForTags to a configuration", () => {
  const configFile = CssDocConfigFile.loadFile(fixture("cssdoc.json"));

  expect(configFile.fileNotFound).toBe(false);
  expect(configFile.hasErrors).toBe(false);

  const configuration = configFile.toConfiguration();

  // From extends (base.cssdoc.json):
  expect(configuration.tryGetTagDefinition("@fixture-token")?.syntaxKind).toBe("block");
  // From this file:
  expect(configuration.tryGetTagDefinition("@pattern")?.recordKind).toBe("component");

  // supportForTags disabled a standard tag:
  const since = configuration.tryGetTagDefinition("@since")!;

  expect(configuration.isTagSupported(since)).toBe(false);
});

test("the resulting configuration drives parseCssDocs (custom tag captured, custom record opens)", () => {
  const configuration = CssDocConfigFile.loadFile(fixture("cssdoc.json")).toConfiguration();

  const chip = parseCssDocs(
    `/**\n * @component chip\n * @fixture-token --chip-bg\n */\n.chip { color: red; }`,
    { configuration },
  );

  expect(chip[0].customBlocks).toEqual({ "fixture-token": ["--chip-bg"] });

  const [card] = parseCssDocs(`/**\n * @pattern card\n */\n.card { display: block; }`, {
    configuration,
  });

  expect(card?.name).toBe("card");
});

test("loadForFolder finds the nearest cssdoc.json", () => {
  const configFile = CssDocConfigFile.loadForFolder(fixturesDir);

  expect(configFile.fileNotFound).toBe(false);
  expect(configFile.filePath).toBe(fixture("cssdoc.json"));
});

test("loads a cssdoc.jsonc with comments and a trailing comma", () => {
  const configFile = CssDocConfigFile.loadFile(fixture("comments.cssdoc.jsonc"));

  expect(configFile.fileNotFound).toBe(false);
  expect(configFile.hasErrors).toBe(false);
  expect(configFile.modifierConvention).toBe("rscss");
  expect(configFile.ruleSeverities["unknown-modifier"]).toBe("off");
});

test("an invalid cssdoc.json reports schema errors instead of throwing", () => {
  const configFile = CssDocConfigFile.loadFile(fixture("invalid.cssdoc.json"));

  expect(configFile.hasErrors).toBe(true);
  expect(configFile.getErrorSummary()).toContain("Schema error");

  // Applying it is still safe (no throw); the invalid tag simply isn't registered.
  const configuration = configFile.toConfiguration();

  expect(configuration.tryGetTagDefinition("@bad")).toBeUndefined();
});

test("a removed record kind fails configuration validation", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-record-kind-"));
  const file = join(dir, "cssdoc.json");
  writeConfigFile(file, {
    tagDefinitions: [{ tagName: "@pattern", syntaxKind: "record", recordKind: "layout" }],
  });

  expect(CssDocConfigFile.loadFile(file).hasErrors).toBe(true);
});

test("a missing file yields fileNotFound, not an error", () => {
  const configFile = CssDocConfigFile.loadForFolder("/nonexistent-folder-xyz");

  expect(configFile.fileNotFound).toBe(true);
  expect(configFile.hasErrors).toBe(false);
});

test("modifierConvention and rules load onto the configuration and config file", () => {
  const configFile = CssDocConfigFile.loadFile(fixture("convention.cssdoc.json"));

  expect(configFile.hasErrors).toBe(false);

  const configuration = configFile.toConfiguration();

  expect(configuration.modifierConvention.structure).toBe("chained");
  expect(configuration.modifierConvention.separator).toBe("-");
  expect(configFile.ruleSeverities["unknown-modifier"]).toBe("off");
  expect(configFile.ruleOptions.values?.allowInherit).toBe(true);
  expect(configFile.ruleOptions.sealed?.mode).toBe("compat");
  expect(configFile.naming.component).toBe("pascalCase");
  expect(configFile.ruleOptions.structureIgnore).toEqual(["util-*", "sr-only"]);

  // And it drives parsing: an rscss modifier is extracted under this configuration.
  const [button] = parseCssDocs(`/**\n * @component button\n */\n.button {}\n.button.-color-x {}`, {
    configuration,
  });

  expect(button.modifiers.map((m) => m.name)).toEqual(["-color-x"]);
});

test("globalPrecedence inherits explicit values before applying its default", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-global-precedence-"));
  const write = (file: string, value: object) => writeConfigFile(join(dir, file), value);
  try {
    write("global.json", { globalPrecedence: "global" });
    write("unset.json", {});
    write("inherited.json", { extends: ["./global.json"] });
    write("multiple.json", { extends: ["./inherited.json", "./unset.json"] });
    write("base.json", { extends: ["./multiple.json"], globalPrecedence: "base" });
    write("reset.json", { extends: ["./multiple.json"], globalPrecedence: null });
    write("after-reset.json", { extends: ["./reset.json"] });
    write("restore.json", { extends: ["./reset.json"], globalPrecedence: "global" });

    for (const [file, expected] of [
      ["unset.json", "base"],
      ["inherited.json", "global"],
      ["multiple.json", "global"],
      ["base.json", "base"],
      ["reset.json", "base"],
      ["after-reset.json", "base"],
      ["restore.json", "global"],
    ] as const) {
      const config = CssDocConfigFile.loadFile(join(dir, file));

      expect(config.hasErrors).toBe(false);
      expect(config.globalPrecedence).toBe(expected);
      expect(config.toConfiguration().globalPrecedence).toBe(expected);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rule overrides apply to matching files in declaration order", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-overrides-"));
  writeConfigFile(join(dir, "cssdoc.json"), {
    rules: { "missing-summary": "error" },
    overrides: [
      { files: "docs/*.css", rules: { "missing-summary": "off" } },
      { files: ["docs/special.css"], rules: { "missing-summary": "warn" } },
    ],
  });
  const configFile = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

  expect(configFile.hasErrors).toBe(false);
  expect(configFile.ruleSeveritiesForFile(join(dir, "src/a.css"))["missing-summary"]).toBe("error");
  expect(configFile.ruleSeveritiesForFile(join(dir, "docs/a.css"))["missing-summary"]).toBe("off");
  expect(configFile.ruleSeveritiesForFile(join(dir, "docs/special.css"))["missing-summary"]).toBe(
    "warn",
  );
});

test("all registered rules are accepted globally and in file overrides", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-catalog-"));
  const file = join(dir, "cssdoc.json");
  const rules = Object.fromEntries(Object.keys(RULE_CATALOG).map((name) => [name, "warn"]));
  const overrides = Object.fromEntries(Object.keys(RULE_CATALOG).map((name) => [name, "error"]));
  try {
    writeConfigFile(file, { rules, overrides: [{ files: "*.css", rules: overrides }] });
    const config = CssDocConfigFile.loadFile(file);

    expect(config.messages).toEqual([]);
    expect(config.ruleSeverities).toEqual(rules);
    expect(config.ruleSeveritiesForFile(join(dir, "card.css"))).toEqual(overrides);

    writeConfigFile(file, { rules: { "not-a-rule": "warn" } });

    expect(CssDocConfigFile.loadFile(file).hasErrors).toBe(true);

    writeConfigFile(file, { overrides: [{ files: "*.css", rules: { "not-a-rule": "warn" } }] });

    expect(CssDocConfigFile.loadFile(file).hasErrors).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("inherited rule overrides stay relative to the file that authored them", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-inherited-overrides-"));
  mkdirSync(join(dir, "base"));
  mkdirSync(join(dir, "app"));
  writeConfigFile(join(dir, "base", "cssdoc.json"), {
    rules: { "undocumented-surface": "warn" },
    overrides: [{ files: "legacy/*.css", rules: { "undocumented-surface": "off" } }],
  });
  writeConfigFile(join(dir, "app", "cssdoc.json"), {
    extends: ["../base/cssdoc.json"],
    rules: { "missing-summary": "error" },
    overrides: [{ files: "local/*.css", rules: { "missing-summary": "warn" } }],
  });
  const configFile = CssDocConfigFile.loadFile(join(dir, "app", "cssdoc.json"));

  expect(configFile.hasErrors).toBe(false);
  expect(
    configFile.ruleSeveritiesForFile(join(dir, "base", "legacy", "a.css"))["undocumented-surface"],
  ).toBe("off");
  expect(
    configFile.ruleSeveritiesForFile(join(dir, "app", "legacy", "a.css"))["undocumented-surface"],
  ).toBe("warn");
  expect(
    configFile.ruleSeveritiesForFile(join(dir, "app", "local", "a.css"))["missing-summary"],
  ).toBe("warn");
});

test("unknown rule keys are rejected by schema validation", () => {
  const configFile = CssDocConfigFile.loadFile(fixture("invalid-rules.cssdoc.json"));

  expect(configFile.hasErrors).toBe(true);
  expect(configFile.getErrorSummary()).toContain(
    'Schema error at /rules: must NOT have additional properties: "unknown-rule"',
  );
});

test("unknown override rule keys are rejected by schema validation", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-invalid-overrides-"));
  writeConfigFile(join(dir, "cssdoc.json"), {
    overrides: [{ files: "*.css", rules: { nope: "off" } }],
  });
  const configFile = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

  expect(configFile.hasErrors).toBe(true);
  expect(configFile.getErrorSummary()).toContain(
    'Schema error at /overrides/0/rules: must NOT have additional properties: "nope"',
  );
});

test("an invalid modifierConvention value is a collected schema error", () => {
  const configFile = CssDocConfigFile.loadFile(fixture("invalid-convention.cssdoc.json"));

  expect(configFile.hasErrors).toBe(true);
  expect(configFile.getErrorSummary()).toContain("Schema error");
});

test("every cssdoc.schema.json mirror is byte-identical to the source schema (no drift)", () => {
  // `cssDocSchema` is the single source of truth; scripts/generation/sync-schema.mts writes it, byte-for-byte, to
  // four locations (npm tarball, docs site, VS Code extension, repo root). This asserts none has
  // drifted — run `vp run sync:schema` to regenerate them all. Mirrored by `vp run check`.
  expect(findSchemaDrift()).toEqual([]);
});

test("providers is this file's own, not inherited via extends", () => {
  // base declares a provider; the extending file should NOT inherit it (components ≠ config).
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-prov-x-"));
  writeConfigFile(join(dir, "base.json"), { providers: [{ path: "./x.json" }] });
  writeConfigFile(join(dir, "cssdoc.json"), { extends: ["./base.json"] });
  const cf = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

  expect(cf.providers).toEqual([]);
});

test("resolveProviders loads a .css provider (its own convention) and a .json model, with hrefs", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-prov-"));
  // A local source provider (rscss) with its own cssdoc.json governing the convention.
  mkdirSync(join(dir, "vendor"));
  writeFileSync(
    join(dir, "vendor", "cssdoc.json"),
    JSON.stringify({ configVersion: 1, modifierConvention: "rscss" }),
  );
  writeFileSync(
    join(dir, "vendor", "vendor.css"),
    "/**\n * @component widget - A widget.\n */\n.widget {}\n.widget.-size-sm {}",
  );
  // A published model.json snapshot — no source, no convention needed.
  const model = parseCssDocs("/**\n * @component chip - A chip.\n */\n.chip {}");
  writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot(model)));
  writeFileSync(
    join(dir, "cssdoc.json"),
    JSON.stringify({
      configVersion: 1,
      modifierConvention: "bem",
      providers: [
        { path: "./vendor/vendor.css", baseHref: "/vendor/" },
        { path: "./model.json", baseHref: "https://x.dev/api/" },
      ],
    }),
  );
  const { entries, href, messages } = resolveProviders(
    CssDocConfigFile.loadFile(join(dir, "cssdoc.json")),
  );

  expect(messages).toEqual([]);
  expect(entries.map((e) => e.name).sort()).toEqual(["chip", "widget"]);
  // The .css provider parsed with ITS convention (rscss), not the consumer's bem.
  expect(entries.find((e) => e.name === "widget")!.modifiers.map((m) => m.name)).toContain(
    "-size-sm",
  );
  // Cross-link hrefs come from each provider's baseHref + `<name>.md`.
  expect(href("widget")).toBe("/vendor/widget.md");
  expect(href("chip")).toBe("https://x.dev/api/chip.md");
  expect(href("nope")).toBeUndefined();
});

test("resolveProviders validates complete models before prefix rewriting", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-model-"));
  try {
    const entry: CssDocEntry = {
      ...parseCssDocs("/** @component widget - A provider widget.\n */ .widget {}")[0],
      global: true,
      modifiers: [
        {
          name: "-busy",
          prop: "busy",
          selector: "[data-busy]",
          interaction: true,
          global: true,
          affects: [{ target: "child#part(.icon)", description: "Changes the icon." }],
        },
      ],
      parts: [{ name: "icon", selector: '[data-slot="icon"]' }],
      shadowParts: [
        {
          name: "label",
          selector: "::part(label)",
          modifiers: [{ name: "-bold", prop: "bold" }],
        },
      ],
      states: [{ name: "selected", kind: "attribute", selector: "[aria-selected]" }],
    };
    writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot([entry])));
    const configPath = join(dir, "cssdoc.json");
    writeConfigFile(configPath, {
      providers: [
        {
          path: "./model.json",
          prefix: { from: "widget", to: "vendor-widget" },
          baseHref: "/vendor/",
        },
      ],
    });
    const result = resolveProviders(CssDocConfigFile.loadFile(configPath));

    expect(result.messages).toEqual([]);
    expect(result.entries).toEqual([{ ...entry, className: ".vendor-widget" }]);
    expect(result.href("vendor-widget")).toBe("/vendor/widget.md");
    expect(result.href("widget")).toBeUndefined();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  { title: "null entry", corrupt: () => null, path: "/entries/1" },
  { title: "missing fields", corrupt: () => ({}), path: "/entries/1" },
  {
    title: "invalid nested modifier",
    corrupt: (entry: CssDocEntry) => ({ ...entry, modifiers: [{ name: "-busy", prop: 1 }] }),
    path: "/entries/1/modifiers/0/prop",
  },
  {
    title: "invalid recursive structure",
    corrupt: (entry: CssDocEntry) => ({
      ...entry,
      structure: [{ selector: ".unsafe", children: [{ selector: false, children: [] }] }],
    }),
    path: "/entries/1/structure/0/children/0/selector",
  },
  {
    title: "invalid custom block with escaped path characters",
    corrupt: (entry: CssDocEntry) => ({ ...entry, customBlocks: { "a/b~": [1] } }),
    path: "/entries/1/customBlocks/a~1b~0/0",
  },
])("resolveProviders rejects a $title without partially loading the model", ({ corrupt, path }) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-invalid-"));
  try {
    const unsafe = parseCssDocs("/** @component unsafe */ .unsafe {}");
    const healthy = parseCssDocs("/** @component healthy */ .healthy {}");
    writeFileSync(
      join(dir, "invalid.json"),
      JSON.stringify(modelSnapshot([...unsafe, corrupt(unsafe[0])])),
    );
    writeFileSync(join(dir, "healthy.json"), JSON.stringify(modelSnapshot(healthy)));
    const configPath = join(dir, "cssdoc.json");
    writeConfigFile(configPath, {
      providers: [
        { path: "./invalid.json", baseHref: "/invalid/" },
        { path: "./healthy.json", baseHref: "/healthy/" },
      ],
    });
    const result = resolveProviders(CssDocConfigFile.loadFile(configPath));

    expect(result.entries).toEqual(healthy);
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]).toContain('Cannot load provider "');
    expect(result.messages[0]).toContain("invalid.json");
    expect(result.messages[0]).toContain("Invalid provider model:");
    expect(result.messages[0]).toContain(path);
    expect(result.href("unsafe")).toBeUndefined();
    expect(result.href("healthy")).toBe("/healthy/healthy.md");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([null, { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries: null }])(
  "resolveProviders reports invalid top-level model data %j",
  (data) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-shape-"));
    try {
      writeFileSync(join(dir, "model.json"), JSON.stringify(data));
      const configPath = join(dir, "cssdoc.json");
      writeConfigFile(configPath, { providers: [{ path: "./model.json" }] });
      const result = resolveProviders(CssDocConfigFile.loadFile(configPath));

      expect(result.entries).toEqual([]);
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0]).toContain("Cannot load provider");
      expect(result.messages[0]).toContain("model.json");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test.each([
  {
    title: "legacy model array",
    model: parseCssDocs("/** @component legacy */ .legacy {}"),
    message: "legacy unversioned model array",
  },
  {
    title: "unversioned entries wrapper",
    model: { entries: [] },
    message: "missing modelSchemaVersion",
  },
  {
    title: "unsupported preview revision",
    model: { modelSchemaVersion: "1.0.0-preview.16", entries: [] },
    message: "unsupported modelSchemaVersion",
  },
  {
    title: "RC.2 provider model",
    model: { modelSchemaVersion: "1.0.0-preview.17", entries: [] },
    message: "unsupported modelSchemaVersion",
  },
])("resolveProviders rejects a $title with regeneration guidance", ({ model, message }) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-version-"));
  try {
    writeFileSync(join(dir, "model.json"), JSON.stringify(model));
    const configPath = join(dir, "cssdoc.json");
    writeConfigFile(configPath, { providers: [{ path: "./model.json" }] });
    const result = resolveProviders(CssDocConfigFile.loadFile(configPath));

    expect(result.entries).toEqual([]);
    expect(result.complete).toBe(false);
    expect(result.messages[0]).toContain('Cannot load provider "./model.json"');
    expect(result.messages[0]).toContain(join(dir, "model.json"));
    expect(result.messages[0]).toContain(message);
    expect(result.messages[0]).toMatch(/regenerate/iu);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resolveProviders accepts an empty versioned model snapshot", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-empty-"));
  try {
    writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot([])));
    const configPath = join(dir, "cssdoc.json");
    writeConfigFile(configPath, { providers: [{ path: "./model.json" }] });

    expect(resolveProviders(CssDocConfigFile.loadFile(configPath))).toMatchObject({
      entries: [],
      complete: true,
      messages: [],
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resolveProviders reports an unresolvable provider without throwing", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-prov-miss-"));
  writeFileSync(
    join(dir, "cssdoc.json"),
    JSON.stringify({ configVersion: 1, providers: [{ path: "./missing.json" }] }),
  );
  const { entries, messages } = resolveProviders(
    CssDocConfigFile.loadFile(join(dir, "cssdoc.json")),
  );

  expect(entries).toEqual([]);
  expect(messages[0]).toContain("missing.json");
});

test("resolveProviders reports invalid configuration governing a provider stylesheet", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-config-error-"));
  try {
    mkdirSync(join(dir, "provider"));
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({ configVersion: 1, providers: [{ path: "./provider/components.css" }] }),
    );
    writeFileSync(
      join(dir, "provider", "cssdoc.json"),
      JSON.stringify({ configVersion: 1, rules: { "unknown-rule": "warn" } }),
    );
    writeFileSync(join(dir, "provider", "components.css"), ".button { color: red; }");
    const result = resolveProviders(CssDocConfigFile.loadFile(join(dir, "cssdoc.json")));

    expect(result.entries).toEqual([]);
    expect(result.messages.join("\n")).toContain('additional properties: "unknown-rule"');
    expect(result.messages.join("\n")).toContain("components.css");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resolveProviders expands stylesheet globs and reports unmatched patterns", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-provider-globs-"));
  try {
    mkdirSync(join(dir, "generated"));
    for (const name of ["alpha", "beta"]) {
      writeFileSync(
        join(dir, "generated", `${name}.css`),
        `/** @component ${name} */\n.${name} {}\n`,
      );
    }
    const configPath = join(dir, "cssdoc.json");
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        providers: [{ path: "./generated/*.css" }, { path: "./missing/*.css" }],
      }),
    );
    const result = resolveProviders(CssDocConfigFile.loadFile(configPath));

    expect(result.entries.map((entry) => entry.name)).toEqual(["alpha", "beta"]);
    expect(result.messages).toEqual(['Provider "./missing/*.css": glob pattern matched no files']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resolveProviders' prefix rewrite is verbatim — no separator assumed or added", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-prov-prefix-"));
  const model = parseCssDocs(
    "/**\n * @component alert - An alert.\n * @modifier -color-danger — Danger.\n */\n.vendor-alert { color: var(--vendor-alert-color); }\n.vendor-alert.-color-danger {}",
  );
  writeFileSync(join(dir, "model.json"), JSON.stringify(modelSnapshot(model)));

  const resolve = (prefix?: { from: string; to?: string; isRegExp?: boolean }) => {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        providers: [{ path: "./model.json", ...(prefix ? { prefix } : {}) }],
      }),
    );
    return resolveProviders(CssDocConfigFile.loadFile(join(dir, "cssdoc.json")));
  };

  // No `prefix` at all — the default, a no-op. This is the regression guard for "without doing
  // anything, the published prefix is maintained".
  expect(resolve().entries[0].className).toBe(".vendor-alert");

  // `to` is spliced in verbatim — no "-" (or any separator) is assumed, so this drops the separator
  // entirely, matching a consumer who built with no separator at all (`ialert`, not `i-alert`).
  expect(resolve({ from: "vendor-", to: "i" }).entries[0].className).toBe(".ialert");

  // An explicit separator in `to` is honored exactly as given.
  expect(resolve({ from: "vendor-", to: "acme-" }).entries[0].className).toBe(".acme-alert");

  // Omitting `to` (or "") strips the prefix to a bare class.
  expect(resolve({ from: "vendor-" }).entries[0].className).toBe(".alert");

  // `isRegExp` treats `from` as a regex source, anchored to the start.
  expect(resolve({ from: "(?:vendor|pfx)-", to: "", isRegExp: true }).entries[0].className).toBe(
    ".alert",
  );

  // Modifiers and custom properties are untouched — only the base `className` is rewritten.
  const rewritten = resolve({ from: "vendor-", to: "acme-" }).entries[0];

  expect(rewritten.modifiers.map((m) => m.name)).toContain("-color-danger");
  expect(rewritten.cssPropertiesConsumed.map((t) => t.name)).toContain("--vendor-alert-color");
});
