# Function: toJson()

```ts
function toJson(model, options?): string;
```

Defined in: [packages/core/src/lite.ts:163](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/lite.ts#L163)

Serialize a versioned documentation model to pretty JSON, omitting private examples by default.

## Parameters

### model

[`CssDocEntry`](../../interfaces/CssDocEntry.md)[]

The entries from `parseCssDocs`.

### options?

Set `includePrivate` to retain private content.

#### includePrivate?

`boolean`

## Returns

`string`

A versioned model snapshot as JSON.
