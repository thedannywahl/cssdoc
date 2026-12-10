# Function: blockSourceRange()

```ts
function blockSourceRange(
   block, 
   start, 
   end
): object;
```

Defined in: [packages/core/src/blocks.ts:128](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/blocks.ts#L128)

Map a range of framing-free block text back to the original comment.

## Parameters

### block

[`DocCommentBlock`](../interfaces/DocCommentBlock.md)

The block containing the range.

### start

`number`

Inclusive UTF-16 offset in the block text.

### end

`number`

Exclusive UTF-16 offset in the block text.

## Returns

The corresponding half-open range in the comment.

### end

```ts
end: number;
```

Exclusive UTF-16 offset in the original comment.

### start

```ts
start: number;
```

Inclusive UTF-16 offset in the original comment.

## Throws

If the offsets are not a valid range in the block.
