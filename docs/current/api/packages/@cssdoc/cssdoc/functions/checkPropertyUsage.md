# Function: checkPropertyUsage()

```ts
function checkPropertyUsage(
   usages, 
   index, 
   options?, 
   severities?
): Diagnostic[];
```

Defined in: [packages/providers/src/lint.ts:506](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/lint.ts#L506)

Check `var(--…)` references and their fallback values. Unknown-property checks are opt-in through
[UsageOptions](../interfaces/UsageOptions.md); fallback validation also uses the property's registered syntax when available.

## Parameters

### usages

readonly [`PropertyUsage`](../interfaces/PropertyUsage.md)[]

Custom-property reference sites to check.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

The index containing property registrations.

### options?

[`UsageOptions`](../interfaces/UsageOptions.md) = `{}`

Consumer usage options, including the namespaces for unknown-property checks.

### severities?

[`RuleSeverities`](../type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

Resolved rule severities; defaults to [DEFAULT\_RULE\_SEVERITIES](../variables/DEFAULT_RULE_SEVERITIES.md).

## Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

Enabled diagnostics with their resolved severity.
