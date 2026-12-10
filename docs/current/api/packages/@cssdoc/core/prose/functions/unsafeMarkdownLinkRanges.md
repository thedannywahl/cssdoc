# Function: unsafeMarkdownLinkRanges()

```ts
function unsafeMarkdownLinkRanges(text): MarkdownLinkRange[];
```

Defined in: [packages/core/src/markdown-links.ts:199](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/markdown-links.ts#L199)

Find unsafe CommonMark link destinations without changing protected code.

## Parameters

### text

`string`

Markdown source.

## Returns

[`MarkdownLinkRange`](../interfaces/MarkdownLinkRange.md)[]

Unsafe link, image, and reference-definition ranges in source order.
