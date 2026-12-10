# Function: literalMarkdownText()

```ts
function literalMarkdownText(text): string;
```

Defined in: [packages/core/src/prose/text.ts:7](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/text.ts#L7)

Encode ASCII punctuation so Markdown renders it as literal text.

## Parameters

### text

`string`

Plain text.

## Returns

`string`

Markdown-safe text with line endings unchanged.
