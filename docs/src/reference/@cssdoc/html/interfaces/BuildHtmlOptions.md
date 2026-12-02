# Interface: BuildHtmlOptions

Defined in: [emitters/html/src/index.ts:333](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L333)

Options for [buildHtml](../functions/buildHtml.md).

## Extends

- [`ModelInput`](ModelInput.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/html/src/index.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L33)

Tag configuration used when parsing CSS.

#### Inherited from

[`ModelInput`](ModelInput.md).[`configuration`](ModelInput.md#configuration)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/html/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L29)

Source strings to concatenate with newlines and parse; defaults to an empty string.

#### Inherited from

[`ModelInput`](ModelInput.md).[`css`](ModelInput.md#css)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/html/src/index.ts:37](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L37)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`dialect`](ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/html/src/index.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L31)

Parsed entries; when supplied, they take precedence over `css` and parser options.

#### Inherited from

[`ModelInput`](ModelInput.md).[`entries`](ModelInput.md#entries)

***

### exampleFilter?

```ts
exampleFilter?: ExampleFilter | null;
```

Defined in: [emitters/html/src/index.ts:339](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L339)

Optional example-label filter for record pages.

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/html/src/index.ts:341](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L341)

Include records marked `@visibility internal`; defaults to false.

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/html/src/index.ts:35](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L35)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`lang`](ModelInput.md#lang)

***

### outDir

```ts
outDir: string;
```

Defined in: [emitters/html/src/index.ts:335](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L335)

Output directory, created if needed. Existing generated files are overwritten.

***

### title?

```ts
title?: string;
```

Defined in: [emitters/html/src/index.ts:337](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L337)

Index title; defaults to `CSS API reference`.
