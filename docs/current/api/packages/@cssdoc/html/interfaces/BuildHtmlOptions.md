# Interface: BuildHtmlOptions

Defined in: [emitters/html/src/index.ts:587](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L587)

Options for [buildHtml](../functions/buildHtml.md).

## Extends

- `Omit`\<[`ModelInput`](ModelInput.md), `"css"`\>

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/embedded/dist/index.d.mts:83](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L83)

Tag configuration used when parsing CSS.

#### Inherited from

[`ModelInput`](ModelInput.md).[`configuration`](ModelInput.md#configuration)

***

### css?

```ts
css?: string;
```

Defined in: [emitters/html/src/index.ts:589](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L589)

One CSS source; omit when passing a project or entries.

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [emitters/html/src/index.ts:609](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L609)

Explicit portable output slugs keyed by record reference.

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [packages/embedded/dist/index.d.mts:89](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L89)

Stylesheet dialect used to select the parser. Defaults to CSS.

#### Inherited from

[`ModelInput`](ModelInput.md).[`dialect`](ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [packages/embedded/dist/index.d.mts:81](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L81)

Parsed entries; when supplied, they take precedence over source and parser options.

#### Inherited from

[`ModelInput`](ModelInput.md).[`entries`](ModelInput.md#entries)

***

### exampleFilter?

```ts
exampleFilter?: ExampleFilter | null;
```

Defined in: [emitters/html/src/index.ts:599](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L599)

Optional example-label filter for record pages.

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/html/src/index.ts:603](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L603)

Include records marked `{@private}`; defaults to false.

***

### includePrivate?

```ts
includePrivate?: boolean;
```

Defined in: [emitters/html/src/index.ts:605](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L605)

Include private authoring content without public projection.

***

### index?

```ts
index?: CssDocIndex;
```

Defined in: [emitters/html/src/index.ts:593](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L593)

A prebuilt authoring index.

***

### lang?

```ts
lang?: "css" | EmbeddedHost;
```

Defined in: [packages/embedded/dist/index.d.mts:87](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L87)

Non-CSS hosts extract embedded CSS first. Defaults to CSS.

#### Inherited from

[`ModelInput`](ModelInput.md).[`lang`](ModelInput.md#lang)

***

### lookupFor?

```ts
lookupFor?: (context) => ReferenceLookup;
```

Defined in: [emitters/html/src/index.ts:607](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L607)

Resolve private-link visibility in the original prose source.

#### Parameters

##### context

[`PublicProseContext`](../../cssdoc/interfaces/PublicProseContext.md)

#### Returns

[`ReferenceLookup`](../../cssdoc/interfaces/ReferenceLookup.md)

***

### outDir

```ts
outDir: string;
```

Defined in: [emitters/html/src/index.ts:595](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L595)

Output directory, created if needed. Existing generated files are overwritten.

***

### project?

```ts
project?: ResolvedProject;
```

Defined in: [emitters/html/src/index.ts:591](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L591)

Resolved authoring project from `@cssdoc/config`.

***

### sectionOrder?

```ts
sectionOrder?: readonly SectionKey[];
```

Defined in: [emitters/html/src/index.ts:601](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L601)

Reorder or omit record sections.

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [packages/embedded/dist/index.d.mts:85](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L85)

Portable source key recorded on parsed entries.

#### Inherited from

[`ModelInput`](ModelInput.md).[`sourceKey`](ModelInput.md#sourcekey)

***

### title?

```ts
title?: string;
```

Defined in: [emitters/html/src/index.ts:597](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/html/src/index.ts#L597)

Index title; defaults to `CSS API reference`.
