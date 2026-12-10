# Function: checkPropertyAssignments()

```ts
function checkPropertyAssignments(
   assignments, 
   index, 
   severities?
): Diagnostic[];
```

Defined in: [packages/providers/src/lint.ts:459](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/lint.ts#L459)

Check custom-property assignments against the syntax of registered properties.

## Parameters

### assignments

readonly [`PropertyAssignment`](../interfaces/PropertyAssignment.md)[]

Assignment sites to check.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

The index containing property registrations.

### severities?

[`RuleSeverities`](../type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

Resolved rule severities; defaults to [DEFAULT\_RULE\_SEVERITIES](../variables/DEFAULT_RULE_SEVERITIES.md).

## Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

Enabled diagnostics with their resolved severity.
