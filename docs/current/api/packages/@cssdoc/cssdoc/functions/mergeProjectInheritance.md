# Function: mergeProjectInheritance()

```ts
function mergeProjectInheritance(lookup, configuration): ReadonlyMap<RecordInfo, {
  entry: CssDocEntry;
  resolution: InheritanceResolution;
}>;
```

Defined in: [packages/index/src/inheritance.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/inheritance.ts#L62)

Merge authoring records after verifying their complete inheritance chains.

The result retains provider identity in inherited prose; it isn't a public projection.

## Parameters

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Project and provider indexes with explicit completeness.

### configuration

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

Inheritance policies for the workspace.

## Returns

`ReadonlyMap`\<[`RecordInfo`](../interfaces/RecordInfo.md), \{
  `entry`: [`CssDocEntry`](../../core/interfaces/CssDocEntry.md);
  `resolution`: [`InheritanceResolution`](../type-aliases/InheritanceResolution.md);
\}\>

Authoring entries and their resolution keyed by the original workspace records.

## Throws

If nested provider provenance cannot be mapped into the consumer's scope.
