/** Default severity for a configurable diagnostic. */
export type RuleSeverity = "off" | "warn" | "error";

/** Existing diagnostic rules, their defaults, and the hosts that can report them. */
export const RULE_CATALOG = {
  "missing-summary": { severity: "off", applicability: "authoring" },
  "unknown-release-stage": { severity: "warn", applicability: "authoring" },
  "component-name-case": { severity: "warn", applicability: "authoring" },
  "part-name-case": { severity: "warn", applicability: "authoring" },
  "deprecated-requires-canonical": { severity: "warn", applicability: "authoring" },
  "alias-requires-canonical": { severity: "warn", applicability: "authoring" },
  "duplicate-record-id": { severity: "error", applicability: "authoring" },
  "duplicate-record-id-cross-kind": { severity: "warn", applicability: "authoring" },
  "structure-unknown-selector": {
    severity: "warn",
    applicability: "authoring",
    tags: ["structure"],
  },
  "unknown-annotation-ref": { severity: "warn", applicability: "authoring" },
  "readonly-redefinition": { severity: "warn", applicability: "authoring" },
  "sealed-reset-value": { severity: "warn", applicability: "authoring" },
  "conflicting-global-modifier": { severity: "warn", applicability: "authoring" },
  "invalid-default-value": { severity: "warn", applicability: "authoring" },
  "invalid-property-value": { severity: "warn", applicability: "both" },
  "invalid-fallback-value": { severity: "warn", applicability: "both" },
  "cssdoc-directive": { severity: "warn", applicability: "authoring" },
  "record-summary-conflict": { severity: "warn", applicability: "authoring" },
  "malformed-tag-header": { severity: "error", applicability: "authoring", tags: "*" },
  "missing-prose-divider": { severity: "error", applicability: "authoring", tags: "*" },
  "duplicate-singleton-tag": { severity: "error", applicability: "authoring", tags: "*" },
  "duplicate-singleton-metadata": { severity: "error", applicability: "authoring", tags: "*" },
  "invalid-surface-subject": {
    severity: "error",
    applicability: "authoring",
    tags: [
      "modifier",
      "part",
      "csspart",
      "pseudo",
      "cssstate",
      "cssproperty",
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
  "inheritance-cycle": { severity: "error", applicability: "authoring", tags: ["extends"] },
  "conflicting-annotation-definition": {
    severity: "error",
    applicability: "authoring",
    tags: ["annotation"],
  },
  "unknown-block-tag": { severity: "warn", applicability: "authoring" },
  "disabled-block-tag": { severity: "warn", applicability: "authoring", tags: "*" },
  "unknown-remark-kind": { severity: "warn", applicability: "authoring", tags: ["remarks"] },
  "disabled-remark-kind": { severity: "warn", applicability: "authoring", tags: ["remarks"] },
  "invalid-inline-tag": { severity: "warn", applicability: "authoring", tags: "*" },
  "unknown-inline-tag": { severity: "warn", applicability: "authoring", tags: "*" },
  "empty-prose": { severity: "warn", applicability: "authoring", tags: "*" },
  "unattached-prose": { severity: "warn", applicability: "authoring" },
  "surface-not-found": {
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
    severity: "warn",
    applicability: "authoring",
    tags: [
      "modifier",
      "part",
      "csspart",
      "pseudo",
      "cssstate",
      "cssproperty",
      "function",
      "keyframes",
      "layer",
    ],
  },
  "conflicting-token-description": {
    severity: "warn",
    applicability: "authoring",
    tags: ["token"],
  },
  "property-descriptor-conflict": {
    severity: "warn",
    applicability: "authoring",
    tags: ["cssproperty"],
  },
  "reference-not-found": {
    severity: "warn",
    applicability: "authoring",
    tags: ["memberOf", "member", "affects", "structure", "extends"],
  },
  "ambiguous-reference": {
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
    severity: "warn",
    applicability: "authoring",
    tags: ["member", "modifier"],
  },
  "restriction-mismatch": { severity: "warn", applicability: "authoring", tags: ["member"] },
  "modifier-guidance-mismatch": { severity: "warn", applicability: "authoring", tags: ["remarks"] },
  "public-ref-to-private-annotation": {
    severity: "warn",
    applicability: "authoring",
    tags: ["ref"],
  },
  "unsafe-prose-link": { severity: "warn", applicability: "authoring", tags: "*" },
  "since-format": { severity: "warn", applicability: "authoring", tags: ["since"] },
  "tag-order": { severity: "off", applicability: "authoring", tags: "*" },
  "missing-membership-reciprocity": {
    severity: "off",
    applicability: "authoring",
    tags: ["member", "memberOf"],
  },
  "record-deprecation-requires-replacement": {
    severity: "off",
    applicability: "authoring",
    tags: ["deprecated"],
  },
  "markdown-unclosed-fence": { severity: "off", applicability: "authoring", tags: "*" },
  "markdown-in-plain-prose": { severity: "off", applicability: "authoring", tags: "*" },
  "restricted-member-outside-structure": {
    severity: "warn",
    applicability: "authoring",
    tags: ["member", "memberOf"],
  },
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

/** Legacy authoring rules renamed without changing their scope. */
export const LEGACY_RULE_ALIASES: Readonly<Record<string, AuthorRuleId>> = {
  "private-member-orphaned": "restricted-member-outside-structure",
};

/** Legacy authoring rules replaced by a rule scoped to specific authored tags. */
export const LEGACY_SCOPED_RULE_ALIASES: Readonly<
  Record<string, { rule: AuthorRuleId; tags: readonly string[] }>
> = {
  "name-not-in-css": { rule: "surface-not-found", tags: ["modifier", "part"] },
  "undocumented-modifier": { rule: "undocumented-surface", tags: ["modifier"] },
  "undocumented-part": { rule: "undocumented-surface", tags: ["part"] },
  "undocumented-css-part": { rule: "undocumented-surface", tags: ["csspart"] },
  "member-of-unknown-component": { rule: "reference-not-found", tags: ["memberOf"] },
  "members-unknown-component": { rule: "reference-not-found", tags: ["member"] },
  "affects-unknown-component": { rule: "reference-not-found", tags: ["affects"] },
  "structure-unknown-record": { rule: "reference-not-found", tags: ["structure"] },
  "structure-ambiguous-record": { rule: "ambiguous-reference", tags: ["structure"] },
};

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
