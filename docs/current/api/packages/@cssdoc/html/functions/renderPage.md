# Function: renderPage()

```ts
function renderPage(
   sourceEntry, 
   options?, 
   context?
): string;
```

Defined in: [emitters/html/src/index.ts:138](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L138)

Render one record to a standalone HTML page with inline styles.

## Parameters

### sourceEntry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

The record to render, including internal records if passed directly.

### options?

Optional index link and example-label filter. Unsafe index URLs are shown as
unlinked text.

#### exampleFilter?

[`ExampleFilter`](../../core/interfaces/ExampleFilter.md) \| `null`

#### includePrivate?

`boolean`

#### indexHref?

`string`

#### lookupFor?

(`context`) => [`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

#### members?

readonly `Subcomponent`[]

#### resolveComponent?

(`name`) => `Subcomponent` \| `undefined`

#### sectionOrder?

readonly [`SectionKey`](../../cssdoc/type-aliases/SectionKey.md)[]

### context?

[`ReferenceRenderContext`](../../cssdoc/interfaces/ReferenceRenderContext.md)

Output destinations and consumer-side provider prefixes.

## Returns

`string`

A complete HTML document.
