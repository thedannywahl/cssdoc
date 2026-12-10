# Interface: GrammarkdownToken

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/codemirror/src/index.ts#L28)

A highlighted span, with offsets relative to the tokenized text.

## Properties

### from

```ts
from: number;
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/codemirror/src/index.ts#L30)

Inclusive start offset in the scanned text.

***

### to

```ts
to: number;
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/codemirror/src/index.ts#L32)

Exclusive end offset in the scanned text.

***

### type

```ts
type: GrammarkdownTokenType;
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/codemirror/src/index.ts#L34)

Highlight category for the span.
