# Function: renderIndex()

```ts
function renderIndex(entries, options?): string;
```

Defined in: [emitters/markdown/src/render.ts:1038](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L1038)

Render the index/overview page: records grouped by `@group` (or their kind), each a table with its
summary. See [groupEntries](groupEntries.md) for the grouping and order.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

### options?

[`RenderIndexOptions`](../interfaces/RenderIndexOptions.md) = `{}`

## Returns

`string`
