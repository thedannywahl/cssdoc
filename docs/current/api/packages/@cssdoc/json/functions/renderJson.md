# Function: renderJson()

```ts
function renderJson(entries, options?): string;
```

Defined in: [emitters/json/src/index.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L80)

Serialize the model to pretty JSON, omitting internal records and private content by default.

## Parameters

### entries

  \| readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]
  \| [`ResolvedProject`](../../cssdoc/interfaces/ResolvedProject.md)

Records or a resolved project to serialize.

### options?

[`JsonProjectionOptions`](../interfaces/JsonProjectionOptions.md) = `{}`

Whether to include internal records or private content.

## Returns

`string`

A versioned model snapshot followed by a newline.

## Throws

If the project is incomplete or prose cannot be projected consistently.
