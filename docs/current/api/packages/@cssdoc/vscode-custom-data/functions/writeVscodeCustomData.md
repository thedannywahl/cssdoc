# Function: writeVscodeCustomData()

```ts
function writeVscodeCustomData(options): object;
```

Defined in: [generators/vscode-custom-data/src/index.ts:166](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L166)

Write the CSS and HTML custom-data documents into one output directory.

Creates missing parent directories and replaces css-custom-data.json and html-custom-data.json.
No general cleanup of other files is performed. Register the returned paths in the editor's
css.customData and html.customData settings respectively.

## Parameters

### options

[`CustomDataOptions`](../interfaces/CustomDataOptions.md) & `object`

Source index/project, required output directory, and documentation link options.

## Returns

Paths to the CSS and HTML custom-data files.

### cssPath

```ts
cssPath: string;
```

Path of the CSS custom-data file.

### htmlPath

```ts
htmlPath: string;
```

Path of the HTML custom-data file.

## Throws

If model projection or a filesystem operation fails.
