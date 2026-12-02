import { expect, test } from "vite-plus/test";

import {
  AUTHOR_RULE_NAMES,
  LEGACY_RULE_ALIASES,
  LEGACY_SCOPED_RULE_ALIASES,
  RULE_CATALOG,
  RULE_DEFAULT_SEVERITIES,
  type RuleId,
  type RuleSeverity,
} from "../src/lite.ts";

test("registers the planned 1.0 authoring rules with their catalog defaults", () => {
  const expected: Partial<Record<RuleId, RuleSeverity>> = {
    "record-summary-conflict": "warn",
    "malformed-tag-header": "error",
    "missing-prose-divider": "error",
    "unknown-block-tag": "warn",
    "disabled-remark-kind": "warn",
    "tag-order": "off",
    "record-deprecation-requires-replacement": "off",
    "restricted-member-outside-structure": "warn",
  };
  const plannedRules = [
    "record-summary-conflict",
    "malformed-tag-header",
    "missing-prose-divider",
    "unknown-block-tag",
    "disabled-remark-kind",
    "tag-order",
    "record-deprecation-requires-replacement",
    "restricted-member-outside-structure",
  ] as const;

  for (const rule of plannedRules) {
    const severity = expected[rule];
    expect(RULE_CATALOG[rule]).toMatchObject({ severity, applicability: "authoring" });
    expect(RULE_DEFAULT_SEVERITIES[rule]).toBe(severity);
    expect(AUTHOR_RULE_NAMES).toContain(rule);
  }
});

test("keeps every catalog default in the resolved severity map", () => {
  const catalogEntries = Object.entries(RULE_CATALOG)
    .map(([rule, definition]) => [rule, definition.severity] as const)
    .toSorted(([first], [second]) => first.localeCompare(second));
  const severityEntries = Object.entries(RULE_DEFAULT_SEVERITIES).toSorted(([first], [second]) =>
    first.localeCompare(second),
  );
  expect(severityEntries).toEqual(catalogEntries);
});

test("legacy rule aliases target registered authoring rules without overlapping", () => {
  for (const [legacy, rule] of Object.entries(LEGACY_RULE_ALIASES)) {
    expect(LEGACY_SCOPED_RULE_ALIASES).not.toHaveProperty(legacy);
    expect(AUTHOR_RULE_NAMES).toContain(rule);
  }
  for (const { rule, tags } of Object.values(LEGACY_SCOPED_RULE_ALIASES)) {
    expect(AUTHOR_RULE_NAMES).toContain(rule);
    expect(tags.length).toBeGreaterThan(0);
    expect(new Set(tags).size).toBe(tags.length);
  }
});
