import { parse, type ParseError } from "jsonc-parser";
import { expect, test } from "vite-plus/test";

import { migrateConfigText } from "../../src/migrate.ts";

const migrationOptions = { sourceVersion: "0.20.x", path: "cssdoc.json" } as const;

test("migrates the legacy restriction rule in global and file-scoped settings", () => {
  const result = migrateConfigText(
    `{
  "rules": { "private-member-orphaned": "warn" },
  "overrides": [
    { "files": "*.css", "rules": { "private-member-orphaned": "off" } }
  ]
}`,
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    rules: { "restricted-member-outside-structure": "warn" },
    overrides: [{ rules: { "restricted-member-outside-structure": "off" } }],
  });
  expect(result.content).not.toContain('"private-member-orphaned"');
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("reports conflicting legacy and current restriction severities without choosing one", () => {
  const result = migrateConfigText(
    '{ "rules": { "private-member-orphaned": "warn", "restricted-member-outside-structure": "error" } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    rules: {
      "private-member-orphaned": "warn",
      "restricted-member-outside-structure": "error",
    },
  });

  const file = result.report.files[0];

  expect(file?.status).toBe("needs-review");

  const conflict = file?.issues.find((issue) => issue.code === "conflicting-declarations");

  expect(conflict?.reason).toContain("different severities");

  const unsupportedSetting = file?.issues.find(
    (issue) => issue.code === "unsupported-config-setting",
  );

  expect(unsupportedSetting?.reason).toContain("rules.private-member-orphaned");
});

test("deduplicates equivalent legacy and current restriction rules", () => {
  const result = migrateConfigText(
    '{ "rules": { "private-member-orphaned": "warn", "restricted-member-outside-structure": "warn" } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    rules: { "restricted-member-outside-structure": "warn" },
  });
  expect(result.content).not.toContain("private-member-orphaned");
  expect(result.report.files[0]?.issues).toEqual([]);
});

test("migrates legacy surface and reference rules to tag-scoped settings", () => {
  const result = migrateConfigText(
    `{
  "rules": {
    "name-not-in-css": "warn",
    "undocumented-modifier": "error",
    "member-of-unknown-component": "warn",
    "structure-unknown-record": "off",
    "structure-ambiguous-record": "error"
  },
  "overrides": [
    {
      "files": "*.css",
      "rules": {
        "undocumented-part": "off",
        "undocumented-css-part": "warn",
        "members-unknown-component": "error",
        "affects-unknown-component": "off"
      }
    }
  ]
}`,
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    ruleSeveritiesByTag: {
      modifier: {
        "surface-not-found": "warn",
        "undocumented-surface": "error",
      },
      part: {
        "surface-not-found": "warn",
      },
      memberOf: { "reference-not-found": "warn" },
      structure: {
        "reference-not-found": "off",
        "ambiguous-reference": "error",
      },
    },
    overrides: [
      {
        ruleSeveritiesByTag: {
          part: { "undocumented-surface": "off" },
          csspart: { "undocumented-surface": "warn" },
          member: { "reference-not-found": "error" },
          affects: { "reference-not-found": "off" },
        },
      },
    ],
  });
  expect(result.content).not.toMatch(
    /"(?:name-not-in-css|undocumented-modifier|undocumented-part|undocumented-css-part|member-of-unknown-component|members-unknown-component|affects-unknown-component|structure-unknown-record|structure-ambiguous-record)"/u,
  );
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("keeps commented JSONC valid when migrating its only trailing-comma rule", () => {
  const source = `{
  "$schema": "https://cssdoc.dev/cssdoc.schema.json",
  // Components target third-party or immutable HTML via selectors, not convention-based classes.
  "modifierConvention": "bare",
  "rules": {
    // @selector / @part declare selectors explicitly; CSS-drift detection is off.
    "name-not-in-css": "off",
  },
}`;
  const first = migrateConfigText(source, migrationOptions);
  const errors: ParseError[] = [];

  expect(parse(first.content, errors, { allowTrailingComma: true })).toMatchObject({
    configVersion: 1,
    modifierConvention: "bare",
    ruleSeveritiesByTag: {
      modifier: { "surface-not-found": "off" },
      part: { "surface-not-found": "off" },
    },
  });
  expect(errors).toEqual([]);
  expect(first.content).toContain(
    "  // @selector / @part declare selectors explicitly; CSS-drift detection is off.",
  );
  expect(parse(first.content)).not.toHaveProperty("rules");
  expect(first.report.files[0]).toMatchObject({ status: "migrated", issues: [] });

  const second = migrateConfigText(first.content, migrationOptions);

  expect(second.content).toBe(first.content);
  expect(second.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test("preserves repeated comments while deleting legacy rules without copying string contents", () => {
  const source = `{
  "rules": {
    // shared explanation
    "undocumented-modifier": "off",
    // shared explanation
    "undocumented-part": "off",
    "missing-summary": "warn"
  },
  "$schema": "https://example.test/not-a-comment.jsonc"
}`;
  const result = migrateConfigText(source, migrationOptions);

  expect(result.content.match(/\/\/ shared explanation/gu)).toHaveLength(2);
  expect(
    result.content.split("\n").filter((line) => line.startsWith("    // shared explanation")),
  ).toHaveLength(2);
  expect(parse(result.content)).toMatchObject({
    rules: { "missing-summary": "warn" },
    ruleSeveritiesByTag: {
      modifier: { "undocumented-surface": "off" },
      part: { "undocumented-surface": "off" },
    },
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });

  const second = migrateConfigText(result.content, migrationOptions);

  expect(second.content).toBe(result.content);
  expect(second.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test("preserves inline block comments and CRLF when removing an emptied rules map", () => {
  const source = [
    "{",
    '  "rules": { /* scope explanation */ "undocumented-part": "off" },',
    '  "$schema": "https://example.test/a//b"',
    "}",
  ].join("\r\n");
  const result = migrateConfigText(source, migrationOptions);
  const errors: ParseError[] = [];

  expect(parse(result.content, errors, { allowTrailingComma: true })).toMatchObject({
    $schema: "https://example.test/a//b",
    ruleSeveritiesByTag: { part: { "undocumented-surface": "off" } },
  });
  expect(errors).toEqual([]);
  expect(result.content).toContain("  /* scope explanation */");
  expect(result.content.replaceAll("\r\n", "")).not.toContain("\n");
  expect(parse(result.content)).not.toHaveProperty("rules");
});

test("reports conflicting scoped legacy rule settings without choosing a severity", () => {
  const result = migrateConfigText(
    `{
  "rules": { "undocumented-part": "warn" },
  "ruleSeveritiesByTag": {
    "part": { "undocumented-surface": "error" }
  }
}`,
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    rules: { "undocumented-part": "warn" },
    ruleSeveritiesByTag: { part: { "undocumented-surface": "error" } },
  });
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues).toContainEqual(
    expect.objectContaining({ code: "conflicting-declarations" }),
  );
});

test("deduplicates equivalent scoped settings and fills missing scopes", () => {
  const result = migrateConfigText(
    `{
  "rules": { "name-not-in-css": "warn" },
  "ruleSeveritiesByTag": { "part": { "surface-not-found": "warn" } }
}`,
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    ruleSeveritiesByTag: {
      part: { "surface-not-found": "warn" },
      modifier: { "surface-not-found": "warn" },
    },
  });
  expect(result.content).not.toContain("name-not-in-css");
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("keeps removed alias rule settings and flags them for review", () => {
  const source = `{
  "rules": { "alias-requires-canonical": "error" },
  "overrides": [
    { "files": "*.css", "rules": { "alias-requires-canonical": "warn" } }
  ]
}`;
  const result = migrateConfigText(source, migrationOptions);

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    rules: { "alias-requires-canonical": "error" },
    overrides: [{ rules: { "alias-requires-canonical": "warn" } }],
  });

  expect(result.report.files[0]?.status).toBe("needs-review");

  const removed = result.report.files[0]?.issues.filter((issue) =>
    issue.reason.startsWith('"alias-requires-canonical" was removed'),
  );

  expect(removed).toHaveLength(2);
  expect(result.report.files[0]?.issues).toHaveLength(2);

  for (const issue of removed ?? []) {
    expect(issue.code).toBe("ambiguous-rule-mapping");
    expect(issue.range).toBeDefined();
    expect(issue.reason).toContain("invalid-inline-tag");
  }
});

test("reports a removed rule once at its final location after earlier edits", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["usage"] }, "rules": { "alias-requires-canonical": "warn" } }',
    migrationOptions,
  );
  const issues = result.report.files[0]?.issues ?? [];

  expect(issues).toHaveLength(1);
  expect(result.content.slice(issues[0]?.range?.start, issues[0]?.range?.end)).toBe(
    '"alias-requires-canonical"',
  );
});
