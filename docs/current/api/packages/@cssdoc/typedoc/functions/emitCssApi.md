# Function: emitCssApi()

```ts
function emitCssApi(options): BuildCssApiResult & object;
```

Defined in: [plugins/typedoc/src/emit.ts:81](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L81)

Render CSS pages into `<outputDirectory>/<outSubdir>` and, when a `typedoc-sidebar.json` is present at
the output root, merge a CSS section into it.

## Parameters

### options

[`EmitCssApiOptions`](../interfaces/EmitCssApiOptions.md)

[EmitCssApiOptions](../interfaces/EmitCssApiOptions.md).

## Returns

[`BuildCssApiResult`](../../markdown/interfaces/BuildCssApiResult.md) & `object`

The [BuildCssApiResult](../../markdown/interfaces/BuildCssApiResult.md) and whether the sidebar was merged.
