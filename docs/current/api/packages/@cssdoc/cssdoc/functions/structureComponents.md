# Function: structureComponents()

```ts
function structureComponents<T>(entry, resolve): T[];
```

Defined in: [packages/index/src/subcomponents.ts:58](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/subcomponents.ts#L58)

Collects unique component links from all structure trees and nested variants.

## Type Parameters

### T

`T` *extends* `object`

## Parameters

### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

### resolve

(`name`) => `T` \| `undefined`

## Returns

`T`[]
