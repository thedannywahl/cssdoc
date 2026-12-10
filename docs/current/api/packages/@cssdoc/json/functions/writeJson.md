# Function: writeJson()

```ts
function writeJson(options): WriteJsonResult;
```

Defined in: [emitters/json/src/index.ts:144](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/json/src/index.ts#L144)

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

If input/project validation, public projection, destination preflight, or CSS parsing fails,
or a filesystem operation fails. Embedded-source parsing failures propagate to the caller.
