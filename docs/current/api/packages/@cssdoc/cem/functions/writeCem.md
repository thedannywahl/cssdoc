# Function: writeCem()

```ts
function writeCem(options): object;
```

Defined in: [generators/cem/src/index.ts:127](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/cem/src/index.ts#L127)

Write a pretty-printed manifest, creating parent directories as needed.

## Parameters

### options

[`CemOptions`](../interfaces/CemOptions.md) & `object`

The source index, optional module path, and output path; the output defaults to
`custom-elements.json`.

## Returns

The output path.

### outFile

```ts
outFile: string;
```

Path where the manifest was written.

## Throws

If a filesystem operation fails.
