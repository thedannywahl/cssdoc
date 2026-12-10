# Interface: CssdocToken

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:71](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/codemirror/src/index.ts#L71)

A highlighted span within a comment. `from`/`to` are offsets into the scanned comment text.

## Properties

### from

```ts
from: number;
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:73](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/codemirror/src/index.ts#L73)

Inclusive start offset in the scanned comment.

***

### to

```ts
to: number;
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:75](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/codemirror/src/index.ts#L75)

Exclusive end offset in the scanned comment.

***

### type

```ts
type: CssdocTokenType;
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:77](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/codemirror/src/index.ts#L77)

Highlight category for the span.
