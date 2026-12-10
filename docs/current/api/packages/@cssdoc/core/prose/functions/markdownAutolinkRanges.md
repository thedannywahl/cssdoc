# Function: markdownAutolinkRanges()

```ts
function markdownAutolinkRanges(text): MarkdownLinkRange[];
```

Defined in: [packages/core/src/markdown-links.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/markdown-links.ts#L45)

Finds safe CommonMark autolinks that can stay literal in escaped prose.

## Parameters

### text

`string`

## Returns

[`MarkdownLinkRange`](../interfaces/MarkdownLinkRange.md)[]
