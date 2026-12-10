# Function: structureCustomMediaRefs()

```ts
function structureCustomMediaRefs(entries): StructureCustomMediaRef[];
```

Defined in: [packages/core/src/custom-media.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L91)

Extract custom-media profile references from structure trees, including nested nodes and variants.

## Parameters

### entries

readonly [`CssDocEntry`](../interfaces/CssDocEntry.md)[]

Records whose structure trees to inspect.

## Returns

[`StructureCustomMediaRef`](../interfaces/StructureCustomMediaRef.md)[]

References in traversal order, including repeated references to the same profile.
