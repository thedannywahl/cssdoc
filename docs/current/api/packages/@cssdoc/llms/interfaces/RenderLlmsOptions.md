# Interface: RenderLlmsOptions

Defined in: [emitters/llms/src/index.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L47)

Content, visibility, and link options for the compact digest.
Source-aware lookup is required for prose inherited from outside a closed snapshot. These
presentation options do not change CSS facts or make the digest a lossless model export.

## Extended by

- [`WriteLlmsOptions`](WriteLlmsOptions.md)

## Properties

### baseHref?

```ts
baseHref?: string;
```

Defined in: [emitters/llms/src/index.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L61)

Prefix for linked record pages; defaults to `./`.

***

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/llms/src/index.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L59)

Active inline-tag vocabulary.

***

### destinations?

```ts
destinations?: Readonly<Record<string, string>>;
```

Defined in: [emitters/llms/src/index.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L63)

Explicit portable output slugs keyed by record reference.

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/llms/src/index.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L53)

Include records marked `{@private}`; defaults to false.

***

### includePrivate?

```ts
includePrivate?: boolean;
```

Defined in: [emitters/llms/src/index.ts:55](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L55)

Include private authoring content without public projection.

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/llms/src/index.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L51)

A one-line summary rendered as a blockquote under the title.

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

***

### title?

```ts
title?: string;
```

Defined in: [emitters/llms/src/index.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/llms/src/index.ts#L49)

The H1 title (default `"CSS components"`).
