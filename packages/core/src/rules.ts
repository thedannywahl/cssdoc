/** Default severity for a configurable diagnostic. */
export type RuleSeverity = "off" | "warn" | "error";

/** Existing diagnostic rules, their defaults, and the hosts that can report them. */
export const RULE_CATALOG = {
  "missing-summary": { severity: "off", applicability: "authoring" },
  "unknown-release-stage": { severity: "warn", applicability: "authoring" },
  "undocumented-modifier": { severity: "warn", applicability: "authoring" },
  "undocumented-part": { severity: "warn", applicability: "authoring" },
  "undocumented-css-part": { severity: "warn", applicability: "authoring" },
  "component-name-case": { severity: "warn", applicability: "authoring" },
  "part-name-case": { severity: "warn", applicability: "authoring" },
  "deprecated-requires-canonical": { severity: "warn", applicability: "authoring" },
  "alias-requires-canonical": { severity: "warn", applicability: "authoring" },
  "name-not-in-css": { severity: "warn", applicability: "authoring" },
  "duplicate-record-id": { severity: "error", applicability: "authoring" },
  "duplicate-record-id-cross-kind": { severity: "warn", applicability: "authoring" },
  "structure-unknown-selector": { severity: "warn", applicability: "authoring" },
  "structure-unknown-record": { severity: "warn", applicability: "authoring" },
  "structure-ambiguous-record": { severity: "warn", applicability: "authoring" },
  "unknown-annotation-ref": { severity: "warn", applicability: "authoring" },
  "readonly-redefinition": { severity: "warn", applicability: "authoring" },
  "sealed-reset-value": { severity: "warn", applicability: "authoring" },
  "member-of-unknown-component": { severity: "warn", applicability: "authoring" },
  "private-member-orphaned": { severity: "warn", applicability: "authoring" },
  "members-unknown-component": { severity: "warn", applicability: "authoring" },
  "affects-unknown-component": { severity: "warn", applicability: "authoring" },
  "conflicting-global-modifier": { severity: "warn", applicability: "authoring" },
  "invalid-default-value": { severity: "warn", applicability: "authoring" },
  "invalid-property-value": { severity: "warn", applicability: "both" },
  "invalid-fallback-value": { severity: "warn", applicability: "both" },
  "cssdoc-directive": { severity: "warn", applicability: "authoring" },
  "unknown-modifier": { severity: "warn", applicability: "usage" },
  "deprecated-modifier": { severity: "warn", applicability: "usage" },
  "disallowed-element": { severity: "warn", applicability: "usage" },
  "unknown-state": { severity: "warn", applicability: "usage" },
  "unknown-part": { severity: "warn", applicability: "usage" },
  "unknown-custom-property": { severity: "off", applicability: "usage" },
} as const;

/** Every diagnostic rule ID. */
export type RuleId = keyof typeof RULE_CATALOG;

/** Rules available to the author-side CSS linter. */
export type AuthorRuleId = {
  [K in RuleId]: (typeof RULE_CATALOG)[K]["applicability"] extends "authoring" | "both" ? K : never;
}[RuleId];

/** Author-side rule IDs in their existing stable order. */
export const AUTHOR_RULE_NAMES: readonly AuthorRuleId[] = /* @__PURE__ */ Object.keys(
  RULE_CATALOG,
).filter(
  (name): name is AuthorRuleId => isRuleId(name) && RULE_CATALOG[name].applicability !== "usage",
);

/** Narrows a string to an own rule-catalog key. */
function isRuleId(name: string): name is RuleId {
  return Object.hasOwn(RULE_CATALOG, name);
}

/* oxlint-disable typescript/no-unsafe-type-assertion -- Entries preserve every catalog key exactly once. */
/** Resolved default severity for every registered rule. */
export const RULE_DEFAULT_SEVERITIES: Record<RuleId, RuleSeverity> =
  /* @__PURE__ */ Object.fromEntries(
    Object.entries(RULE_CATALOG).map(([name, rule]) => [name, rule.severity]),
  ) as Record<RuleId, RuleSeverity>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
