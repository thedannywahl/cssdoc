# Function: writeCem()

```ts
function writeCem(options): object;
```

Defined in: [generators/cem/src/index.ts:91](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/generators/cem/src/index.ts#L91)

Write a pretty-printed manifest, creating parent directories as needed.

## Parameters

### options

The source index, optional module path, and output path; the output defaults to
`custom-elements.json`.

#### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

#### outFile?

`string`

#### path?

`string`

## Returns

The output path.

### outFile

```ts
outFile: string;
```

Path where the manifest was written.

## Throws

If a filesystem operation fails.
