# Function: toJson()

```ts
function toJson(model): string;
```

Defined in: [packages/core/src/lite.ts:78](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/lite.ts#L78)

Serialize a documentation model to pretty JSON (the raw, emitter-agnostic artifact — like TypeDoc's
`--json`).

## Parameters

### model

[`CssDocEntry`](../interfaces/CssDocEntry.md)[]

The entries from `parseCssDocs`.

## Returns

`string`

A JSON string.
