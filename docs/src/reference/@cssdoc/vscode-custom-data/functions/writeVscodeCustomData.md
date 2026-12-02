# Function: writeVscodeCustomData()

```ts
function writeVscodeCustomData(options): object;
```

Defined in: [generators/vscode-custom-data/src/index.ts:93](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/generators/vscode-custom-data/src/index.ts#L93)

Write `css-custom-data.json` and `html-custom-data.json` into `outDir`.

## Parameters

### options

#### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### outDir

`string`

## Returns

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
