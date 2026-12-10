# Function: scanCodeBoundaryLine()

```ts
function scanCodeBoundaryLine(line, state): boolean;
```

Defined in: [packages/core/src/code-boundaries.ts:497](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/code-boundaries.ts#L497)

Advance Markdown code-block state for one framing-free line.

## Parameters

### line

`string`

The line, without its line feed.

### state

[`CodeBoundaryState`](../interfaces/CodeBoundaryState.md)

Mutable state for the current documentation block.

## Returns

`boolean`

Whether this line belongs to a fenced or indented code block.
