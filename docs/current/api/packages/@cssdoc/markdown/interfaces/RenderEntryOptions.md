# Interface: RenderEntryOptions

Defined in: [emitters/markdown/src/render.ts:65](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L65)

Options controlling how one entry renders.

## Extended by

- [`BuildCssApiOptions`](BuildCssApiOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [emitters/markdown/src/render.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L82)

Base href for resolved cross-links (defaults to `./`). Set to `""` to render related names without links.

***

### classNames?

```ts
classNames?: object;
```

Defined in: [emitters/markdown/src/render.ts:138](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L138)

Optional CSS classes for HTML-preserving renderers (e.g. VitePress). Each key is opt-in; omit for
pure markdown. Values are used verbatim as the `class` attribute (multiple space-separated tokens
allowed). Renderers that strip unknown attributes (e.g. GitHub) drop the class but keep the text.

#### affects?

```ts
affects?: string;
```

Wrap the "Affects" marker on a modifier row carrying an `@affects` descendant note.

#### alias?

```ts
alias?: string;
```

Wrap the "Alias" marker on a modifier row carrying an `@alias` mapping.

#### deprecated?

```ts
deprecated?: string;
```

Wrap deprecation output — the record-level `> [!WARNING]` banner and deprecated modifier-table
cells — in `<span class="…">`, e.g. `"-vendor-pill -color-warning"`.

#### interaction?

```ts
interaction?: string;
```

Wrap the "Interaction" marker on a JS-only (`@interaction`-flagged) modifier row.

#### stage?

```ts
stage?: Partial<Record<string, string>>;
```

Per-stage classes for the release-stage marker on the header line (the HTML emitter's `badge`
analog). Only the current record's stage is applied; omit a stage for pure markdown there.

***

### exampleFilter?

```ts
exampleFilter?: ExampleFilter | null;
```

Defined in: [emitters/markdown/src/render.ts:71](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L71)

Select rendered examples. Omit or pass null to show all examples.

***

### headingPrefix?

```ts
headingPrefix?: string;
```

Defined in: [emitters/markdown/src/render.ts:120](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L120)

Heading prefix for the page title (defaults to no prefix, i.e. just the record name).

***

### importSnippet?

```ts
importSnippet?: (entry) => string | undefined;
```

Defined in: [emitters/markdown/src/render.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L80)

Produce an include/usage snippet for a record, rendered as a fenced block in the "Usage" section
alongside any authored `@remarks usage` prose (e.g. the `@import` line and class-prefix convention).

#### Parameters

##### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

#### Returns

`string` \| `undefined`

***

### includeAnnotations?

```ts
includeAnnotations?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:113](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L113)

Emit the `## Annotations` section. Defaults to `true`; private content is filtered separately.

***

### includeDecorators?

```ts
includeDecorators?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:118](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L118)

Emit object-model decorators (`@sealed`, `@frozen`, `@preventExtensions`, `@readonly`) on the
record meta line. Defaults to `false` so public emitters omit them by default.

***

### includePrivate?

```ts
includePrivate?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L67)

Include private authoring content without public projection.

***

### lookupFor?

```ts
lookupFor?: (context) => ReferenceLookup;
```

Defined in: [emitters/markdown/src/render.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L69)

Resolve private-link and annotation visibility in the original prose source.

#### Parameters

##### context

[`PublicProseContext`](../../cssdoc/interfaces/PublicProseContext.md)

#### Returns

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

***

### members?

```ts
members?: readonly object[];
```

Defined in: [emitters/markdown/src/render.ts:102](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L102)

Sibling records that declared `@memberOf` naming this record as their parent — the inverse
direction of `@structure` containment. Supplied by `buildCssApi` from the full set of records;
merged into the "Subcomponents" section alongside structurally-nested children. Supplying this
option to `buildCssApi` overrides its inferred members for each record.

***

### resolveComponent?

```ts
resolveComponent?: (className) => 
  | {
  href: string;
  name: string;
}
  | undefined;
```

Defined in: [emitters/markdown/src/render.ts:88](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L88)

Resolve a bare class name to the component whose base class it is (for `@structure` sibling
references) — returns the component's name + page href, else `undefined`. Supplied by `buildCssApi`
from the full set of records; powers the "Subcomponents" section.

#### Parameters

##### className

`string`

#### Returns

##### Type Literal

```ts
{
  href: string;
  name: string;
}
```

###### href

```ts
href: string;
```

URL of the component's page.

###### name

```ts
name: string;
```

Component record name.

***

`undefined`

***

### resolveSource?

```ts
resolveSource?: ResolveSource;
```

Defined in: [emitters/markdown/src/render.ts:75](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L75)

Resolve a record to a source link, rendered on the meta line as `**Source:** [label](href)`.

***

### resolveToken?

```ts
resolveToken?: ResolveToken;
```

Defined in: [emitters/markdown/src/render.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L73)

Resolve a consumed token's type/value (adds Type + Value columns to "Tokens consumed").

***

### sectionOrder?

```ts
sectionOrder?: readonly SectionKey[];
```

Defined in: [emitters/markdown/src/render.ts:109](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L109)

Reorder (or drop) the `##` sections; defaults to the standard section order.

***

### structureVariantView?

```ts
structureVariantView?: "diagram" | "sections";
```

Defined in: [emitters/markdown/src/render.ts:132](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L132)

How alternative DOM shapes (from top-level `@variant` blocks in `@structure`) render, when present:
`"diagram"` emits one combined flowchart with a labelled subgraph per variant; `"sections"` emits a
`### Variant: <name>` subsection per variant, each with its own text tree/diagram per
[structureView](#structureview). Defaults to `"diagram"`. Ignored when no `@variant` was authored.

***

### structureView?

```ts
structureView?: "text" | "diagram" | "both";
```

Defined in: [emitters/markdown/src/render.ts:125](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L125)

Which representation(s) the `## Structure` section emits: the text tree, the Mermaid flowchart,
or both. Defaults to `"both"`.
