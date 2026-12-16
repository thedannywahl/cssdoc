/** Default severity for a configurable diagnostic. */
export type RuleSeverity = "off" | "warn" | "error";

/** Existing diagnostic rules, their defaults, and the hosts that can report them. */
export const RULE_CATALOG = {
  "missing-summary": { category: "doc-comments", severity: "off", applicability: "authoring" },
  "unknown-release-stage": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
  },
  "component-name-case": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "authoring",
  },
  "undocumented-template-selector": {
    category: "selectors-and-class-usage",
    severity: "off",
    applicability: "authoring",
  },
  "part-name-case": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "authoring",
  },
  "unknown-element": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "authoring",
    tags: ["element"],
  },
  "obsolete-element": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "authoring",
    tags: ["element"],
  },
  "invalid-property-syntax": {
    category: "properties-and-values",
    severity: "error",
    applicability: "authoring",
    tags: ["property"],
  },
  "deprecated-requires-canonical": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
  },
  "duplicate-record-id": {
    category: "structure-and-record-relationships",
    severity: "error",
    applicability: "authoring",
  },
  "duplicate-record-id-cross-kind": {
    category: "structure-and-record-relationships",
    severity: "warn",
    applicability: "authoring",
  },
  "structure-unknown-selector": {
    category: "structure-and-record-relationships",
    severity: "warn",
    applicability: "authoring",
    tags: ["structure"],
  },
  "unknown-annotation-ref": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
  },
  "readonly-redefinition": {
    category: "properties-and-values",
    severity: "warn",
    applicability: "authoring",
  },
  "sealed-reset-value": {
    category: "properties-and-values",
    severity: "warn",
    applicability: "authoring",
  },
  "conflicting-global-modifier": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "authoring",
  },
  "invalid-default-value": {
    category: "properties-and-values",
    severity: "warn",
    applicability: "authoring",
  },
  "invalid-property-value": {
    category: "properties-and-values",
    severity: "warn",
    applicability: "both",
  },
  "invalid-fallback-value": {
    category: "properties-and-values",
    severity: "warn",
    applicability: "both",
  },
  "cssdoc-directive": { category: "directives", severity: "warn", applicability: "authoring" },
  "malformed-tag-header": {
    category: "doc-comments",
    severity: "error",
    applicability: "authoring",
    tags: "*",
  },
  "missing-prose-divider": {
    category: "doc-comments",
    severity: "error",
    applicability: "authoring",
    tags: "*",
  },
  "duplicate-singleton-tag": {
    category: "doc-comments",
    severity: "error",
    applicability: "authoring",
    tags: "*",
  },
  "duplicate-singleton-metadata": {
    category: "doc-comments",
    severity: "error",
    applicability: "authoring",
    tags: "*",
  },
  "invalid-surface-subject": {
    category: "selectors-and-class-usage",
    severity: "error",
    applicability: "authoring",
    tags: [
      "modifier",
      "part",
      "csspart",
      "pseudo",
      "cssstate",
      "property",
      "element",
      "token",
      "function",
      "keyframes",
      "layer",
      "media",
      "container",
      "supports",
      "scope",
      "remarks",
      "affects",
    ],
  },
  "inheritance-cycle": {
    category: "structure-and-record-relationships",
    severity: "error",
    applicability: "authoring",
    tags: ["extends"],
  },
  "conflicting-annotation-definition": {
    category: "structure-and-record-relationships",
    severity: "error",
    applicability: "authoring",
    tags: ["annotation"],
  },
  "unknown-block-tag": { category: "doc-comments", severity: "warn", applicability: "authoring" },
  "disabled-block-tag": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: "*",
  },
  "unknown-remark-kind": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: ["remarks"],
  },
  "disabled-remark-kind": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: ["remarks"],
  },
  "invalid-inline-tag": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: "*",
  },
  "invalid-custom-block-value": {
    category: "doc-comments",
    severity: "error",
    applicability: "authoring",
    tags: "*",
  },
  "unknown-inline-tag": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: "*",
  },
  "empty-prose": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: "*",
  },
  "unattached-prose": { category: "doc-comments", severity: "warn", applicability: "authoring" },
  "surface-not-found": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "authoring",
    tags: [
      "modifier",
      "part",
      "csspart",
      "pseudo",
      "cssstate",
      "function",
      "keyframes",
      "layer",
      "media",
      "container",
      "supports",
      "scope",
      "remarks",
      "token",
      "affects",
    ],
  },
  "ambiguous-surface": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "authoring",
    tags: [
      "modifier",
      "part",
      "wrapper",
      "csspart",
      "pseudo",
      "cssstate",
      "function",
      "keyframes",
      "layer",
      "media",
      "container",
      "supports",
      "scope",
      "remarks",
      "affects",
    ],
  },
  "undocumented-surface": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: [
      "modifier",
      "part",
      "csspart",
      "pseudo",
      "cssstate",
      "property",
      "function",
      "keyframes",
      "layer",
    ],
  },
  "conflicting-token-description": {
    category: "properties-and-values",
    severity: "warn",
    applicability: "authoring",
    tags: ["token"],
  },
  "property-descriptor-conflict": {
    category: "properties-and-values",
    severity: "warn",
    applicability: "authoring",
    tags: ["property"],
  },
  "reference-not-found": {
    category: "structure-and-record-relationships",
    severity: "warn",
    applicability: "authoring",
    tags: ["memberOf", "member", "affects", "structure", "extends"],
  },
  "ambiguous-reference": {
    category: "structure-and-record-relationships",
    severity: "warn",
    applicability: "authoring",
    tags: [
      "memberOf",
      "member",
      "affects",
      "structure",
      "extends",
      "media",
      "container",
      "supports",
      "scope",
      "csspart",
      "pseudo",
      "cssstate",
      "function",
      "keyframes",
      "layer",
    ],
  },
  "relationship-conflict": {
    category: "structure-and-record-relationships",
    severity: "warn",
    applicability: "authoring",
    tags: ["member", "modifier"],
  },
  "restriction-mismatch": {
    category: "structure-and-record-relationships",
    severity: "warn",
    applicability: "authoring",
    tags: ["member"],
  },
  "modifier-guidance-mismatch": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "authoring",
    tags: ["remarks"],
  },
  "public-ref-to-private-annotation": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: ["ref"],
  },
  "unsafe-prose-link": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: "*",
  },
  "since-format": {
    category: "doc-comments",
    severity: "warn",
    applicability: "authoring",
    tags: ["since"],
  },
  "tag-order": { category: "doc-comments", severity: "off", applicability: "authoring", tags: "*" },
  "missing-membership-reciprocity": {
    category: "structure-and-record-relationships",
    severity: "off",
    applicability: "authoring",
    tags: ["member", "memberOf"],
  },
  "record-deprecation-requires-replacement": {
    category: "doc-comments",
    severity: "off",
    applicability: "authoring",
    tags: ["deprecated"],
  },
  "markdown-unclosed-fence": {
    category: "doc-comments",
    severity: "off",
    applicability: "authoring",
    tags: "*",
  },
  "markdown-in-plain-prose": {
    category: "doc-comments",
    severity: "off",
    applicability: "authoring",
    tags: "*",
  },
  "restricted-member-outside-structure": {
    category: "structure-and-record-relationships",
    severity: "warn",
    applicability: "authoring",
    tags: ["member", "memberOf"],
  },
  "unknown-modifier": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "usage",
  },
  "deprecated-modifier": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "usage",
  },
  "disallowed-element": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "usage",
  },
  "unknown-state": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "usage",
  },
  "unknown-part": {
    category: "selectors-and-class-usage",
    severity: "warn",
    applicability: "usage",
  },
  "unknown-custom-property": {
    category: "properties-and-values",
    severity: "off",
    applicability: "authoring",
  },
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
export function isRuleId(name: string): name is RuleId {
  return Object.hasOwn(RULE_CATALOG, name);
}

/* oxlint-disable typescript/no-unsafe-type-assertion -- Entries preserve every catalog key exactly once. */
/** Resolved default severity for every registered rule. */
export const RULE_DEFAULT_SEVERITIES: Record<RuleId, RuleSeverity> =
  /* @__PURE__ */ Object.fromEntries(
    Object.entries(RULE_CATALOG).map(([name, rule]) => [name, rule.severity]),
  ) as Record<RuleId, RuleSeverity>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
