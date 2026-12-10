# Function: toCem()

```ts
function toCem(index, options?): CustomElementsManifest;
```

Defined in: [generators/cem/src/index.ts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/cem/src/index.ts#L79)

Build a Custom Elements Manifest with one declaration per indexed record. Only shadow parts and
custom states map to CEM parts and states; class-based parts and native pseudo-classes do not.

## Parameters

### index

  \| [`CssDocIndex`](../../cssdoc/classes/CssDocIndex.md)
  \| [`ResolvedProject`](../../cssdoc/interfaces/ResolvedProject.md)

Index or project containing records and their documented CSS members.

### options?

[`CemOptions`](../interfaces/CemOptions.md) = `{}`

Module path and workspace documentation destinations.

## Returns

[`CustomElementsManifest`](../interfaces/CustomElementsManifest.md)

A manifest with one JavaScript module containing the record declarations.
