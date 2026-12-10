# Function: toDtcg()

```ts
function toDtcg(index): DtcgDocument;
```

Defined in: [generators/dtcg/src/index.ts:107](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/dtcg/src/index.ts#L107)

Build a DTCG token document from declared custom properties, grouped by record name. Leading `--`
is removed from token names. Missing initial values become empty strings; recognized syntax descriptors
supply a `$type`, while unrecognized descriptors leave it out.

## Parameters

### index

  \| [`CssDocIndex`](../../cssdoc/classes/CssDocIndex.md)
  \| [`ResolvedProject`](../../cssdoc/interfaces/ResolvedProject.md)

Index or project containing records and their declared custom properties.

## Returns

[`DtcgDocument`](../type-aliases/DtcgDocument.md)

A token document; records without declared properties are omitted.

## Throws

If record names collide or contain a DTCG group path separator.
