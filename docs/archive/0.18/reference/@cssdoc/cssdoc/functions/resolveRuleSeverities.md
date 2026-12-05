# Function: resolveRuleSeverities()

```ts
function resolveRuleSeverities(overrides?): RuleSeverities;
```

Defined in: [packages/providers/src/types.ts:155](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L155)

Merge per-rule overrides over [DEFAULT\_RULE\_SEVERITIES](../variables/DEFAULT_RULE_SEVERITIES.md). A `boolean` override is accepted for
back-compat: `false` → `off`, `true` → the rule's default.

## Parameters

### overrides?

`Partial`\<`Record`\<[`RuleId`](../type-aliases/RuleId.md), `boolean` \| [`RuleSeverity`](../type-aliases/RuleSeverity.md)\>\>

## Returns

[`RuleSeverities`](../type-aliases/RuleSeverities.md)
