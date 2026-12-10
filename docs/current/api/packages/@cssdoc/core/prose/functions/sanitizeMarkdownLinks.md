# Function: sanitizeMarkdownLinks()

```ts
function sanitizeMarkdownLinks(text): string;
```

Defined in: [packages/core/src/markdown-links.ts:213](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/markdown-links.ts#L213)

Remove unsafe CommonMark link and image destinations without changing protected code.

## Parameters

### text

`string`

Markdown source.

## Returns

`string`

Markdown with unsafe destinations removed.
