# Function: buildHtml()

```ts
function buildHtml(options): BuildHtmlResult;
```

Defined in: [emitters/html/src/index.ts:363](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L363)

Resolve the input model and write one HTML page per visible record plus `index.html`. Records are
sorted by name; internal records are omitted unless explicitly included.

## Parameters

### options

[`BuildHtmlOptions`](../interfaces/BuildHtmlOptions.md)

Input, output directory, and rendering options.

## Returns

[`BuildHtmlResult`](../interfaces/BuildHtmlResult.md)

The selected entries and written paths.

## Throws

If parsing plain CSS or a filesystem operation fails. Embedded-source parsing returns no
records on failure.
