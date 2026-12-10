# Function: renderPage()

```ts
function renderPage(entry, options?): string;
```

Defined in: [emitters/html/src/index.ts:122](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L122)

Render one record to a standalone HTML page with inline styles.

## Parameters

### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

The record to render, including internal records if passed directly.

### options?

Optional index link and example-label filter.

#### exampleFilter?

[`ExampleFilter`](../../core/interfaces/ExampleFilter.md) \| `null`

#### indexHref?

`string`

## Returns

`string`

A complete HTML document.
