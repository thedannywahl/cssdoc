import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { createConfigLoader, CssDocConfigFile } from "../src/index.ts";

test("reports malformed JSON, missing extends packages, and circular config chains", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-errors-"));
  const path = join(dir, "cssdoc.json");
  try {
    writeFileSync(path, '{"rules":');
    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain("Invalid JSON at offset");

    writeFileSync(path, JSON.stringify({ extends: ["cssdoc-nonexistent-test-package"] }));
    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain("Cannot resolve extends");

    writeFileSync(path, JSON.stringify({ extends: ["./missing.json"] }));
    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain(
      'Cannot resolve extends "./missing.json": file not found',
    );

    writeFileSync(path, JSON.stringify({ extends: ["./parent.json"] }));
    writeFileSync(join(dir, "parent.json"), JSON.stringify({ extends: ["./cssdoc.json"] }));
    const config = CssDocConfigFile.loadFile(path);
    expect(config.hasErrors).toBe(true);
    expect(config.getErrorSummary()).toContain("Circular extends reference");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("noStandardTags can be disabled or reset in a child config", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-standard-tags-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", { noStandardTags: true });
    write("enabled.json", { extends: ["./base.json"], noStandardTags: false });
    write("reset.json", { extends: ["./base.json"], noStandardTags: null });
    write("inherit.json", { extends: ["./base.json"] });

    for (const name of ["enabled.json", "reset.json"]) {
      const config = CssDocConfigFile.loadFile(join(dir, name));
      expect(config.getErrorSummary()).toBe("");
      const configuration = config.toConfiguration();
      expect(configuration.isTagSupported(configuration.tryGetTagDefinition("part")!)).toBe(true);
    }

    const inherited = CssDocConfigFile.loadFile(join(dir, "inherit.json"));
    const configuration = inherited.toConfiguration();
    expect(configuration.isTagSupported(configuration.tryGetTagDefinition("part")!)).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("supportForTags null resets entries or the full inherited map to defaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-support-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", { supportForTags: { part: false, summary: false } });
    write("entry-reset.json", {
      extends: ["./base.json"],
      supportForTags: { part: null },
    });
    write("all-reset.json", { extends: ["./base.json"], supportForTags: null });
    write("empty.json", { extends: ["./base.json"], supportForTags: {} });

    const entryReset = CssDocConfigFile.loadFile(join(dir, "entry-reset.json")).toConfiguration();
    expect(entryReset.isTagSupported(entryReset.tryGetTagDefinition("part")!)).toBe(true);
    expect(entryReset.isTagSupported(entryReset.tryGetTagDefinition("summary")!)).toBe(false);

    const allReset = CssDocConfigFile.loadFile(join(dir, "all-reset.json")).toConfiguration();
    expect(allReset.isTagSupported(allReset.tryGetTagDefinition("part")!)).toBe(true);
    expect(allReset.isTagSupported(allReset.tryGetTagDefinition("summary")!)).toBe(true);

    const empty = CssDocConfigFile.loadFile(join(dir, "empty.json")).toConfiguration();
    expect(empty.isTagSupported(empty.tryGetTagDefinition("part")!)).toBe(false);
    expect(empty.isTagSupported(empty.tryGetTagDefinition("summary")!)).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("stages apply ordered vocabulary operations and reject conflicts", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-stages-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", { stages: { add: ["preview"], remove: ["experimental"] } });
    write("child.json", {
      extends: ["./base.json"],
      stages: { add: ["experimental"], remove: ["preview"] },
    });
    write("conflict.json", { stages: { add: ["preview"], remove: ["preview"] } });
    write("invalid.json", { stages: { add: ["Preview"] } });

    const base = CssDocConfigFile.loadFile(join(dir, "base.json"));
    expect(base.getErrorSummary()).toBe("");
    const baseConfiguration = base.toConfiguration();
    expect(baseConfiguration.isReleaseStage("preview")).toBe(true);
    expect(baseConfiguration.isReleaseStage("experimental")).toBe(false);

    const child = CssDocConfigFile.loadFile(join(dir, "child.json"));
    expect(child.getErrorSummary()).toBe("");
    const childConfiguration = child.toConfiguration();
    expect(childConfiguration.isReleaseStage("preview")).toBe(false);
    expect(childConfiguration.isReleaseStage("experimental")).toBe(true);

    const conflict = CssDocConfigFile.loadFile(join(dir, "conflict.json"));
    expect(conflict.getErrorSummary()).toContain('Stage "preview" can\'t be added and removed');
    const invalid = CssDocConfigFile.loadFile(join(dir, "invalid.json"));
    expect(invalid.getErrorSummary()).toContain("/stages/add/0");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("cached loading rejects invalid configs without caching the failure", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-loader-"));
  const path = join(dir, "cssdoc.json");
  try {
    const load = createConfigLoader();
    writeFileSync(path, JSON.stringify({ rules: { "unknown-rule": "warn" } }));
    expect(() => load(dir)).toThrow('additional properties: "unknown-rule"');
    writeFileSync(path, JSON.stringify({ rules: { "missing-summary": "error" } }));
    const config = load(dir);
    expect(config.ruleSeverities["missing-summary"]).toBe("error");
    expect(load(dir)).toBe(config);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("diamond inheritance applies shared ancestors once before their descendants", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-diamond-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", {
      rules: { "missing-summary": "warn" },
      overrides: [{ files: "*.css", rules: { "undocumented-part": "warn" } }],
      prose: { mode: "markdown" },
      globalPrecedence: "base",
      naming: { component: "camelCase" },
      render: { headingPrefix: "Base" },
    });
    write("left.json", {
      extends: ["./base.json"],
      rules: { "missing-summary": "error" },
      overrides: [{ files: "*.css", rules: { "undocumented-part": "error" } }],
      prose: { mode: "plain" },
      globalPrecedence: "global",
      naming: { component: "pascalCase" },
      render: { headingPrefix: "Left" },
    });
    write("right.json", { extends: ["./base.json"] });
    write("cssdoc.json", { extends: ["./left.json", "./right.json", "./base.json"] });
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));
    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleSeverities["missing-summary"]).toBe("error");
    expect(config.ruleOverrides).toHaveLength(2);
    expect(config.ruleSeveritiesForFile(join(dir, "a.css"))["undocumented-part"]).toBe("error");
    expect(config.globalPrecedence).toBe("global");
    expect(config.toConfiguration().globalPrecedence).toBe("global");
    expect(config.toConfiguration().proseModeFor("@part")).toBe("plain");
    expect(config.naming.component).toBe("pascalCase");
    expect(config.render.headingPrefix).toBe("Left");
    expect(config.extendsFiles[1].toConfiguration().proseModeFor("@part")).toBe("markdown");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("later inherited rule layers override earlier file matches", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-rule-layers-"));
  try {
    writeFileSync(
      join(dir, "base.json"),
      JSON.stringify({
        rules: { "missing-summary": "warn", "undocumented-part": "warn" },
        overrides: [{ files: "*.css", rules: { "missing-summary": "off" } }],
      }),
    );
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        extends: ["./base.json"],
        rules: { "missing-summary": "error" },
        overrides: [
          { files: "specific.css", rules: { "missing-summary": "warn" } },
          { files: "specific.css", rules: { "undocumented-part": "off" } },
        ],
      }),
    );
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));
    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleSeveritiesForFile(join(dir, "other.css"))).toEqual({
      "missing-summary": "error",
      "undocumented-part": "warn",
    });
    expect(config.ruleSeveritiesForFile(join(dir, "specific.css"))).toEqual({
      "missing-summary": "warn",
      "undocumented-part": "off",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("null clears inherited overrides without clearing global rule settings", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-override-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", {
      rules: { "missing-summary": "warn" },
      overrides: [{ files: "*.css", rules: { "missing-summary": "off" } }],
    });
    write("middle.json", {
      extends: ["./base.json"],
      rules: { "undocumented-part": "error" },
      overrides: [{ files: "specific.css", rules: { "undocumented-part": "off" } }],
    });
    write("empty.json", { extends: ["./middle.json"], overrides: [] });
    write("reset.json", { extends: ["./middle.json"], overrides: null });
    write("cssdoc.json", {
      extends: ["./reset.json"],
      overrides: [{ files: "specific.css", rules: { "missing-summary": "error" } }],
    });
    const empty = CssDocConfigFile.loadFile(join(dir, "empty.json"));
    expect(empty.hasErrors).toBe(false);
    expect(empty.ruleOverrides).toHaveLength(2);
    expect(empty.ruleSeveritiesForFile(join(dir, "specific.css"))).toEqual({
      "missing-summary": "off",
      "undocumented-part": "off",
    });
    const reset = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));
    expect(reset.getErrorSummary()).toBe("");
    expect(reset.ruleOverrides).toHaveLength(1);
    expect(reset.ruleSeveritiesForFile(join(dir, "other.css"))).toEqual({
      "missing-summary": "warn",
      "undocumented-part": "error",
    });
    expect(reset.ruleSeveritiesForFile(join(dir, "specific.css"))).toEqual({
      "missing-summary": "error",
      "undocumented-part": "error",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rule resets clear inherited explicit severities in layer and file order", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-rule-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", {
      rules: { "missing-summary": "error", "undocumented-part": "off" },
      overrides: [{ files: "*.css", rules: { "missing-summary": "warn" } }],
    });
    write("child.json", {
      extends: ["./base.json"],
      rules: { "missing-summary": null },
      overrides: [
        { files: "reset.css", rules: { "undocumented-part": null } },
        { files: "all.css", rules: null },
        { files: "all.css", rules: { "missing-summary": "error" } },
      ],
    });
    const config = CssDocConfigFile.loadFile(join(dir, "child.json"));
    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleSeverities).toEqual({ "undocumented-part": "off" });
    expect(config.ruleSeveritiesForFile(join(dir, "ordinary.css"))).toEqual({
      "undocumented-part": "off",
    });
    expect(config.ruleSeveritiesForFile(join(dir, "reset.css"))).toEqual({});
    expect(config.ruleSeveritiesForFile(join(dir, "all.css"))).toEqual({
      "missing-summary": "error",
    });

    write("reset.json", { extends: ["./base.json"], rules: null });
    write("grandchild.json", {
      extends: ["./reset.json"],
      rules: { "undocumented-part": "error" },
    });
    const reset = CssDocConfigFile.loadFile(join(dir, "grandchild.json"));
    expect(reset.getErrorSummary()).toBe("");
    expect(reset.ruleSeverities).toEqual({ "undocumented-part": "error" });
    expect(reset.ruleSeveritiesForFile(join(dir, "ordinary.css"))).toEqual({
      "undocumented-part": "error",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("empty rule option families preserve inherited policy fields", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-rule-options-"));
  try {
    writeFileSync(
      join(dir, "base.json"),
      JSON.stringify({
        ruleOptions: { values: { allowInherit: true }, sealed: { mode: "compat" } },
      }),
    );
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({ extends: ["./base.json"], ruleOptions: { values: {}, sealed: {} } }),
    );
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));
    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleOptions).toEqual({
      values: { allowInherit: true },
      sealed: { mode: "compat" },
    });
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        extends: ["./base.json"],
        ruleOptions: { values: { allowInherit: false }, sealed: { mode: "strict" } },
      }),
    );
    expect(CssDocConfigFile.loadFile(join(dir, "cssdoc.json")).ruleOptions).toEqual({
      values: { allowInherit: false },
      sealed: { mode: "strict" },
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("ruleOptions null clears inherited families and fields", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-rule-option-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", {
      ruleOptions: {
        values: { allowInherit: true },
        sealed: { mode: "compat" },
      },
    });
    write("field-reset.json", {
      extends: ["./base.json"],
      ruleOptions: {
        values: { allowInherit: null },
        sealed: { mode: null },
      },
    });
    write("family-reset.json", {
      extends: ["./base.json"],
      ruleOptions: { values: null },
    });
    write("all-reset.json", {
      extends: ["./base.json"],
      ruleOptions: null,
    });
    const fieldReset = CssDocConfigFile.loadFile(join(dir, "field-reset.json"));
    expect(fieldReset.getErrorSummary()).toBe("");
    expect(fieldReset.ruleOptions).toEqual({});
    const familyReset = CssDocConfigFile.loadFile(join(dir, "family-reset.json"));
    expect(familyReset.getErrorSummary()).toBe("");
    expect(familyReset.ruleOptions).toEqual({ sealed: { mode: "compat" } });
    const allReset = CssDocConfigFile.loadFile(join(dir, "all-reset.json"));
    expect(allReset.getErrorSummary()).toBe("");
    expect(allReset.ruleOptions).toEqual({});
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("naming null resets inherited conventions by object or field", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-naming-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", { naming: { component: "lowercase", part: "camelCase" } });
    write("field-reset.json", {
      extends: ["./base.json"],
      naming: { component: null },
    });
    write("all-reset.json", { extends: ["./base.json"], naming: null });
    write("empty.json", { extends: ["./base.json"], naming: {} });
    const fieldReset = CssDocConfigFile.loadFile(join(dir, "field-reset.json"));
    expect(fieldReset.getErrorSummary()).toBe("");
    expect(fieldReset.naming).toEqual({ part: "camelCase" });
    const allReset = CssDocConfigFile.loadFile(join(dir, "all-reset.json"));
    expect(allReset.getErrorSummary()).toBe("");
    expect(allReset.naming).toEqual({});
    const empty = CssDocConfigFile.loadFile(join(dir, "empty.json"));
    expect(empty.getErrorSummary()).toBe("");
    expect(empty.naming).toEqual({ component: "lowercase", part: "camelCase" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("parser scalar nulls reset inherited settings to built-in defaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-parser-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", {
      modifierConvention: "bare",
      inlineComments: "ignore",
    });
    write("reset.json", {
      extends: ["./base.json"],
      modifierConvention: null,
      inlineComments: null,
    });
    write("inherit.json", { extends: ["./base.json"] });

    const config = CssDocConfigFile.loadFile(join(dir, "reset.json"));
    expect(config.getErrorSummary()).toBe("");
    expect(config.toConfiguration().modifierConvention).toMatchObject({
      structure: "suffix",
      separator: "--",
    });
    expect(config.toConfiguration().inlineComments).toBe("append");

    const inherited = CssDocConfigFile.loadFile(join(dir, "inherit.json"));
    expect(inherited.getErrorSummary()).toBe("");
    expect(inherited.toConfiguration().modifierConvention.structure).toBe("chained");
    expect(inherited.toConfiguration().inlineComments).toBe("ignore");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("structureIgnore null clears inherited patterns while an empty array preserves them", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-structure-ignore-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", { structureIgnore: ["vendor-*", "utility"] });
    write("reset.json", { extends: ["./base.json"], structureIgnore: null });
    write("empty.json", { extends: ["./base.json"], structureIgnore: [] });

    const reset = CssDocConfigFile.loadFile(join(dir, "reset.json"));
    expect(reset.getErrorSummary()).toBe("");
    expect(reset.structureIgnore).toEqual([]);
    const empty = CssDocConfigFile.loadFile(join(dir, "empty.json"));
    expect(empty.getErrorSummary()).toBe("");
    expect(empty.structureIgnore).toEqual(["vendor-*", "utility"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("render resets clear inherited options and restore surface defaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-render-reset-"));
  const write = (name: string, value: object): void =>
    writeFileSync(join(dir, name), JSON.stringify(value));
  try {
    write("base.json", {
      render: {
        includeInternal: true,
        headingPrefix: "Base: ",
        sectionOrder: ["examples"],
        exampleFilters: {
          markdown: { labels: ["docs"] },
          html: { labels: ["docs"] },
        },
      },
    });
    write("partial-reset.json", {
      extends: ["./base.json"],
      render: {
        includeInternal: null,
        headingPrefix: null,
        sectionOrder: null,
        exampleFilters: { markdown: null },
      },
    });
    write("filter-reset.json", {
      extends: ["./base.json"],
      render: { exampleFilters: null },
    });
    write("all-reset.json", { extends: ["./base.json"], render: null });
    const partial = CssDocConfigFile.loadFile(join(dir, "partial-reset.json"));
    expect(partial.getErrorSummary()).toBe("");
    expect(partial.render).toEqual({
      exampleFilters: { markdown: null, html: { labels: ["docs"] } },
    });
    const all = CssDocConfigFile.loadFile(join(dir, "all-reset.json"));
    expect(all.getErrorSummary()).toBe("");
    expect(all.render).toEqual({});
    const filterReset = CssDocConfigFile.loadFile(join(dir, "filter-reset.json"));
    expect(filterReset.getErrorSummary()).toBe("");
    expect(filterReset.render).toEqual({
      includeInternal: true,
      headingPrefix: "Base: ",
      sectionOrder: ["examples"],
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resets inherited prose settings and ignores overrides outside their config directory", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-reset-"));
  try {
    writeFileSync(join(dir, "parent.json"), JSON.stringify({ prose: { mode: "plain" } }));
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        extends: ["./parent.json"],
        prose: null,
        overrides: [{ files: "*.css", rules: { "missing-summary": "off" } }],
      }),
    );
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));
    expect(config.hasErrors).toBe(false);
    expect(config.toConfiguration().proseModeFor("@part")).toBe("markdown");
    expect(config.ruleSeveritiesForFile(join(dir, "..", "outside.css"))).toEqual({});
    expect(config.ruleSeveritiesForFile(join(dir, "inside.css"))).toEqual({
      "missing-summary": "off",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
