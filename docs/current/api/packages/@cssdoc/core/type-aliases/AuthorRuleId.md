# Type Alias: AuthorRuleId

```ts
type AuthorRuleId = { [K in RuleId]: typeof RULE_CATALOG[K]["applicability"] extends "authoring" | "both" ? K : never }[RuleId];
```

Defined in: [packages/rules/dist/types-24542a70.d.mts:340](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/rules/dist/types-24542a70.d.mts#L340)

Rules available to the author-side CSS linter.
