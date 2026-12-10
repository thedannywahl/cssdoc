# Interface: GrammarkdownToken

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/grammarkdown/codemirror/src/index.ts#L29)

A highlighted span, with offsets relative to the tokenized text.

## Properties

### from

```ts
from: number;
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/grammarkdown/codemirror/src/index.ts#L31)

Inclusive start offset in the scanned text.

***

### to

```ts
to: number;
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/grammarkdown/codemirror/src/index.ts#L33)

Exclusive end offset in the scanned text.

***

### type

```ts
type: GrammarkdownTokenType;
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:35](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/grammarkdown/codemirror/src/index.ts#L35)

Highlight category for the span.
