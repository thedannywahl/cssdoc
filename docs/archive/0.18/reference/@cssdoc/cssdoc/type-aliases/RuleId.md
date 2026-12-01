# Type Alias: RuleId

```ts
type RuleId = 
  | "missing-summary"
  | "undocumented-modifier"
  | "deprecated-requires-canonical"
  | "alias-requires-canonical"
  | "name-not-in-css"
  | "unknown-modifier"
  | "deprecated-modifier"
  | "disallowed-element"
  | "unknown-state"
  | "unknown-part"
  | "undocumented-part"
  | "undocumented-css-part"
  | "component-name-case"
  | "part-name-case"
  | "duplicate-record-id"
  | "duplicate-record-id-cross-kind"
  | "structure-unknown-selector"
  | "structure-unknown-record"
  | "structure-ambiguous-record"
  | "invalid-default-value"
  | "invalid-property-value"
  | "invalid-fallback-value"
  | "unknown-custom-property"
  | "unknown-annotation-ref"
  | "readonly-redefinition"
  | "sealed-reset-value"
  | "member-of-unknown-component"
  | "private-member-orphaned"
  | "members-unknown-component"
  | "affects-unknown-component"
  | "conflicting-global-modifier"
  | "cssdoc-directive";
```

Defined in: [packages/providers/src/types.ts:36](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L36)

Every rule id an aspect can emit, author-side and consumer-side. A superset of `@cssdoc/lint-core`'s
author-side `RuleName` (which omits the consumer-side `unknown-modifier`/`deprecated-modifier` and
the opt-in `unknown-custom-property`).
