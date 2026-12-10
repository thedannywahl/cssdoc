# Function: tokenizeComment()

```ts
function tokenizeComment(text, configuration?): CssdocToken[];
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:139](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/codemirror/src/index.ts#L139)

Tokenize one CSS comment into doc-tag spans.

## Parameters

### text

`string`

Comment or unframed doc text.

### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

Optional tag vocabulary.

## Returns

[`CssdocToken`](../interfaces/CssdocToken.md)[]

Spans relative to the supplied text.
