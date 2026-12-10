# Interface: CssdocToken

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:56](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/codemirror/src/index.ts#L56)

A highlighted span within a comment. `from`/`to` are offsets into the scanned comment text.

## Properties

### from

```ts
from: number;
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:58](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/codemirror/src/index.ts#L58)

Inclusive start offset in the scanned comment.

***

### to

```ts
to: number;
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:60](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/codemirror/src/index.ts#L60)

Exclusive end offset in the scanned comment.

***

### type

```ts
type: CssdocTokenType;
```

Defined in: [syntaxes/cssdoc/codemirror/src/index.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/codemirror/src/index.ts#L62)

Highlight category for the span.
