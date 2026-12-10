# Function: renderIndex()

```ts
function renderIndex(
   entries, 
   options?, 
   context?
): string;
```

Defined in: [emitters/markdown/src/render.ts:628](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L628)

Render the index/overview page: records grouped by `@group` (or their kind), each a table with its
summary. See [groupEntries](groupEntries.md) for the grouping and order.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

### options?

[`RenderIndexOptions`](../interfaces/RenderIndexOptions.md) = `{}`

### context?

[`ReferenceRenderContext`](../../cssdoc/interfaces/ReferenceRenderContext.md)

## Returns

`string`
