# Function: writeDtcg()

```ts
function writeDtcg(options): object;
```

Defined in: [generators/dtcg/src/index.ts:130](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/dtcg/src/index.ts#L130)

Write a pretty-printed token document, creating parent directories as needed.

## Parameters

### options

The source index and optional output path, which defaults to `tokens.json`.

#### index

  \| [`CssDocIndex`](../../cssdoc/classes/CssDocIndex.md)
  \| [`ResolvedProject`](../../cssdoc/interfaces/ResolvedProject.md)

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
