# Function: writeDtcg()

```ts
function writeDtcg(options): object;
```

Defined in: [generators/dtcg/src/index.ts:75](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/generators/dtcg/src/index.ts#L75)

Write a pretty-printed token document, creating parent directories as needed.

## Parameters

### options

The source index and optional output path, which defaults to `tokens.json`.

#### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### outFile?

`string`

## Returns

The output path.

### outFile

```ts
outFile: string;
```

Path where the token document was written.

## Throws

If a filesystem operation fails.
