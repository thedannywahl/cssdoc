# Function: writeJson()

```ts
function writeJson(options): WriteJsonResult;
```

Defined in: [emitters/json/src/index.ts:104](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L104)

Write `model.json` and optionally per-record files, an index, and the schema. Records are sorted by
name and internal records are omitted unless explicitly included.

## Parameters

### options

[`WriteJsonOptions`](../interfaces/WriteJsonOptions.md)

Input, output directory, and optional output files.

## Returns

[`WriteJsonResult`](../interfaces/WriteJsonResult.md)

The selected records and paths written.

## Throws

If parsing plain CSS or a filesystem operation fails. Embedded-source parsing returns no
records on failure.
