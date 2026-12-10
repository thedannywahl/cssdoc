# Interface: WriteLlmsOptions

Defined in: [emitters/llms/src/index.ts:407](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L407)

Options for [writeLlms](../functions/writeLlms.md).

## Extends

- `Omit`\<[`ModelInput`](../../html/interfaces/ModelInput.md), `"css"`\>
- [`RenderLlmsOptions`](RenderLlmsOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [emitters/llms/src/index.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L61)

Prefix for linked record pages; defaults to `./`.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`baseHref`](RenderLlmsOptions.md#basehref)

***

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/embedded/dist/index.d.mts:83](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L83)

Tag configuration used when parsing CSS.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`configuration`](../../html/interfaces/ModelInput.md#configuration)

***

### css?

```ts
css?: string;
```

Defined in: [emitters/llms/src/index.ts:409](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L409)

One CSS source; omit when passing a project or entries.

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [emitters/llms/src/index.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L63)

Explicit portable output slugs keyed by record reference.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`destinations`](RenderLlmsOptions.md#destinations)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [packages/embedded/dist/index.d.mts:89](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L89)

Stylesheet dialect used to select the parser. Defaults to CSS.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`dialect`](../../html/interfaces/ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [packages/embedded/dist/index.d.mts:81](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L81)

Parsed entries; when supplied, they take precedence over source and parser options.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`entries`](../../html/interfaces/ModelInput.md#entries)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/llms/src/index.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L53)

Include records marked `{@private}`; defaults to false.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`includeInternal`](RenderLlmsOptions.md#includeinternal)

***

### includePrivate?

```ts
includePrivate?: boolean;
```

Defined in: [emitters/llms/src/index.ts:55](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L55)

Include private authoring content without public projection.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`includePrivate`](RenderLlmsOptions.md#includeprivate)

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/llms/src/index.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L51)

A one-line summary rendered as a blockquote under the title.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`intro`](RenderLlmsOptions.md#intro)

***

### lang?

```ts
lang?: "css" | EmbeddedHost;
```

Defined in: [packages/embedded/dist/index.d.mts:87](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L87)

Non-CSS hosts extract embedded CSS first. Defaults to CSS.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`lang`](../../html/interfaces/ModelInput.md#lang)

***

### lookupFor?

```ts
lookupFor?: (context) => ReferenceLookup;
```

Defined in: [emitters/llms/src/index.ts:57](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L57)

Resolve private-link visibility in the original prose source.

#### Parameters

##### context

[`PublicProseContext`](../../cssdoc/interfaces/PublicProseContext.md)

#### Returns

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`lookupFor`](RenderLlmsOptions.md#lookupfor)

***

### outFile?

```ts
outFile?: string;
```

Defined in: [emitters/llms/src/index.ts:413](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L413)

Output file (default `llms.txt`).

***

### project?

```ts
project?: ResolvedProject;
```

Defined in: [emitters/llms/src/index.ts:411](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L411)

Resolved authoring project from `@cssdoc/config`.

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [packages/embedded/dist/index.d.mts:85](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L85)

Portable source key recorded on parsed entries.

#### Inherited from

[`ModelInput`](../../html/interfaces/ModelInput.md).[`sourceKey`](../../html/interfaces/ModelInput.md#sourcekey)

***

### title?

```ts
title?: string;
```

Defined in: [emitters/llms/src/index.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L49)

The H1 title (default `"CSS components"`).

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`title`](RenderLlmsOptions.md#title)
