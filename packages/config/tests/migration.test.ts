import { parse } from "jsonc-parser";
import { expect, test } from "vite-plus/test";

import { migrateConfigText } from "../src/index.ts";

const migrationOptions = { sourceVersion: "0.20.x", path: "cssdoc.json" } as const;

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

test("reports a demo-only section for review without silently enabling all examples", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["demo", "usage"] } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: { sectionOrder: ["demo", "usage"] },
  });
  const issues = result.report.files[0]?.issues ?? [];
  const demoIssue = issues.find((issue) => issue.code === "ambiguous-legacy-syntax");
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(demoIssue?.reason).toContain("without `examples`");
  expect(demoIssue?.range?.start).toBeTypeOf("number");
  expect(demoIssue?.range?.end).toBeTypeOf("number");
  expect(issues.some((issue) => issue.code === "unsupported-config-setting")).toBe(true);
});

test("merges demo and example sections once and reports changed relative placement", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["demo", "usage", "examples"] } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: { sectionOrder: ["usage", "examples"] },
  });
  expect(
    result.report.files[0]?.issues.some((issue) =>
      issue.reason.includes("relative section placement"),
    ),
  ).toBe(true);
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

test("treats a versioned config as an unchanged no-op", () => {
  const source = '{ "configVersion": 1, "rules": { "missing-summary": "warn" } }';
  const result = migrateConfigText(source, migrationOptions);
  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "unchanged",
    beforeSha256: result.report.files[0].afterSha256,
    issues: [],
  });
});
