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
  "record-summary-conflict": { severity: "warn", applicability: "authoring" },
  "malformed-tag-header": { severity: "error", applicability: "authoring" },
  "missing-prose-divider": { severity: "error", applicability: "authoring" },
  "duplicate-singleton-tag": { severity: "error", applicability: "authoring" },
  "duplicate-singleton-metadata": { severity: "error", applicability: "authoring" },
  "invalid-surface-subject": { severity: "error", applicability: "authoring" },
  "inheritance-cycle": { severity: "error", applicability: "authoring" },
  "conflicting-annotation-definition": { severity: "error", applicability: "authoring" },
  "unknown-block-tag": { severity: "warn", applicability: "authoring" },
  "disabled-block-tag": { severity: "warn", applicability: "authoring" },
  "unknown-remark-kind": { severity: "warn", applicability: "authoring" },
  "disabled-remark-kind": { severity: "warn", applicability: "authoring" },
  "invalid-inline-tag": { severity: "warn", applicability: "authoring" },
  "unknown-inline-tag": { severity: "warn", applicability: "authoring" },
  "empty-prose": { severity: "warn", applicability: "authoring" },
  "surface-not-found": { severity: "warn", applicability: "authoring" },
  "ambiguous-surface": { severity: "warn", applicability: "authoring" },
  "undocumented-surface": { severity: "warn", applicability: "authoring" },
  "conflicting-token-description": { severity: "warn", applicability: "authoring" },
  "property-descriptor-conflict": { severity: "warn", applicability: "authoring" },
  "reference-not-found": { severity: "warn", applicability: "authoring" },
  "ambiguous-reference": { severity: "warn", applicability: "authoring" },
  "relationship-conflict": { severity: "warn", applicability: "authoring" },
  "restriction-mismatch": { severity: "warn", applicability: "authoring" },
  "modifier-guidance-mismatch": { severity: "warn", applicability: "authoring" },
  "public-ref-to-private-annotation": { severity: "warn", applicability: "authoring" },
  "unsafe-prose-link": { severity: "warn", applicability: "authoring" },
  "since-format": { severity: "warn", applicability: "authoring" },
  "tag-order": { severity: "off", applicability: "authoring" },
  "missing-membership-reciprocity": { severity: "off", applicability: "authoring" },
  "record-deprecation-requires-replacement": { severity: "off", applicability: "authoring" },
  "markdown-unclosed-fence": { severity: "off", applicability: "authoring" },
  "markdown-in-plain-prose": { severity: "off", applicability: "authoring" },
  "restricted-member-outside-structure": { severity: "warn", applicability: "authoring" },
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
