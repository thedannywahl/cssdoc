# Interface: EmitCssApiOptions

Defined in: [plugins/typedoc/src/emit.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L30)

Options for [emitCssApi](../functions/emitCssApi.md).

## Extends

- `Omit`\<[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md), `"outDir"`\>

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [plugins/typedoc/src/emit.ts:38](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L38)

Link prefix for the emitted pages/sidebar (default `"<outSubdir>/"`).

#### Overrides

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`baseHref`](../../markdown/interfaces/RenderEntryOptions.md#basehref)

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

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`classNames`](../../markdown/interfaces/RenderEntryOptions.md#classnames)

***

### configFile?

```ts
configFile?: CssDocConfigFile;
```

Defined in: [plugins/typedoc/src/emit.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L52)

A loaded `cssdoc.json` (from `@cssdoc/config`). When given, it supplies the parse `configuration`
(unless one is passed explicitly) and the render defaults
`sectionOrder`/`headingPrefix`/`baseHref`/`structureView`/`structureVariantView`/`groups` from its
`render` block. Any explicit option above still overrides the config file.

***

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [plugins/typedoc/src/emit.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L45)

The tag configuration to parse with.

#### Overrides

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`configuration`](../../markdown/interfaces/BuildCssApiOptions.md#configuration)

***

### css?

```ts
css?: string;
```

Defined in: [emitters/markdown/src/build.ts:114](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L114)

One CSS source; omit when passing a project.

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`css`](../../markdown/interfaces/BuildCssApiOptions.md#css)

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [plugins/typedoc/src/emit.ts:54](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L54)

Explicit portable output slugs keyed by record reference.

#### Overrides

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`destinations`](../../markdown/interfaces/BuildCssApiOptions.md#destinations)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/markdown/src/build.ts:128](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L128)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`dialect`](../../markdown/interfaces/BuildCssApiOptions.md#dialect)

***

### exampleFilter?

```ts
exampleFilter?: ExampleFilter | null;
```

Defined in: [emitters/markdown/src/render.ts:71](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L71)

Select rendered examples. Omit or pass null to show all examples.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`exampleFilter`](../../markdown/interfaces/RenderEntryOptions.md#examplefilter)

***

### groups?

```ts
groups?: readonly string[];
```

Defined in: [plugins/typedoc/src/emit.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L43)

Explicit sidebar/index group order (from `render.groups` in a `configFile`, or passed here). Listed
labels come first; unlisted groups follow the default order. See `groupEntries` in `@cssdoc/markdown`.

#### Overrides

[`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md).[`groups`](../../markdown/interfaces/RenderIndexOptions.md#groups)

***

### headingPrefix?

```ts
headingPrefix?: string;
```

Defined in: [emitters/markdown/src/render.ts:120](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L120)

Heading prefix for the page title (defaults to no prefix, i.e. just the record name).

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`headingPrefix`](../../markdown/interfaces/RenderEntryOptions.md#headingprefix)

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

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`importSnippet`](../../markdown/interfaces/RenderEntryOptions.md#importsnippet)

***

### includeAnnotations?

```ts
includeAnnotations?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:113](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L113)

Emit the `## Annotations` section. Defaults to `true`; private content is filtered separately.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`includeAnnotations`](../../markdown/interfaces/RenderEntryOptions.md#includeannotations)

***

### includeDecorators?

```ts
includeDecorators?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:118](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L118)

Emit object-model decorators (`@sealed`, `@frozen`, `@preventExtensions`, `@readonly`) on the
record meta line. Defaults to `false` so public emitters omit them by default.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`includeDecorators`](../../markdown/interfaces/RenderEntryOptions.md#includedecorators)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:177](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L177)

Include records marked `{@private}`; defaults to false.

#### Inherited from

[`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md).[`includeInternal`](../../markdown/interfaces/RenderIndexOptions.md#includeinternal)

***

### includePrivate?

```ts
includePrivate?: boolean;
```

Defined in: [emitters/markdown/src/render.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L67)

Include private authoring content without public projection.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`includePrivate`](../../markdown/interfaces/RenderEntryOptions.md#includeprivate)

***

### index?

```ts
index?: CssDocIndex;
```

Defined in: [emitters/markdown/src/build.ts:120](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L120)

A prebuilt authoring index.

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`index`](../../markdown/interfaces/BuildCssApiOptions.md#index)

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/markdown/src/render.ts:167](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L167)

An intro paragraph under the H1.

#### Inherited from

[`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md).[`intro`](../../markdown/interfaces/RenderIndexOptions.md#intro)

***

### label?

```ts
label?: string;
```

Defined in: [plugins/typedoc/src/emit.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L36)

The sidebar section label (default `"CSS"`).

***

### lang?

```ts
lang?: "markdown" | "css" | "html" | "js";
```

Defined in: [emitters/markdown/src/build.ts:126](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L126)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`lang`](../../markdown/interfaces/BuildCssApiOptions.md#lang)

***

### lookupFor?

```ts
lookupFor?: (context) => ReferenceLookup;
```

Defined in: [emitters/markdown/src/build.ts:112](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L112)

Resolve private-link visibility for prose in its original source.

#### Parameters

##### context

[`PublicProseContext`](../../cssdoc/interfaces/PublicProseContext.md)

#### Returns

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`lookupFor`](../../markdown/interfaces/BuildCssApiOptions.md#lookupfor)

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

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`members`](../../markdown/interfaces/RenderEntryOptions.md#members)

***

### outputDirectory

```ts
outputDirectory: string;
```

Defined in: [plugins/typedoc/src/emit.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L32)

The TypeDoc output root (where `typedoc-sidebar.json` lives).

***

### outSubdir?

```ts
outSubdir?: string;
```

Defined in: [plugins/typedoc/src/emit.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/plugins/typedoc/src/emit.ts#L34)

Subdirectory under the output root for the CSS pages (default `"css"`).

***

### project?

```ts
project?: ResolvedProject;
```

Defined in: [emitters/markdown/src/build.ts:118](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L118)

Resolved authoring project from `@cssdoc/config`.

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`project`](../../markdown/interfaces/BuildCssApiOptions.md#project)

***

### providers?

```ts
providers?: object;
```

Defined in: [emitters/markdown/src/build.ts:138](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L138)

Upstream cssdoc providers this doc set consumes (from `resolveProviders` in `@cssdoc/config`). Their
components become cross-link targets, so an `@structure` reference or Subcomponents entry pointing
at a provider component links out to the provider's rendered page (via its `href`).

#### entries

```ts
entries: readonly CssDocEntry[];
```

Provider records available as cross-link targets.

#### href

```ts
href: (className) => string | undefined;
```

Resolve a provider base class to its documentation URL.

##### Parameters

###### className

`string`

##### Returns

`string` \| `undefined`

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`providers`](../../markdown/interfaces/BuildCssApiOptions.md#providers)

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

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`resolveComponent`](../../markdown/interfaces/RenderEntryOptions.md#resolvecomponent)

***

### resolveSource?

```ts
resolveSource?: ResolveSource;
```

Defined in: [emitters/markdown/src/render.ts:75](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L75)

Resolve a record to a source link, rendered on the meta line as `**Source:** [label](href)`.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`resolveSource`](../../markdown/interfaces/RenderEntryOptions.md#resolvesource)

***

### resolveToken?

```ts
resolveToken?: ResolveToken;
```

Defined in: [emitters/markdown/src/render.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L73)

Resolve a consumed token's type/value (adds Type + Value columns to "Tokens consumed").

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`resolveToken`](../../markdown/interfaces/RenderEntryOptions.md#resolvetoken)

***

### sectionOrder?

```ts
sectionOrder?: readonly SectionKey[];
```

Defined in: [emitters/markdown/src/render.ts:109](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L109)

Reorder (or drop) the `##` sections; defaults to the standard section order.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`sectionOrder`](../../markdown/interfaces/RenderEntryOptions.md#sectionorder)

***

### sidebarFileName?

```ts
sidebarFileName?: string;
```

Defined in: [emitters/markdown/src/build.ts:130](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L130)

The sidebar file name (defaults to `css-sidebar.json`).

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`sidebarFileName`](../../markdown/interfaces/BuildCssApiOptions.md#sidebarfilename)

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [emitters/markdown/src/build.ts:116](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L116)

Portable key for the CSS source, required with `css`.

#### Inherited from

[`BuildCssApiOptions`](../../markdown/interfaces/BuildCssApiOptions.md).[`sourceKey`](../../markdown/interfaces/BuildCssApiOptions.md#sourcekey)

***

### structureVariantView?

```ts
structureVariantView?: "diagram" | "sections";
```

Defined in: [emitters/markdown/src/render.ts:132](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L132)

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

Defined in: [emitters/markdown/src/render.ts:125](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L125)

Which representation(s) the `## Structure` section emits: the text tree, the Mermaid flowchart,
or both. Defaults to `"both"`.

#### Inherited from

[`RenderEntryOptions`](../../markdown/interfaces/RenderEntryOptions.md).[`structureView`](../../markdown/interfaces/RenderEntryOptions.md#structureview)

***

### title?

```ts
title?: string;
```

Defined in: [emitters/markdown/src/render.ts:165](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/render.ts#L165)

The index H1 (defaults to `"CSS API reference"`).

#### Inherited from

[`RenderIndexOptions`](../../markdown/interfaces/RenderIndexOptions.md).[`title`](../../markdown/interfaces/RenderIndexOptions.md#title)
