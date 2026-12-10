# Function: formatResults()

```ts
function formatResults(results, format): string;
```

Defined in: [packages/cli/src/index.ts:311](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L311)

Format an existing lint result without rerunning checks or changing source files.

## Parameters

### results

[`FileResult`](../interfaces/FileResult.md)[]

Per-file violations in the desired report order.

### format

[`OutputFormat`](../type-aliases/OutputFormat.md)

pretty for terminal text, json for the per-file array, or github for workflow messages.

## Returns

`string`

A report without an added final newline. Clean pretty/github output is empty; JSON still
serializes the supplied array, including clean files.
