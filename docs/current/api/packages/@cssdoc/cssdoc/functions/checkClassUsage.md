# Function: checkClassUsage()

```ts
function checkClassUsage(
   usages, 
   index, 
   severities?
): Diagnostic[];
```

Defined in: [packages/providers/src/lint.ts:479](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/lint.ts#L479)

Consumer-side diagnostics for class-attribute usage: unknown/deprecated modifiers, plus unknown
state classes (`statePrefixes`) and unknown BEM element classes, routed by the token's kind.

## Parameters

### usages

readonly [`ClassUsage`](../interfaces/ClassUsage.md)[]

Class or attribute usage sites to check.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

The index used to resolve components and their members.

### severities?

[`RuleSeverities`](../type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

Resolved rule severities; defaults to [DEFAULT\_RULE\_SEVERITIES](../variables/DEFAULT_RULE_SEVERITIES.md).

## Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

Enabled diagnostics with their resolved severity.
