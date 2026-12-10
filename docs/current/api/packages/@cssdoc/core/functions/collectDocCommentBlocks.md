# Function: collectDocCommentBlocks()

```ts
function collectDocCommentBlocks(raw, configuration?): DocCommentBlock[];
```

Defined in: [packages/core/src/blocks.ts:383](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L383)

Collect tag blocks while retaining their offsets in the comment input.

## Parameters

### raw

`string`

A block comment or its inner text.

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md) = `...`

The active tag configuration (defaults to the standard vocabulary).

## Returns

[`DocCommentBlock`](../interfaces/DocCommentBlock.md)[]

The tag blocks in source order.
