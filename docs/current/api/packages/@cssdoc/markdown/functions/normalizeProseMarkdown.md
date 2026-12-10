# Function: normalizeProseMarkdown()

```ts
function normalizeProseMarkdown(text): string;
```

Defined in: [emitters/markdown/src/prose.ts:273](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/prose.ts#L273)

Normalize block-level prose for CommonMark: insert a blank line before any list marker (`- `, `* `,
`+ `, or `\d+. `) when the preceding non-empty line is not already a list item. Without this,
CommonMark treats the list items as paragraph continuation text.

## Parameters

### text

`string`

## Returns

`string`
