# Function: renderEntry()

```ts
function renderEntry(
   sourceEntry, 
   options?, 
   context?
): string;
```

Defined in: [emitters/markdown/src/render.ts:578](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L578)

Render one record as a Markdown reference page without writing files.

The passed record may itself be internal; collection-level record selection is the builder's
responsibility. Private prose is projected unless includePrivate is enabled. Supply lookupFor
for references in their original source scope; otherwise unverified links become literal labels
instead of exposing target identities. Output escapes Vue-sensitive prose and unsafe links.

## Parameters

### sourceEntry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

Authoring record whose CSS facts and prose should be presented.

### options?

[`RenderEntryOptions`](../interfaces/RenderEntryOptions.md) = `{}`

Section/example selection, visibility, links, source/token hooks, and display options.

### context?

`MarkdownReferenceContext`

Optional record-page destinations and provider link context.

## Returns

`string`

Markdown for the selected sections. This operation does not create or clean output files.
