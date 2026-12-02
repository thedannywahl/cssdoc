# Function: cell()

```ts
function cell(text): string;
```

Defined in: [emitters/markdown/src/render.ts:266](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L266)

A GFM table-cell-safe rendering of prose (escape pipes + Vue-unsafe chars; empty → em dash).

## Parameters

### text

`string` \| `undefined`

## Returns

`string`
