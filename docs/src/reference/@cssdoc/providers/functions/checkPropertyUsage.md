# Function: checkPropertyUsage()

```ts
function checkPropertyUsage(
   usages,
   index,
   options?,
   severities?
): Diagnostic[];
```

Defined in: [packages/providers/src/index.ts:179](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/index.ts#L179)

Check `var(--…)` references and their fallback values. Unknown-property checks are opt-in through
[UsageOptions](../../cssdoc/interfaces/UsageOptions.md); fallback validation also uses the property's registered syntax when available.

## Parameters

### usages

readonly [`PropertyUsage`](../../index/interfaces/PropertyUsage.md)[]

Custom-property reference sites to check.

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

The index containing property registrations.

### options?

[`UsageOptions`](../../cssdoc/interfaces/UsageOptions.md) = `{}`

Consumer usage options, including the prefix for unknown-property checks.

### severities?

[`RuleSeverities`](../../cssdoc/type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

Resolved rule severities; defaults to [DEFAULT\_RULE\_SEVERITIES](../../cssdoc/variables/DEFAULT_RULE_SEVERITIES.md).

## Returns

[`Diagnostic`](../../cssdoc/interfaces/Diagnostic.md)[]

Enabled diagnostics with their resolved severity.
