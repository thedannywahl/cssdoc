# Function: cell()

```ts
function cell(text): string;
```

Defined in: [emitters/markdown/src/prose.ts:237](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/prose.ts#L237)

A GFM table-cell-safe rendering of prose (escape pipes + Vue-unsafe chars; empty → em dash).

## Parameters

### text

`string` \| `undefined`

## Returns

`string`
