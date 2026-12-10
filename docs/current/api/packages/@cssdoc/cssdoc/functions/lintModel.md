# Function: lintModel()

```ts
function lintModel(
   index, 
   severities?, 
   naming?, 
   structureIgnore?, 
   siblingIndex?, 
   ruleOptions?, 
   tagSeverities?, 
   referenceLookup?
): Diagnostic[];
```

Defined in: [packages/providers/src/lint.ts:407](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/lint.ts#L407)

Check the indexed model for author-side hygiene issues, including missing summaries, undocumented
members, drift, and invalid defaults. Rules set to `off` are omitted; the remaining diagnostics
carry the configured severity.

## Parameters

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

The records to check.

### severities?

[`RuleSeverities`](../type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

Resolved rule severities; defaults to [DEFAULT\_RULE\_SEVERITIES](../variables/DEFAULT_RULE_SEVERITIES.md).

### naming?

[`ResolvedNaming`](../interfaces/ResolvedNaming.md)

Optional resolved naming conventions for records and parts.

### structureIgnore?

readonly `string`[]

Class names or glob patterns exempt from structure selector checks.

### siblingIndex?

[`CssDocIndex`](../classes/CssDocIndex.md)

Project-wide records used for sibling references; defaults to `index`.

### ruleOptions?

[`RuleOptions`](../interfaces/RuleOptions.md)

Additional rule-specific options.

### tagSeverities?

`Readonly`\<`Record`\<`string`, `Readonly`\<`Record`\<`string`, [`RuleSeverity`](../../core/type-aliases/RuleSeverity.md) \| `undefined`\>\>\>\>

Optional tag-scoped rule overrides, keyed by canonical tag name.

### referenceLookup?

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Explicit workspace and provider scopes for inheritance references.

## Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

Diagnostics for the indexed records.
