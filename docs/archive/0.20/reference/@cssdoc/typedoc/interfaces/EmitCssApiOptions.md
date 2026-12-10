# Interface: EmitCssApiOptions

Defined in: [plugins/typedoc/src/emit.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L26)

Options for [emitCssApi](../functions/emitCssApi.md).

## Extends

- [`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md)
- [`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [plugins/typedoc/src/emit.ts:36](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L36)

Link prefix for the emitted pages/sidebar (default `"<outSubdir>/"`).

#### Overrides

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`baseHref`](../../markdown/interfaces/RenderEntryOptions.md#basehref)

***

### classNames?

```ts
classNames?: object;
```

Defined in: [emitters/markdown/src/render.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L197)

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
stage?: Partial<Record<CssReleaseStage, string>>;
```

Per-stage classes for the release-stage marker on the header line (the HTML emitter's `badge`
analog). Only the current record's stage is applied; omit a stage for pure markdown there.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`classNames`](../../markdown/interfaces/RenderEntryOptions.md#classnames)

***

### configFile?

```ts
configFile?: CssDocConfigFile;
```

Defined in: [plugins/typedoc/src/emit.ts:50](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L50)

A loaded `cssdoc.json` (from `@cssdoc/config`). When given, it supplies the parse `configuration`
(unless one is passed explicitly) and the render defaults
`sectionOrder`/`headingPrefix`/`baseHref`/`structureView`/`structureVariantView`/`groups` from its
`render` block. Any explicit option above still overrides the config file.

***

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [plugins/typedoc/src/emit.ts:43](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L43)

The tag configuration to parse with.

***

### css

```ts
css: string[];
```

Defined in: [plugins/typedoc/src/emit.ts:30](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L30)

CSS source file paths (resolved against `cwd`).

***

### cwd?

```ts
cwd?: string;
```

Defined in: [plugins/typedoc/src/emit.ts:57](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L57)

Base directory the `css` paths are resolved against (default `process.cwd()`).

***

### exampleFilter?

```ts
exampleFilter?: ExampleFilter | null;
```

Defined in: [emitters/markdown/src/render.ts:128](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L128)

Select rendered examples. Omit or pass null to show all examples.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`exampleFilter`](../../markdown/interfaces/RenderEntryOptions.md#examplefilter)

***

### globalPrecedence?

```ts
globalPrecedence?: "base" | "global";
```

Defined in: [plugins/typedoc/src/emit.ts:55](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L55)

The precedence model when multiple records define the same modifier. Falls back to the `configFile`'s
`globalPrecedence` setting (default `"base"`).

***

### groups?

```ts
groups?: readonly string[];
```

Defined in: [plugins/typedoc/src/emit.ts:41](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L41)

Explicit sidebar/index group order (from `render.groups` in a `configFile`, or passed here). Listed
labels come first; unlisted groups follow the default order. See `groupEntries` in `@cssdoc/markdown`.

#### Overrides

[`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md).[`groups`](../../markdown/interfaces/RenderIndexOptions.md#groups)

***

### headingPrefix?

```ts
headingPrefix?: string;
```

Defined in: [emitters/markdown/src/render.ts:179](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L179)

Heading prefix for the page title (defaults to no prefix, i.e. just the record name).

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`headingPrefix`](../../markdown/interfaces/RenderEntryOptions.md#headingprefix)

***

### importSnippet?

```ts
importSnippet?: (entry) => string | undefined;
```

Defined in: [emitters/markdown/src/render.ts:139](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L139)

Produce an include/usage snippet for a record, rendered as a fenced block in the "Usage" section
alongside any authored `@usage` prose (e.g. the `@import` line and class-prefix convention).

#### Parameters

##### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

#### Returns

`string` \| `undefined`

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`importSnippet`](../../markdown/interfaces/RenderEntryOptions.md#importsnippet)

***

### includeAnnotations?

```ts
includeAnnotations?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:172](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L172)

Emit the `## Annotations` section. Annotations are internal guidance (like `@privateRemarks`);
defaults to `false` so public emitters omit them by default.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`includeAnnotations`](../../markdown/interfaces/RenderEntryOptions.md#includeannotations)

***

### includeDecorators?

```ts
includeDecorators?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:177](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L177)

Emit object-model decorators (`@sealed`, `@frozen`, `@preventExtensions`, `@readonly`) on the
record meta line. Defaults to `false` so public emitters omit them by default.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`includeDecorators`](../../markdown/interfaces/RenderEntryOptions.md#includedecorators)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:232](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L232)

Include records marked `@visibility internal`; defaults to false.

#### Inherited from

[`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md).[`includeInternal`](../../markdown/interfaces/RenderIndexOptions.md#includeinternal)

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/markdown/src/render.ts:222](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L222)

An intro paragraph under the H1.

#### Inherited from

[`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md).[`intro`](../../markdown/interfaces/RenderIndexOptions.md#intro)

***

### label?

```ts
label?: string;
```

Defined in: [plugins/typedoc/src/emit.ts:34](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L34)

The sidebar section label (default `"CSS"`).

***

### members?

```ts
members?: readonly object[];
```

Defined in: [emitters/markdown/src/render.ts:160](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L160)

Sibling records that declared `@memberOf` naming this record as their parent — the inverse
direction of `@structure` containment. Supplied by `buildCssApi` from the full set of records;
merged into the "Subcomponents" section alongside structurally-nested children.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`members`](../../markdown/interfaces/RenderEntryOptions.md#members)

***

### outputDirectory

```ts
outputDirectory: string;
```

Defined in: [plugins/typedoc/src/emit.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L28)

The TypeDoc output root (where `typedoc-sidebar.json` lives).

***

### outSubdir?

```ts
outSubdir?: string;
```

Defined in: [plugins/typedoc/src/emit.ts:32](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/plugins/typedoc/src/emit.ts#L32)

Subdirectory under the output root for the CSS pages (default `"css"`).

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

Defined in: [emitters/markdown/src/render.ts:147](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L147)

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

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`resolveComponent`](../../markdown/interfaces/RenderEntryOptions.md#resolvecomponent)

***

### resolveDemo?

```ts
resolveDemo?: (entry) => string | undefined;
```

Defined in: [emitters/markdown/src/render.ts:132](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L132)

Choose the demo spec for an entry (defaults to `entry.demo`).

#### Parameters

##### entry

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)

#### Returns

`string` \| `undefined`

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`resolveDemo`](../../markdown/interfaces/RenderEntryOptions.md#resolvedemo)

***

### resolveSource?

```ts
resolveSource?: ResolveSource;
```

Defined in: [emitters/markdown/src/render.ts:134](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L134)

Resolve a record to a source link, rendered on the meta line as `**Source:** [label](href)`.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`resolveSource`](../../markdown/interfaces/RenderEntryOptions.md#resolvesource)

***

### resolveToken?

```ts
resolveToken?: ResolveToken;
```

Defined in: [emitters/markdown/src/render.ts:130](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L130)

Resolve a consumed token's type/value (adds Type + Value columns to "Tokens consumed").

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`resolveToken`](../../markdown/interfaces/RenderEntryOptions.md#resolvetoken)

***

### sectionOrder?

```ts
sectionOrder?: readonly SectionKey[];
```

Defined in: [emitters/markdown/src/render.ts:167](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L167)

Reorder (or drop) the `##` sections; defaults to [DEFAULT\_SECTION\_ORDER](../../markdown/variables/DEFAULT_SECTION_ORDER.md).

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`sectionOrder`](../../markdown/interfaces/RenderEntryOptions.md#sectionorder)

***

### structureVariantView?

```ts
structureVariantView?: "diagram" | "sections";
```

Defined in: [emitters/markdown/src/render.ts:191](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L191)

How alternative DOM shapes (from top-level `@variant` blocks in `@structure`) render, when present:
`"diagram"` emits one combined flowchart with a labelled subgraph per variant; `"sections"` emits a
`### Variant: <name>` subsection per variant, each with its own text tree/diagram per
[structureView](../../markdown/interfaces/RenderEntryOptions.md#structureview). Defaults to `"diagram"`. Ignored when no `@variant` was authored.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`structureVariantView`](../../markdown/interfaces/RenderEntryOptions.md#structurevariantview)

***

### structureView?

```ts
structureView?: "text" | "diagram" | "both";
```

Defined in: [emitters/markdown/src/render.ts:184](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L184)

Which representation(s) the `## Structure` section emits: the text tree, the Mermaid flowchart,
or both. Defaults to `"both"`.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`structureView`](../../markdown/interfaces/RenderEntryOptions.md#structureview)

***

### title?

```ts
title?: string;
```

Defined in: [emitters/markdown/src/render.ts:220](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/render.ts#L220)

The index H1 (defaults to `"CSS API reference"`).

#### Inherited from

[`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md).[`title`](../../markdown/interfaces/RenderIndexOptions.md#title)
