# Function: htmlCustomData()

```ts
function htmlCustomData(index, options?): HtmlCustomData;
```

Defined in: [generators/vscode-custom-data/src/index.ts:116](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L116)

Convert documented component/modifier classes into HTML class-value completion data.

Values are deduplicated by class spelling, preserving the first description. Deprecated modifiers
receive a marker. Public projection removes private authoring content before descriptions are
linked; provider links use their configured page prefix.

## Parameters

### index

  \| [`CssDocIndex`](../../cssdoc/classes/CssDocIndex.md)
  \| [`ResolvedProject`](../../cssdoc/interfaces/ResolvedProject.md)

An index or resolved project with documented classes.

### options?

[`CustomDataOptions`](../interfaces/CustomDataOptions.md) = `{}`

Workspace documentation URL prefix and destination mappings.

## Returns

[`HtmlCustomData`](../interfaces/HtmlCustomData.md)

VS Code HTML custom-data version 1.1 with one global class attribute definition.
