# Function: checkPropertyAssignments()

```ts
function checkPropertyAssignments(
   assignments,
   index,
   severities?
): Diagnostic[];
```

Defined in: [packages/providers/src/index.ts:132](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/index.ts#L132)

Check custom-property assignments against the syntax of registered properties.

## Parameters

### assignments

readonly [`PropertyAssignment`](../../index/interfaces/PropertyAssignment.md)[]

Assignment sites to check.

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

The index containing property registrations.

### severities?

[`RuleSeverities`](../../cssdoc/type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

Resolved rule severities; defaults to [DEFAULT\_RULE\_SEVERITIES](../../cssdoc/variables/DEFAULT_RULE_SEVERITIES.md).

## Returns

[`Diagnostic`](../../cssdoc/interfaces/Diagnostic.md)[]

Enabled diagnostics with their resolved severity.
