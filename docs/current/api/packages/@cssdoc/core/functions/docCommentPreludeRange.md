# Function: docCommentPreludeRange()

```ts
function docCommentPreludeRange(raw, blocks): 
  | {
  end: number;
  start: number;
}
  | undefined;
```

Defined in: [packages/core/src/blocks.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L78)

Find the first nonempty authored line before the first block tag.

## Parameters

### raw

`string`

The original doc comment.

### blocks

readonly [`DocCommentBlock`](../interfaces/DocCommentBlock.md)[]

Blocks collected from the comment.

## Returns

  \| \{
  `end`: `number`;
  `start`: `number`;
\}
  \| `undefined`

A source-relative range, or `undefined` if no leading prose exists.
