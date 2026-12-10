# Function: cssCustomData()

```ts
function cssCustomData(index, options?): CssCustomData;
```

Defined in: [generators/vscode-custom-data/src/index.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L80)

Convert declared custom properties into VS Code CSS custom-data version 1.1.

Public projection is applied before conversion. Property descriptions retain supported inline
links using the selected destinations/baseHref. Consumed tokens without declarations are omitted.
This is an interoperability view, not a serialization of every cssdoc field.

## Parameters

### index

  \| [`CssDocIndex`](../../cssdoc/classes/CssDocIndex.md)
  \| [`ResolvedProject`](../../cssdoc/interfaces/ResolvedProject.md)

An index or resolved project; a project preserves original inherited lookup scopes.

### options?

[`CustomDataOptions`](../interfaces/CustomDataOptions.md) = `{}`

Workspace documentation URL prefix and destination mappings.

## Returns

[`CssCustomData`](../interfaces/CssCustomData.md)

A new custom-data object with the selected property entries, without filesystem writes.
