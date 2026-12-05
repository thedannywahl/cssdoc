# Function: structureCustomMediaRefs()

```ts
function structureCustomMediaRefs(entries): StructureCustomMediaRef[];
```

Defined in: [packages/core/src/customMedia.ts:83](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L83)

Extract custom-media profile references from structure trees, including nested nodes and variants.

## Parameters

### entries

readonly [`CssDocEntry`](../interfaces/CssDocEntry.md)[]

Records whose structure trees to inspect.

## Returns

[`StructureCustomMediaRef`](../interfaces/StructureCustomMediaRef.md)[]

References in traversal order, including repeated references to the same profile.
