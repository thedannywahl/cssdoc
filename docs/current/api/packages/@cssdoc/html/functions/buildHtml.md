# Function: buildHtml()

```ts
function buildHtml(options): BuildHtmlResult;
```

Defined in: [emitters/html/src/index.ts:630](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L630)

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

If parsing plain CSS or a filesystem operation fails. Embedded-source parsing failures propagate to the caller.
