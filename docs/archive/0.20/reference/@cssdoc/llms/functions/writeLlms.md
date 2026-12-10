# Function: writeLlms()

```ts
function writeLlms(options): object;
```

Defined in: [emitters/llms/src/index.ts:183](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L183)

Resolve the input model and write its digest to a file, creating parent directories as needed.

## Parameters

### options

[`WriteLlmsOptions`](../interfaces/WriteLlmsOptions.md)

Input, header, visibility, and output options.

## Returns

The output path, defaulting to `llms.txt`.

### outFile

```ts
outFile: string;
```

Path where the digest was written.

## Throws

If parsing plain CSS or a filesystem operation fails. Embedded-source parsing returns no
records on failure.
