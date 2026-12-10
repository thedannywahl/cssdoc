# Function: tokenizeComment()

```ts
function tokenizeComment(text): CssdocToken[];
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:171](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/codemirror/src/index.ts#L171)

Tokenize one CSS comment's text into cssdoc doc-tag spans (offsets are relative to `text`).

## Parameters

### text

`string`

## Returns

[`CssdocToken`](../interfaces/CssdocToken.md)[]
