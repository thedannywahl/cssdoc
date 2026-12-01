# Interface: WriteLlmsOptions

Defined in: [emitters/llms/src/index.ts:155](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L155)

Options for [writeLlms](../functions/writeLlms.md).

## Extends

- [`ModelInput`](ModelInput.md)
- [`RenderLlmsOptions`](RenderLlmsOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/llms/src/index.ts:23](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L23)

#### Inherited from

[`ModelInput`](ModelInput.md).[`configuration`](ModelInput.md#configuration)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/llms/src/index.ts:21](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L21)

#### Inherited from

[`ModelInput`](ModelInput.md).[`css`](ModelInput.md#css)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/llms/src/index.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L27)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`dialect`](ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/llms/src/index.ts:22](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L22)

#### Inherited from

[`ModelInput`](ModelInput.md).[`entries`](ModelInput.md#entries)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/llms/src/index.ts:46](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L46)

Include records marked `@visibility internal`; defaults to false.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`includeInternal`](RenderLlmsOptions.md#includeinternal)

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/llms/src/index.ts:44](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L44)

A one-line summary rendered as a blockquote under the title.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`intro`](RenderLlmsOptions.md#intro)

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/llms/src/index.ts:25](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L25)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`lang`](ModelInput.md#lang)

***

### outFile?

```ts
outFile?: string;
```

Defined in: [emitters/llms/src/index.ts:157](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L157)

Output file (default `llms.txt`).

***

### title?

```ts
title?: string;
```

Defined in: [emitters/llms/src/index.ts:42](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L42)

The H1 title (default `"CSS components"`).

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`title`](RenderLlmsOptions.md#title)
