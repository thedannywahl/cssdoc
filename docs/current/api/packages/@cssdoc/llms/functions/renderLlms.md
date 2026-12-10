# Function: renderLlms()

```ts
function renderLlms(entries, options?): string;
```

Defined in: [emitters/llms/src/index.ts:174](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L174)

Render an `llms.txt`-style Markdown digest. Records are sorted by name, empty facets are omitted,
and internal records are excluded by default.

## Parameters

### entries

  \| readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]
  \| [`ResolvedProject`](../../cssdoc/interfaces/ResolvedProject.md)

Records or a resolved project to summarize.

### options?

[`RenderLlmsOptions`](../interfaces/RenderLlmsOptions.md) = `{}`

Header text and visibility options.

## Returns

`string`

The Markdown digest with a trailing newline.
