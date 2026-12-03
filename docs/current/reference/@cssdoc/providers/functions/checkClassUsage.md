# Function: checkClassUsage()

```ts
function checkClassUsage(
   usages,
   index,
   severities?
): Diagnostic[];
```

Defined in: [packages/providers/src/index.ts:152](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/index.ts#L152)

Consumer-side diagnostics for class-attribute usage: unknown/deprecated modifiers, plus unknown
state classes (`statePrefixes`) and unknown BEM element classes, routed by the token's kind.

## Parameters

### usages

readonly [`ClassUsage`](../../index/interfaces/ClassUsage.md)[]

Class or attribute usage sites to check.

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

The index used to resolve components and their members.

### severities?

[`RuleSeverities`](../../cssdoc/type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

Resolved rule severities; defaults to [DEFAULT\_RULE\_SEVERITIES](../../cssdoc/variables/DEFAULT_RULE_SEVERITIES.md).

## Returns

[`Diagnostic`](../../cssdoc/interfaces/Diagnostic.md)[]

Enabled diagnostics with their resolved severity.
