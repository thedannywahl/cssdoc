# Function: tokenizeGrammarkdown()

```ts
function tokenizeGrammarkdown(text): GrammarkdownToken[];
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:184](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/codemirror/src/index.ts#L184)

Tokenize Grammarkdown into ordered, nonoverlapping highlight spans without creating an editor.

## Parameters

### text

`string`

Complete source text; positions are offsets in its JavaScript UTF-16 string.

## Returns

[`GrammarkdownToken`](../interfaces/GrammarkdownToken.md)[]

Token kind and half-open from/to ranges in source order. This tokenizer provides
presentation hints, not formal grammar validation, and does not mutate its input.
