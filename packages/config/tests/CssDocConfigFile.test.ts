import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { createConfigLoader, CssDocConfigFile } from "../src/index.ts";

const writeConfigFile = (path: string, value: object): void =>
  writeFileSync(path, JSON.stringify({ configVersion: 1, ...value }));

test("file lint policies merge in layer and override order with resets", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-file-policies-"));
  try {
    writeConfigFile(join(dir, "base.json"), {
      naming: { component: "camelCase", part: "lowercase" },
      ruleOptions: { propertyNamespaces: ["base"], tagOrder: ["example"], sinceFormat: "semver" },
      overrides: [
        {
          files: "src/*.css",
          naming: { part: null },
          ruleOptions: { propertyNamespaces: ["local"], tagOrder: [] },
        },
      ],
    });
    writeConfigFile(join(dir, "cssdoc.json"), {
      extends: ["./base.json"],
      naming: { component: "pascalCase" },
      ruleOptions: { sinceFormat: "any", propertyNameForm: "bare" },
      overrides: [
        {
          files: "src/*.css",
          naming: { part: "camelCase" },
          ruleOptions: { propertyNamespaces: null, sinceFormat: { pattern: "^v[0-9]+$" } },
        },
        { files: "src/reset.css", naming: null, ruleOptions: null },
      ],
    });
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.lintPolicyForFile(join(dir, "src/card.css"))).toEqual({
      naming: { component: "pascalCase", part: "camelCase" },
      ruleOptions: {
        tagOrder: [],
        propertyNameForm: "bare",
        sinceFormat: { pattern: "^v[0-9]+$" },
      },
    });
    expect(config.lintPolicyForFile(join(dir, "other.css"))).toEqual({
      naming: { component: "pascalCase", part: "lowercase" },
      ruleOptions: {
        propertyNamespaces: ["base"],
        tagOrder: ["example"],
        propertyNameForm: "bare",
        sinceFormat: "any",
      },
    });
    expect(config.lintPolicyForFile(join(dir, "src/reset.css"))).toEqual({
      naming: {},
      ruleOptions: {},
    });

    writeConfigFile(join(dir, "invalid.json"), {
      overrides: [{ files: "*.css", membership: { reciprocity: "require" } }],
    });

    expect(CssDocConfigFile.loadFile(join(dir, "invalid.json")).hasErrors).toBe(true);

    writeConfigFile(join(dir, "invalid-model-policy.json"), {
      overrides: [{ files: "*.css", ruleOptions: { membership: { reciprocity: "require" } } }],
    });

    expect(CssDocConfigFile.loadFile(join(dir, "invalid-model-policy.json")).hasErrors).toBe(true);

    writeConfigFile(join(dir, "invalid-policy.json"), {
      overrides: [{ files: "*.css", ruleOptions: { sinceFormat: { pattern: "[" } } }],
    });

    expect(CssDocConfigFile.loadFile(join(dir, "invalid-policy.json")).getErrorSummary()).toContain(
      "Invalid sinceFormat pattern",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("reports malformed JSON, missing extends packages, and circular config chains", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-errors-"));
  const path = join(dir, "cssdoc.json");
  try {
    writeFileSync(path, '{"rules":');

    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain("Invalid JSON at offset");

    writeConfigFile(path, { extends: ["cssdoc-nonexistent-test-package"] });

    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain("Cannot resolve extends");

    writeConfigFile(path, { extends: ["./missing.json"] });

    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain(
      'Cannot resolve extends "./missing.json": file not found',
    );

    writeConfigFile(path, { extends: ["./parent.json"] });
    writeConfigFile(join(dir, "parent.json"), { extends: ["./cssdoc.json"] });
    const config = CssDocConfigFile.loadFile(path);

    expect(config.hasErrors).toBe(true);
    expect(config.getErrorSummary()).toContain("Circular extends reference");
    expect(config.getErrorSummary()).toContain(`${path} -> ${join(dir, "parent.json")} -> ${path}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  ["  ", "Invalid JSON at offset 2: ValueExpected"],
  ["null", "Config must be a JSON object with configVersion 1"],
  ["[]", "Config must be a JSON object with configVersion 1"],
])("reports invalid config root %j", (source, message) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-root-"));
  const path = join(dir, "cssdoc.json");
  try {
    writeFileSync(path, source);

    expect(CssDocConfigFile.loadFile(path).getErrorSummary()).toContain(message);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("reports invalid naming regexes in config layers and file overrides", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-naming-"));
  try {
    const path = join(dir, "cssdoc.json");
    writeConfigFile(path, {
      naming: { component: "[" },
      overrides: [{ files: "*.css", naming: { part: "(" } }],
    });
    const config = CssDocConfigFile.loadFile(path);

    expect(config.hasErrors).toBe(true);
    expect(config.getErrorSummary()).toContain("Invalid naming.component pattern");
    expect(config.getErrorSummary()).toContain("Invalid naming.part pattern");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("requires configVersion 1 for every file in an extends chain", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-version-"));
  try {
    const missingPath = join(dir, "missing.json");
    const incompatiblePath = join(dir, "incompatible.json");
    const missingParentPath = join(dir, "missing-parent.json");
    const missingChildPath = join(dir, "missing-child.json");
    const parentPath = join(dir, "parent.json");
    const childPath = join(dir, "child.json");
    writeFileSync(missingPath, JSON.stringify({ rules: {} }));
    writeConfigFile(incompatiblePath, { configVersion: 2 });
    writeFileSync(missingParentPath, JSON.stringify({ rules: {} }));
    writeConfigFile(missingChildPath, { extends: ["./missing-parent.json"] });
    writeConfigFile(parentPath, { configVersion: 0 });
    writeConfigFile(childPath, { extends: ["./parent.json"] });

    expect(CssDocConfigFile.loadFile(missingPath).getErrorSummary()).toContain(
      "Missing required configVersion",
    );
    expect(CssDocConfigFile.loadFile(missingPath).getErrorSummary()).toContain(
      "cssdoc migrate-config",
    );
    expect(CssDocConfigFile.loadFile(incompatiblePath).getErrorSummary()).toContain(
      "Unsupported configVersion 2",
    );
    expect(CssDocConfigFile.loadFile(missingChildPath).getErrorSummary()).toContain(
      `${missingParentPath}: Missing required configVersion`,
    );
    expect(CssDocConfigFile.loadFile(childPath).getErrorSummary()).toContain(
      "Unsupported configVersion 0",
    );
    expect(CssDocConfigFile.loadFile(childPath).getErrorSummary()).toContain(
      "cssdoc migrate-config",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("noStandardTags can be disabled or reset in a child config", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-standard-tags-reset-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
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

test("supportForTags reports unknown tags while accepting inherited and local definitions", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-support-validation-"));
  try {
    writeConfigFile(join(dir, "base.json"), {
      tagDefinitions: [{ tagName: "custom", syntaxKind: "block" }],
    });
    writeConfigFile(join(dir, "cssdoc.json"), {
      extends: ["./base.json"],
      tagDefinitions: [{ tagName: "local", syntaxKind: "block" }],
      supportForTags: {
        custom: false,
        local: true,
        property: true,
        cssproperty: false,
        bogus: true,
      },
    });
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config.hasErrors).toBe(true);
    expect(config.getErrorSummary()).toContain('Unknown tag "cssproperty" in supportForTags.');
    expect(config.getErrorSummary()).toContain('Unknown tag "bogus" in supportForTags.');
    expect(config.getErrorSummary()).not.toContain('Unknown tag "custom"');
    expect(config.getErrorSummary()).not.toContain('Unknown tag "local"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("supportForTags null resets entries or the full inherited map to defaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-support-reset-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", { supportForTags: { part: false, remarks: false } });
    write("entry-reset.json", {
      extends: ["./base.json"],
      supportForTags: { part: null },
    });
    write("all-reset.json", { extends: ["./base.json"], supportForTags: null });
    write("empty.json", { extends: ["./base.json"], supportForTags: {} });

    const entryReset = CssDocConfigFile.loadFile(join(dir, "entry-reset.json")).toConfiguration();

    expect(entryReset.isTagSupported(entryReset.tryGetTagDefinition("part")!)).toBe(true);
    expect(entryReset.isTagSupported(entryReset.tryGetTagDefinition("remarks")!)).toBe(false);

    const allReset = CssDocConfigFile.loadFile(join(dir, "all-reset.json")).toConfiguration();

    expect(allReset.isTagSupported(allReset.tryGetTagDefinition("part")!)).toBe(true);
    expect(allReset.isTagSupported(allReset.tryGetTagDefinition("remarks")!)).toBe(true);

    const empty = CssDocConfigFile.loadFile(join(dir, "empty.json")).toConfiguration();

    expect(empty.isTagSupported(empty.tryGetTagDefinition("part")!)).toBe(false);
    expect(empty.isTagSupported(empty.tryGetTagDefinition("remarks")!)).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("custom inline metadata resolves parent aliases and validates parent capability", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-inline-metadata-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      tagDefinitions: [{ tagName: "modifierAlias", syntaxKind: "modifier", aliasFor: "modifier" }],
    });
    write("valid.json", {
      extends: ["./base.json"],
      tagDefinitions: [
        {
          tagName: "audience",
          syntaxKind: "inline",
          metadata: { parents: ["modifierAlias", "@example"], argument: "required" },
        },
      ],
    });
    write("unknown.json", {
      tagDefinitions: [
        {
          tagName: "audience",
          syntaxKind: "inline",
          metadata: { parents: ["missing"], argument: "required" },
        },
      ],
    });
    write("duplicate.json", {
      tagDefinitions: [
        { tagName: "modifierAlias", syntaxKind: "modifier", aliasFor: "modifier" },
        {
          tagName: "audience",
          syntaxKind: "inline",
          metadata: {
            parents: ["modifier", "modifierAlias"],
            argument: "required",
          },
        },
      ],
    });
    write("unsupported.json", {
      tagDefinitions: [
        { tagName: "customBlock", syntaxKind: "block" },
        {
          tagName: "audience",
          syntaxKind: "inline",
          metadata: { parents: ["customBlock"], argument: "required" },
        },
      ],
    });

    const valid = CssDocConfigFile.loadFile(join(dir, "valid.json"));

    expect(valid.getErrorSummary()).toBe("");
    expect(valid.tagDefinitions.find(({ tagName }) => tagName === "@audience")?.metadata).toEqual({
      parents: ["modifier", "example"],
      argument: "required",
    });
    expect(CssDocConfigFile.loadFile(join(dir, "unknown.json")).getErrorSummary()).toContain(
      'Unknown metadata parent "missing"',
    );
    expect(CssDocConfigFile.loadFile(join(dir, "duplicate.json")).getErrorSummary()).toContain(
      'Duplicate metadata parent "modifier"',
    );
    expect(CssDocConfigFile.loadFile(join(dir, "unsupported.json")).getErrorSummary()).toContain(
      'Metadata parent "customBlock" for "@audience" doesn\'t support header metadata',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("stages apply ordered vocabulary operations and reject conflicts", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-stages-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", { stages: { add: ["preview"], remove: ["experimental"] } });
    write("child.json", {
      extends: ["./base.json"],
      stages: { add: ["experimental"], remove: ["preview"] },
    });
    write("conflict.json", { stages: { add: ["preview"], remove: ["preview"] } });
    write("invalid.json", { stages: { add: ["Preview"] } });
    write("add-only.json", { stages: { add: ["preview"] } });
    write("remove-only.json", {
      extends: ["./add-only.json"],
      stages: { remove: ["preview"] },
    });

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

    const partial = CssDocConfigFile.loadFile(join(dir, "remove-only.json"));

    expect(partial.getErrorSummary()).toBe("");
    expect(partial.toConfiguration().isReleaseStage("preview")).toBe(false);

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
    writeConfigFile(path, { rules: { "unknown-rule": "warn" } });

    expect(() => load(dir)).toThrow('additional properties: "unknown-rule"');

    writeConfigFile(path, { rules: { "missing-summary": "error" } });
    const config = load(dir);

    expect(config.ruleSeverities["missing-summary"]).toBe("error");
    expect(load(dir)).toBe(config);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("cached loading refreshes inherited files and discovers nearer configs", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-refresh-"));
  const nested = join(dir, "nested");
  const configPath = join(dir, "cssdoc.json");
  const basePath = join(dir, "base.json");
  const nestedPath = join(nested, "cssdoc.json");
  try {
    mkdirSync(nested);
    writeConfigFile(basePath, { rules: { "missing-summary": "warn" } });
    writeConfigFile(configPath, { extends: ["./base.json"] });
    const load = createConfigLoader();
    const original = load(nested);

    expect(load(nested)).toBe(original);

    writeConfigFile(basePath, { rules: { "missing-summary": "error" } });

    expect(load(nested).ruleSeverities["missing-summary"]).toBe("error");

    writeConfigFile(nestedPath, { rules: { "missing-summary": "off" } });

    expect(load(nested).ruleSeverities["missing-summary"]).toBe("off");

    rmSync(nestedPath);

    expect(load(nested).ruleSeverities["missing-summary"]).toBe("error");

    writeConfigFile(configPath, { rules: { "missing-summary": "warn" } });

    expect(load(nested).ruleSeverities["missing-summary"]).toBe("warn");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("diamond inheritance applies shared ancestors once before their descendants", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-diamond-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      rules: { "missing-summary": "warn" },
      overrides: [{ files: "*.css", rules: { "undocumented-surface": "warn" } }],
      prose: { mode: "markdown" },
      globalPrecedence: "base",
      naming: { component: "camelCase" },
      render: { headingPrefix: "Base" },
    });
    write("left.json", {
      extends: ["./base.json"],
      rules: { "missing-summary": "error" },
      overrides: [{ files: "*.css", rules: { "undocumented-surface": "error" } }],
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
    expect(config.ruleSeveritiesForFile(join(dir, "a.css"))["undocumented-surface"]).toBe("error");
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

test("membership policies merge by field and reset to their defaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-membership-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      membership: { conflicts: "prefer-child", reciprocity: "require" },
    });
    write("inherit.json", { extends: ["./base.json"] });
    write("field-reset.json", {
      extends: ["./base.json"],
      membership: { conflicts: null },
    });
    write("full-reset.json", { extends: ["./base.json"], membership: null });
    write("invalid.json", { membership: { conflicts: "prefer-first" } });

    expect(CssDocConfigFile.loadFile(join(dir, "base.json")).membership).toEqual({
      conflicts: "prefer-child",
      reciprocity: "require",
    });
    expect(CssDocConfigFile.loadFile(join(dir, "inherit.json")).membership).toEqual({
      conflicts: "prefer-child",
      reciprocity: "require",
    });
    expect(CssDocConfigFile.loadFile(join(dir, "field-reset.json")).membership).toEqual({
      conflicts: "unresolved",
      reciprocity: "require",
    });
    expect(CssDocConfigFile.loadFile(join(dir, "full-reset.json")).membership).toEqual({
      conflicts: "unresolved",
      reciprocity: "infer",
    });
    expect(CssDocConfigFile.loadFile(join(dir, "invalid.json")).getErrorSummary()).toContain(
      "membership/conflicts",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("render destinations merge by reference and validate portable slugs", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-destinations-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  const button = 'source("src/forms.css")::component:button';
  const other = 'source("src/icons.css")::component:icon';
  try {
    write("base.json", {
      render: { destinations: { [button]: "forms/button", [other]: "icons/icon" } },
    });
    write("child.json", {
      extends: ["./base.json"],
      render: {
        destinations: {
          [button]: "forms/action-button",
          [other]: null,
          'source("src/icons.css")::component:close': "icons/close",
        },
      },
    });
    write("reset.json", { extends: ["./base.json"], render: { destinations: null } });
    write("invalid.json", {
      render: {
        destinations: {
          "not a reference": "Forms/Button.md",
          [button]: "con",
        },
      },
    });

    expect(CssDocConfigFile.loadFile(join(dir, "child.json")).render.destinations).toEqual({
      [button]: "forms/action-button",
      'source("src/icons.css")::component:close': "icons/close",
    });
    expect(CssDocConfigFile.loadFile(join(dir, "reset.json")).render.destinations).toBeUndefined();

    const invalid = CssDocConfigFile.loadFile(join(dir, "invalid.json"));

    expect(invalid.getErrorSummary()).toContain("Invalid record reference in render.destinations");
    expect(invalid.getErrorSummary()).toContain("Invalid render destination");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("inheritance policies merge by key and reset to field-specific defaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-inheritance-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      inheritance: {
        fields: { summary: "local-only", examples: "prepend" },
        remarkKinds: { troubleshooting: "prepend" },
      },
    });
    write("child.json", {
      extends: ["./base.json"],
      inheritance: {
        fields: { summary: null, examples: "append" },
        remarkKinds: { troubleshooting: null, compat: "local-only" },
      },
    });
    write("field-reset.json", {
      extends: ["./base.json"],
      inheritance: { fields: null },
    });
    write("full-reset.json", { extends: ["./base.json"], inheritance: null });
    write("invalid.json", { inheritance: { remarkKinds: { compat: "fill" } } });

    expect(CssDocConfigFile.loadFile(join(dir, "child.json")).inheritance).toEqual({
      fields: { examples: "append" },
      remarkKinds: { compat: "local-only" },
    });
    expect(CssDocConfigFile.loadFile(join(dir, "field-reset.json")).inheritance).toEqual({
      fields: {},
      remarkKinds: { troubleshooting: "prepend" },
    });
    expect(CssDocConfigFile.loadFile(join(dir, "full-reset.json")).inheritance).toEqual({
      fields: {},
      remarkKinds: {},
    });
    expect(CssDocConfigFile.loadFile(join(dir, "invalid.json")).getErrorSummary()).toContain(
      "inheritance/remarkKinds/compat",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("later inherited rule layers override earlier file matches", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-rule-layers-"));
  try {
    writeConfigFile(join(dir, "base.json"), {
      rules: { "missing-summary": "warn", "undocumented-surface": "warn" },
      overrides: [{ files: "*.css", rules: { "missing-summary": "off" } }],
    });
    writeConfigFile(join(dir, "cssdoc.json"), {
      extends: ["./base.json"],
      rules: { "missing-summary": "error" },
      overrides: [
        { files: "specific.css", rules: { "missing-summary": "warn" } },
        { files: "specific.css", rules: { "undocumented-surface": "off" } },
      ],
    });
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleSeveritiesForFile(join(dir, "other.css"))).toEqual({
      "missing-summary": "error",
      "undocumented-surface": "warn",
    });
    expect(config.ruleSeveritiesForFile(join(dir, "specific.css"))).toEqual({
      "missing-summary": "warn",
      "undocumented-surface": "off",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("null clears inherited overrides without clearing global rule settings", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-override-reset-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      rules: { "missing-summary": "warn" },
      overrides: [{ files: "*.css", rules: { "missing-summary": "off" } }],
    });
    write("middle.json", {
      extends: ["./base.json"],
      rules: { "undocumented-surface": "error" },
      overrides: [{ files: "specific.css", rules: { "undocumented-surface": "off" } }],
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
      "undocumented-surface": "off",
    });

    const reset = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(reset.getErrorSummary()).toBe("");
    expect(reset.ruleOverrides).toHaveLength(1);
    expect(reset.ruleSeveritiesForFile(join(dir, "other.css"))).toEqual({
      "missing-summary": "warn",
      "undocumented-surface": "error",
    });
    expect(reset.ruleSeveritiesForFile(join(dir, "specific.css"))).toEqual({
      "missing-summary": "error",
      "undocumented-surface": "error",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rule resets clear inherited explicit severities in layer and file order", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-rule-reset-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      rules: { "missing-summary": "error", "undocumented-surface": "off" },
      overrides: [{ files: "*.css", rules: { "missing-summary": "warn" } }],
    });
    write("child.json", {
      extends: ["./base.json"],
      rules: { "missing-summary": null },
      overrides: [
        { files: "reset.css", rules: { "undocumented-surface": null } },
        { files: "all.css", rules: null },
        { files: "all.css", rules: { "missing-summary": "error" } },
      ],
    });
    const config = CssDocConfigFile.loadFile(join(dir, "child.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleSeverities).toEqual({ "undocumented-surface": "off" });
    expect(config.ruleSeveritiesForFile(join(dir, "ordinary.css"))).toEqual({
      "undocumented-surface": "off",
    });
    expect(config.ruleSeveritiesForFile(join(dir, "reset.css"))).toEqual({});
    expect(config.ruleSeveritiesForFile(join(dir, "all.css"))).toEqual({
      "missing-summary": "error",
    });

    write("reset.json", { extends: ["./base.json"], rules: null });
    write("grandchild.json", {
      extends: ["./reset.json"],
      rules: { "undocumented-surface": "error" },
    });
    const reset = CssDocConfigFile.loadFile(join(dir, "grandchild.json"));

    expect(reset.getErrorSummary()).toBe("");
    expect(reset.ruleSeverities).toEqual({ "undocumented-surface": "error" });
    expect(reset.ruleSeveritiesForFile(join(dir, "ordinary.css"))).toEqual({
      "undocumented-surface": "error",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("file overrides accept config-relative globs prefixed with ./", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-relative-glob-"));
  try {
    const path = join(dir, "cssdoc.json");
    writeConfigFile(path, {
      overrides: [{ files: "./src/*.css", rules: { "empty-prose": "off" } }],
    });
    const config = CssDocConfigFile.loadFile(path);

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleSeveritiesForFile(join(dir, "src", "button.css"))).toEqual({
      "empty-prose": "off",
    });
    expect(config.ruleSeveritiesForFile(join(dir, "other", "button.css"))).toEqual({});
    expect(config.ruleSeveritiesForFile(join(dir, "..", "src", "button.css"))).toEqual({});
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("tag-scoped severities resolve aliases and apply with layer and file precedence", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-tag-rules-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      tagDefinitions: [{ tagName: "modifierAlias", syntaxKind: "modifier", aliasFor: "modifier" }],
      rules: { "missing-prose-divider": "warn" },
      ruleSeveritiesByTag: {
        modifierAlias: { "missing-prose-divider": "error", "malformed-tag-header": "off" },
      },
      overrides: [
        {
          files: "*.css",
          rules: { "missing-prose-divider": "error" },
          ruleSeveritiesByTag: { part: { "malformed-tag-header": "error" } },
        },
      ],
    });
    write("child.json", {
      extends: ["./base.json"],
      rules: { "missing-prose-divider": "off" },
      ruleSeveritiesByTag: {
        modifier: { "missing-prose-divider": "warn" },
      },
      overrides: [
        {
          files: "special.css",
          rules: { "missing-prose-divider": "warn" },
          ruleSeveritiesByTag: { modifier: { "missing-prose-divider": "error" } },
        },
      ],
    });

    const config = CssDocConfigFile.loadFile(join(dir, "child.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleSeveritiesByTagForFile(join(dir, "ordinary.css"))).toEqual({
      modifier: { "malformed-tag-header": "off", "missing-prose-divider": "warn" },
      part: { "malformed-tag-header": "error" },
    });
    expect(config.ruleSeveritiesByTagForFile(join(dir, "special.css"))).toEqual({
      modifier: { "malformed-tag-header": "off", "missing-prose-divider": "error" },
      part: { "malformed-tag-header": "error" },
    });
    expect(config.ruleSeveritiesByTagForFile()).toEqual({
      modifier: { "malformed-tag-header": "off", "missing-prose-divider": "warn" },
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("file overrides can configure only tag-scoped severities", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-tag-only-"));
  try {
    const path = join(dir, "cssdoc.json");
    writeConfigFile(path, {
      rules: { "empty-prose": "warn" },
      overrides: [
        { files: "special.css", ruleSeveritiesByTag: { remarks: { "empty-prose": "off" } } },
      ],
    });
    const config = CssDocConfigFile.loadFile(path);

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleSeveritiesByTagForFile(join(dir, "special.css"))).toEqual({
      remarks: { "empty-prose": "off" },
    });
    expect(config.ruleSeveritiesByTagForFile(join(dir, "ordinary.css"))).toEqual({});
    expect(config.ruleSeveritiesForFile(join(dir, "special.css"))).toEqual({
      "empty-prose": "warn",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("tag-scoped severity maps validate canonical keys and preserve explicit resets", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-tag-rule-resets-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      tagDefinitions: [{ tagName: "modifierAlias", syntaxKind: "modifier", aliasFor: "modifier" }],
      rules: { "missing-prose-divider": "warn" },
      ruleSeveritiesByTag: {
        summary: { "missing-prose-divider": "error" },
        modifier: { "malformed-tag-header": "off" },
      },
    });
    write("entry-reset.json", {
      extends: ["./base.json"],
      ruleSeveritiesByTag: {
        summary: null,
        modifier: { "malformed-tag-header": null },
      },
    });
    write("whole-reset.json", {
      extends: ["./base.json"],
      ruleSeveritiesByTag: null,
    });
    write("unknown.json", {
      ruleSeveritiesByTag: { notRegistered: { "missing-prose-divider": "error" } },
    });
    write("duplicate.json", {
      tagDefinitions: [{ tagName: "modifierAlias", syntaxKind: "modifier", aliasFor: "modifier" }],
      ruleSeveritiesByTag: {
        modifier: { "missing-prose-divider": "warn" },
        modifierAlias: { "missing-prose-divider": "error" },
      },
    });

    expect(
      CssDocConfigFile.loadFile(join(dir, "entry-reset.json")).ruleSeveritiesByTagForFile(),
    ).toEqual({});
    expect(
      CssDocConfigFile.loadFile(join(dir, "whole-reset.json")).ruleSeveritiesByTagForFile(),
    ).toEqual({});
    expect(CssDocConfigFile.loadFile(join(dir, "unknown.json")).getErrorSummary()).toContain(
      'Unknown block tag "notRegistered" in ruleSeveritiesByTag',
    );
    expect(CssDocConfigFile.loadFile(join(dir, "duplicate.json")).getErrorSummary()).toContain(
      'Duplicate tag "modifier" in ruleSeveritiesByTag after alias resolution',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("tag-scoped severities reject rules that cannot report for the selected tag", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-invalid-tag-rules-"));
  try {
    const path = join(dir, "cssdoc.json");
    writeConfigFile(path, {
      tagDefinitions: [{ tagName: "modifierAlias", syntaxKind: "modifier", aliasFor: "modifier" }],
      ruleSeveritiesByTag: {
        modifierAlias: {
          "surface-not-found": "error",
          "relationship-conflict": "warn",
          "reference-not-found": "off",
          "missing-summary": null,
        },
        link: { "empty-prose": "error" },
      },
      overrides: [
        {
          files: "*.css",
          ruleSeveritiesByTag: { part: { "conflicting-token-description": "warn" } },
        },
      ],
    });
    const errors = CssDocConfigFile.loadFile(path).getErrorSummary();

    expect(errors).toContain('Rule "reference-not-found" doesn\'t report for "@modifier".');
    expect(errors).toContain('Rule "missing-summary" doesn\'t support tag-scoped severities.');
    expect(errors).toContain('Unknown block tag "link" in ruleSeveritiesByTag.');
    expect(errors).toContain('Rule "conflicting-token-description" doesn\'t report for "@part".');
    expect(errors).not.toContain('Rule "surface-not-found"');
    expect(errors).not.toContain('Rule "relationship-conflict"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("empty rule option families preserve inherited policy fields", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-rule-options-"));
  try {
    writeConfigFile(join(dir, "base.json"), {
      ruleOptions: { values: { allowInherit: true }, sealed: { mode: "compat" } },
    });
    writeConfigFile(join(dir, "cssdoc.json"), {
      extends: ["./base.json"],
      ruleOptions: { values: {}, sealed: {} },
    });
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleOptions).toEqual({
      values: { allowInherit: true },
      sealed: { mode: "compat" },
    });

    writeConfigFile(join(dir, "cssdoc.json"), {
      extends: ["./base.json"],
      ruleOptions: { values: { allowInherit: false }, sealed: { mode: "strict" } },
    });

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
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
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

test("1.0 rule options replace arrays, reset fields, and validate since patterns", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-1-0-rule-options-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", {
      ruleOptions: {
        tagOrder: ["remarks.usage", "example.docs"],
        propertyNameForm: "bare",
        propertyNamespaces: ["acme"],
        sinceFormat: "semver",
      },
    });
    write("cssdoc.json", {
      extends: ["./base.json"],
      ruleOptions: {
        tagOrder: [],
        propertyNameForm: null,
        propertyNamespaces: null,
        sinceFormat: { pattern: "^v[0-9]+$" },
      },
    });
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleOptions).toEqual({
      tagOrder: [],
      sinceFormat: { pattern: "^v[0-9]+$" },
    });

    write("cssdoc.json", { ruleOptions: { sinceFormat: { pattern: "[" } } });
    const invalid = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(invalid.getErrorSummary()).toContain("Invalid sinceFormat pattern");
    expect(invalid.ruleOptions).toEqual({});

    write("cssdoc.json", { ruleOptions: { tagOrder: ["remarks.Usage"] } });
    const invalidOrder = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(invalidOrder.getErrorSummary()).toContain("must match pattern");
    expect(invalidOrder.ruleOptions).toEqual({});

    write("cssdoc.json", { ruleOptions: { tagOrder: ["remarks.1usage"] } });

    expect(CssDocConfigFile.loadFile(join(dir, "cssdoc.json")).getErrorSummary()).toContain(
      "must match pattern",
    );

    write("cssdoc.json", { ruleOptions: { tagOrder: ["remarks.usage", "example.1"] } });

    expect(CssDocConfigFile.loadFile(join(dir, "cssdoc.json")).getErrorSummary()).toBe("");

    write("cssdoc.json", { ruleOptions: { tagOrder: ["example.docs", "example.docs"] } });
    const duplicateOrder = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(duplicateOrder.getErrorSummary()).toContain('Duplicate tagOrder entry "example.docs"');
    expect(duplicateOrder.ruleOptions).toEqual({});
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("naming null resets inherited conventions by object or field", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-naming-reset-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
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
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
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

test("structureIgnore replaces inherited patterns and supports empty and null resets", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-structure-ignore-reset-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
  try {
    write("base.json", { ruleOptions: { structureIgnore: ["vendor-*", "utility"] } });
    write("reset.json", { extends: ["./base.json"], ruleOptions: { structureIgnore: null } });
    write("empty.json", { extends: ["./base.json"], ruleOptions: { structureIgnore: [] } });
    write("replace.json", {
      extends: ["./base.json"],
      ruleOptions: { structureIgnore: ["other-*"] },
      overrides: [{ files: "src/*.css", ruleOptions: { structureIgnore: [] } }],
    });

    const reset = CssDocConfigFile.loadFile(join(dir, "reset.json"));

    expect(reset.getErrorSummary()).toBe("");
    expect(reset.ruleOptions.structureIgnore).toBeUndefined();

    const empty = CssDocConfigFile.loadFile(join(dir, "empty.json"));

    expect(empty.getErrorSummary()).toBe("");
    expect(empty.ruleOptions.structureIgnore).toEqual([]);

    const replace = CssDocConfigFile.loadFile(join(dir, "replace.json"));

    expect(replace.getErrorSummary()).toBe("");
    expect(replace.ruleOptions.structureIgnore).toEqual(["other-*"]);
    expect(
      replace.lintPolicyForFile(join(dir, "src/card.css")).ruleOptions.structureIgnore,
    ).toEqual([]);
    expect(replace.lintPolicyForFile(join(dir, "other.css")).ruleOptions.structureIgnore).toEqual([
      "other-*",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("render resets clear inherited options and restore surface defaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-render-reset-"));
  const write = (name: string, value: object): void => writeConfigFile(join(dir, name), value);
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
    write("all-selected.json", {
      extends: ["./base.json"],
      render: { exampleFilters: { markdown: "all" } },
    });
    write("all-reset.json", { extends: ["./base.json"], render: null });
    const partial = CssDocConfigFile.loadFile(join(dir, "partial-reset.json"));

    expect(partial.getErrorSummary()).toBe("");
    expect(partial.render).toEqual({
      exampleFilters: { html: { labels: ["docs"] } },
    });

    const allSelected = CssDocConfigFile.loadFile(join(dir, "all-selected.json"));

    expect(allSelected.getErrorSummary()).toBe("");
    expect(allSelected.render).toEqual({
      exampleFilters: { markdown: "all", html: { labels: ["docs"] } },
      includeInternal: true,
      headingPrefix: "Base: ",
      sectionOrder: ["examples"],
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

test("whole render resets clear every inherited setting", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-render-all-reset-"));
  try {
    writeConfigFile(join(dir, "base.json"), {
      render: {
        exampleFilters: { hover: "all" },
        destinations: { "component:button": "button" },
        includeInternal: true,
        sectionOrder: ["examples"],
        headingPrefix: "Base",
        baseHref: "/docs/",
        structureView: "text",
        structureVariantView: "sections",
        groups: ["Components"],
      },
    });
    writeConfigFile(join(dir, "reset.json"), { extends: ["./base.json"], render: null });
    const config = CssDocConfigFile.loadFile(join(dir, "reset.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.render).toEqual({});
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resets inherited prose settings and ignores overrides outside their config directory", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-config-reset-"));
  try {
    writeConfigFile(join(dir, "parent.json"), { prose: { mode: "plain" } });
    writeConfigFile(join(dir, "cssdoc.json"), {
      extends: ["./parent.json"],
      prose: null,
      overrides: [{ files: "*.css", rules: { "missing-summary": "off" } }],
    });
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
