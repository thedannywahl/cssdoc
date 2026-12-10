# Function: toCem()

```ts
function toCem(index, options?): CustomElementsManifest;
```

Defined in: [generators/cem/src/index.ts:58](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/generators/cem/src/index.ts#L58)

Build a Custom Elements Manifest with one declaration per indexed record. Only shadow parts and
custom states map to CEM parts and states; class-based parts and native pseudo-classes do not.

## Parameters

### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

Index containing records and their documented CSS members.

### options?

Optional module path; defaults to the index filename, then `styles.css`.

#### path?

`string`

## Returns

[`CustomElementsManifest`](../interfaces/CustomElementsManifest.md)

A manifest with one JavaScript module containing the record declarations.
