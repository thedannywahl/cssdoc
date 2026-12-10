# Function: resolveInheritanceGraph()

```ts
function resolveInheritanceGraph(lookup, roots?): ReadonlyMap<RecordInfo, InheritanceResolution>;
```

Defined in: [packages/index/src/inheritance.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/inheritance.ts#L26)

Resolve all workspace inheritance chains against the supplied workspace and provider scopes.

A provider record is a published snapshot and already carries its merged documentation. A
failed transitive edge leaves every dependent record unresolved, rather than partially merging.

## Parameters

### lookup

[`ReferenceLookup`](../interfaces/ReferenceLookup.md)

Project and provider indexes with explicit completeness.

### roots?

readonly [`RecordInfo`](../interfaces/RecordInfo.md)[] = `...`

Records to resolve; defaults to all workspace records.

## Returns

`ReadonlyMap`\<[`RecordInfo`](../interfaces/RecordInfo.md), [`InheritanceResolution`](../type-aliases/InheritanceResolution.md)\>

Resolutions keyed by original indexed record, including traversed workspace ancestors.
