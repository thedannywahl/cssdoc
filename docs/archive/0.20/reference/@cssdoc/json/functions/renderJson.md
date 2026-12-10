# Function: renderJson()

```ts
function renderJson(entries, options?): string;
```

Defined in: [emitters/json/src/index.ts:47](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L47)

Serialize the model to pretty JSON, preserving input order and omitting internal records by default.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Records to serialize.

### options?

Whether to include internal records.

#### includeInternal?

`boolean`

## Returns

`string`

A JSON array followed by a newline.
