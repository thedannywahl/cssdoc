# Function: docCommentFenceRanges()

```ts
function docCommentFenceRanges(blocks): object[];
```

Defined in: [packages/core/src/blocks.ts:100](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L100)

Find fenced code lines in collected doc blocks, independently of prose mode.

## Parameters

### blocks

readonly [`DocCommentBlock`](../interfaces/DocCommentBlock.md)[]

Blocks produced by [collectDocCommentBlocks](collectDocCommentBlocks.md).

## Returns

`object`[]

Half-open UTF-16 ranges relative to the original comment.
