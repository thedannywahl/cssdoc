# Function: toDtcg()

```ts
function toDtcg(index): DtcgDocument;
```

Defined in: [generators/dtcg/src/index.ts:50](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/generators/dtcg/src/index.ts#L50)

Build a DTCG token document from declared custom properties, grouped by record name. Leading `--`
is removed from token names. Missing defaults become empty strings; recognized syntax descriptors
supply a `$type`, while unrecognized descriptors leave it out.

## Parameters

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

Index containing records and their declared custom properties.

## Returns

[`DtcgDocument`](../type-aliases/DtcgDocument.md)

A token document; records without declared properties are omitted.
