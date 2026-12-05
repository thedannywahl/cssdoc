# Interface: RenderEntryOptions

Defined in: [emitters/markdown/src/render.ts:99](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L99)

Options controlling how one entry renders.

## Extended by

- [`BuildCssApiOptions`](BuildCssApiOptions.md)
- [`EmitCssApiOptions`](../../typedoc/interfaces/EmitCssApiOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [emitters/markdown/src/render.ts:114](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L114)

Base href for `@related` cross-links (defaults to `./`). Set to `""` to render names without links.

***

### classNames?

```ts
classNames?: object;
```

Defined in: [emitters/markdown/src/render.ts:158](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L158)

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
cells — in `<span class="…">`, e.g. `"-instui-pill -color-warning"`.

#### interaction?

```ts
interaction?: string;
```

Wrap the "Interaction" marker on a JS-only (`@interaction`-flagged) modifier row.

#### stage?

```ts
stage?: Partial<Record<CssReleaseStage, string>>;
```

Per-stage classes for the release-stage marker on the header line (the HTML emitter's `badge`
analog). Only the current record's stage is applied; omit a stage for pure markdown there.

***

### exampleFilter?

```ts
exampleFilter?: ExampleFilter | null;
```

Defined in: [emitters/markdown/src/render.ts:101](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L101)

Select rendered examples. Omit or pass null to show all examples.

***

### headingPrefix?

```ts
headingPrefix?: string;
```

Defined in: [emitters/markdown/src/render.ts:140](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L140)

Heading prefix for the page title (defaults to no prefix, i.e. just the record name).

***

### importSnippet?

```ts
importSnippet?: (entry) => string | undefined;
```

Defined in: [emitters/markdown/src/render.ts:112](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L112)

Produce an include/usage snippet for a record, rendered as a fenced block in the "Usage" section
alongside any authored `@usage` prose (e.g. the `@import` line and class-prefix convention).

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

Defined in: [emitters/markdown/src/render.ts:133](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L133)

Emit the `## Annotations` section. Annotations are internal guidance (like `@privateRemarks`);
defaults to `false` so public emitters omit them by default.

***

### includeDecorators?

```ts
includeDecorators?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:138](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L138)

Emit object-model decorators (`@sealed`, `@frozen`, `@preventExtensions`, `@readonly`) on the
record meta line. Defaults to `false` so public emitters omit them by default.

***

### members?

```ts
members?: readonly object[];
```

Defined in: [emitters/markdown/src/render.ts:126](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L126)

Sibling records that declared `@memberOf` naming this record as their parent — the inverse
direction of `@structure` containment. Supplied by `buildCssApi` from the full set of records;
merged into the "Subcomponents" section alongside structurally-nested children.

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

Defined in: [emitters/markdown/src/render.ts:120](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L120)

Resolve a bare class name to the component whose base class it is (for `@structure` sibling
references) — returns the component's name + page href, else `undefined`. Supplied by `buildCssApi`
from the full set of records; powers the "Subcomponents" section.

#### Parameters

##### className

`string`

#### Returns

  \| \{
  `href`: `string`;
  `name`: `string`;
\}
  \| `undefined`

***

### resolveDemo?

```ts
resolveDemo?: (entry) => string | undefined;
```

Defined in: [emitters/markdown/src/render.ts:105](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L105)

Choose the demo spec for an entry (defaults to `entry.demo`).

#### Parameters

##### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

#### Returns

`string` \| `undefined`

***

### resolveSource?

```ts
resolveSource?: ResolveSource;
```

Defined in: [emitters/markdown/src/render.ts:107](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L107)

Resolve a record to a source link, rendered on the meta line as `**Source:** [label](href)`.

***

### resolveToken?

```ts
resolveToken?: ResolveToken;
```

Defined in: [emitters/markdown/src/render.ts:103](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L103)

Resolve a consumed token's type/value (adds Type + Value columns to "Tokens consumed").

***

### sectionOrder?

```ts
sectionOrder?: readonly SectionKey[];
```

Defined in: [emitters/markdown/src/render.ts:128](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L128)

Reorder (or drop) the `##` sections; defaults to [DEFAULT\_SECTION\_ORDER](../variables/DEFAULT_SECTION_ORDER.md).

***

### structureVariantView?

```ts
structureVariantView?: "diagram" | "sections";
```

Defined in: [emitters/markdown/src/render.ts:152](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L152)

How alternative DOM shapes (from top-level `@variant` blocks in `@structure`) render, when present:
`"diagram"` emits one combined flowchart with a labelled subgraph per variant; `"sections"` emits a
`### Variant: <name>` subsection per variant, each with its own text tree/diagram per
[structureView](#structureview). Defaults to `"diagram"`. Ignored when no `@variant` was authored.

***

### structureView?

```ts
structureView?: "text" | "diagram" | "both";
```

Defined in: [emitters/markdown/src/render.ts:145](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/markdown/src/render.ts#L145)

Which representation(s) the `## Structure` section emits: the `` ```text `` tree, the `` ```mermaid ``
flowchart, or both. Defaults to `"both"`.
