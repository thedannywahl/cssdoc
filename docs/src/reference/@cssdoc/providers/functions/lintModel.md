# Function: lintModel()

```ts
function lintModel(
   index,
   severities?,
   naming?,
   structureIgnore?,
   siblingIndex?,
   ruleOptions?
): Diagnostic[];
```

Defined in: [packages/providers/src/index.ts:102](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/index.ts#L102)

Check the indexed model for author-side hygiene issues, including missing summaries, undocumented
members, drift, and invalid defaults. Rules set to `off` are omitted; the remaining diagnostics
carry the configured severity.

## Parameters

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

The records to check.

### severities?

[`RuleSeverities`](../../cssdoc/type-aliases/RuleSeverities.md) = `DEFAULT_RULE_SEVERITIES`

Resolved rule severities; defaults to [DEFAULT\_RULE\_SEVERITIES](../../cssdoc/variables/DEFAULT_RULE_SEVERITIES.md).

### naming?

[`ResolvedNaming`](../../cssdoc/interfaces/ResolvedNaming.md)

Optional resolved naming conventions for records and parts.

### structureIgnore?

readonly `string`[]

Class names or glob patterns exempt from structure selector checks.

### siblingIndex?

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

Project-wide records used for sibling references; defaults to `index`.

### ruleOptions?

[`RuleOptions`](../../cssdoc/interfaces/RuleOptions.md)

Additional rule-specific options.

## Returns

[`Diagnostic`](../../cssdoc/interfaces/Diagnostic.md)[]

Diagnostics for the indexed records.
