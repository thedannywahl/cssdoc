import { parse } from "jsonc-parser";
import { expect, test } from "vite-plus/test";

import packageMetadata from "../../package.json" with { type: "json" };
import { migrateConfigText } from "../../src/migrate.ts";

const migrationOptions = { sourceVersion: "0.20.x", path: "cssdoc.json" } as const;

test("migrates a single-parent config without inventing a structure-ignore conflict", () => {
  const result = migrateConfigText(
    JSON.stringify({ extends: ["./base.json"], rules: { "missing-summary": "warn" } }),
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    extends: ["./base.json"],
    rules: { "missing-summary": "warn" },
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("migrates BOM-prefixed JSONC without discarding the BOM", () => {
  const result = migrateConfigText(
    '\uFEFF{ "rules": { "missing-summary": "error" } }',
    migrationOptions,
  );

  expect(result.content.startsWith("\uFEFF")).toBe(true);
  expect(parse(result.content.slice(1))).toMatchObject({
    configVersion: 1,
    rules: { "missing-summary": "error" },
  });
  expect(result.report.files[0]?.status).toBe("migrated");
  expect(migrateConfigText(result.content, migrationOptions).content).toBe(result.content);
});

test("migrates deterministic legacy settings while preserving JSONC comments", () => {
  const source = `{
  // Keep the existing project settings.
  "render": {
    "exampleFilters": { "markdown": null },
    "sectionOrder": ["examples", "parts"]
  },
  "rules": { "missing-summary": "error" }
}`;

  const result = migrateConfigText(source, migrationOptions);

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: {
      exampleFilters: { markdown: "all" },
      sectionOrder: ["examples", "parts"],
    },
    rules: { "missing-summary": "error" },
  });
  expect(result.content).toContain("// Keep the existing project settings.");
  expect(result.report.files[0]).toMatchObject({
    path: "cssdoc.json",
    status: "migrated",
    issues: [],
  });
  expect(result.report.files[0].beforeSha256).not.toBe(result.report.files[0].afterSha256);
});

test("migrates tag-scoped legacy keys in configs and overrides without losing comments", () => {
  const source = `{
  "ruleSeveritiesByTag": {
    // Keep this policy.
    "@category": { "empty-prose": "error" },
    "cssproperty": { "empty-prose": "warn" },
    "tokens": { "empty-prose": "off" }
  },
  "overrides": [{
    "files": "*.css",
    "ruleSeveritiesByTag": { "responsive": { "empty-prose": "off" } }
  }]
}`;
  const result = migrateConfigText(source, migrationOptions);

  expect(result.content).toContain("// Keep this policy.");
  expect(parse(result.content)).toMatchObject({
    ruleSeveritiesByTag: {
      "@group": { "empty-prose": "error" },
      property: { "empty-prose": "warn" },
      token: { "empty-prose": "off" },
    },
    overrides: [{ ruleSeveritiesByTag: { media: { "empty-prose": "off" } } }],
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  expect(migrateConfigText(result.content, migrationOptions).content).toBe(result.content);
});

test.each([
  ['"category"', '"@group"'],
  ['"category"', '"@category"'],
])("reports colliding legacy tag keys %s and %s", (legacy, other) => {
  const source = `{"ruleSeveritiesByTag": {${legacy}: {}, ${other}: {}}}`;
  const result = migrateConfigText(source, migrationOptions);

  expect(result.content).toContain(legacy);
  expect(result.content).toContain(other);
  expect(result.report.files[0].issues).toContainEqual(
    expect.objectContaining({ code: "conflicting-declarations" }),
  );
});

test.each([
  "https://cssdoc.dev/cssdoc.schema.json",
  "https://cssdoc.dev/schemas/0.20.1/cssdoc.schema.json",
  "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
])("pins cssdoc-owned schema %s to the migrating package release", (schema) => {
  const source = `{
  // Schema for editor validation.
  "$schema": "${schema}",
  "rules": {}
}`;
  const result = migrateConfigText(source, migrationOptions);
  const parsed: unknown = parse(result.content);
  if (parsed === null || typeof parsed !== "object" || !("$schema" in parsed)) {
    throw new TypeError("Expected a migrated config with a schema URL");
  }

  expect(Object.keys(parsed)[0]).toBe("configVersion");
  expect(parsed.$schema).toBe(
    `https://cssdoc.dev/schemas/${packageMetadata.version}/cssdoc.schema.json`,
  );
  expect(result.content).toContain("// Schema for editor validation.");
  expect(migrateConfigText(result.content, migrationOptions).content).toBe(result.content);
});

test("leaves a custom config schema URL untouched", () => {
  const schema = "https://example.test/cssdoc.schema.json";
  const result = migrateConfigText(JSON.stringify({ $schema: schema }), migrationOptions);

  expect(parse(result.content)).toMatchObject({ configVersion: 1, $schema: schema });
});

test("reports a demo-only section for review without silently enabling all examples", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["demo", "usage"] } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: { sectionOrder: ["demo", "remarks:usage"] },
  });

  const issues = result.report.files[0]?.issues ?? [];
  const demoIssue = issues.find((issue) => issue.code === "ambiguous-legacy-syntax");

  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(demoIssue?.reason).toContain("without `examples`");
  expect(demoIssue?.range?.start).toBeTypeOf("number");
  expect(demoIssue?.range?.end).toBeTypeOf("number");
  expect(issues).toHaveLength(1);
});

test("reports one demo issue when earlier section names are rewritten", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["usage", "demo"] } }',
    migrationOptions,
  );
  const issues = result.report.files[0]?.issues ?? [];

  expect(issues).toHaveLength(1);
  expect(issues[0]?.reason).toContain("without `examples`");
  expect(result.content.slice(issues[0]?.range?.start, issues[0]?.range?.end)).toBe('"demo"');
});

test("merges demo and example sections once and reports changed relative placement", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["demo", "usage", "examples"] } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: { sectionOrder: ["remarks:usage", "examples"] },
  });
  expect(
    result.report.files[0]?.issues.some((issue) =>
      issue.reason.includes("relative section placement"),
    ),
  ).toBe(true);
});

test("migrates legacy remark section keys without changing their order", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["usage", "compat", "accessibility", "see", "parts"] } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: {
      sectionOrder: ["remarks:usage", "remarks:compat", "remarks:a11y", "remarks:see", "parts"],
    },
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("reports invalid target settings and malformed input without dropping content", () => {
  const source = '{ "unknownSetting": true }';
  const invalid = migrateConfigText(source, migrationOptions);

  expect(parse(invalid.content)).toMatchObject({ configVersion: 1, unknownSetting: true });
  expect(invalid.report.files[0].issues).toContainEqual(
    expect.objectContaining({ code: "unsupported-config-setting" }),
  );

  const malformedSource = '{ "rules":';
  const malformed = migrateConfigText(malformedSource, migrationOptions);

  expect(malformed.content).toBe(malformedSource);
  expect(malformed.report.files[0]).toMatchObject({
    status: "needs-review",
    beforeSha256: malformed.report.files[0].afterSha256,
    issues: [expect.objectContaining({ code: "unsupported-config-setting" })],
  });
});

test("preserves unsupported legacy example filters and removed rules for review", () => {
  const source = `{
  "exampleFilters": {
    "markdown": ["Basic"],
    "html": ["*"],
    "json": ["Basic"]
  },
  "rules": {
    "incomplete-example": "warn"
  }
}`;
  const result = migrateConfigText(source, {
    ...migrationOptions,
    path: "servers/vscode/examples/cssdoc.jsonc",
  });
  const issues = result.report.files[0]?.issues ?? [];
  const filterIssue = issues.find((issue) => issue.reason.includes("exampleFilters"));
  const ruleIssue = issues.find((issue) => issue.reason.includes("rules.incomplete-example"));

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    exampleFilters: {
      markdown: ["Basic"],
      html: ["*"],
      json: ["Basic"],
    },
    rules: { "incomplete-example": "warn" },
  });
  expect(result.report.files[0]).toMatchObject({ status: "needs-review" });
  expect(issues).toHaveLength(2);
  expect(filterIssue?.code).toBe("unsupported-config-setting");
  expect(result.content.slice(filterIssue?.range?.start, filterIssue?.range?.end)).toBe(
    '"exampleFilters"',
  );
  expect(ruleIssue?.code).toBe("unsupported-config-setting");
  expect(result.content.slice(ruleIssue?.range?.start, ruleIssue?.range?.end)).toBe(
    '"incomplete-example"',
  );
});

test("treats a versioned config as an unchanged no-op", () => {
  const source = '{ "configVersion": 1, "rules": { "missing-summary": "warn" } }';
  const result = migrateConfigText(source, migrationOptions);

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "unchanged",
    beforeSha256: result.report.files[0].afterSha256,
    issues: [],
  });

  const invalid = '{ "configVersion": 1, "unknownSetting": true }';
  const invalidResult = migrateConfigText(invalid, migrationOptions);

  expect(invalidResult.content).toBe(invalid);
  expect(invalidResult.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "unsupported-config-setting" })],
  });
});
