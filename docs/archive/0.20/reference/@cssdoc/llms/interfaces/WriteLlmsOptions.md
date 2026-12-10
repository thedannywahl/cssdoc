# Interface: WriteLlmsOptions

Defined in: [emitters/llms/src/index.ts:170](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L170)

Options for [writeLlms](../functions/writeLlms.md).

## Extends

- [`ModelInput`](ModelInput.md)
- [`RenderLlmsOptions`](RenderLlmsOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/llms/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L28)

Tag configuration used when parsing CSS.

#### Inherited from

[`ModelInput`](ModelInput.md).[`configuration`](ModelInput.md#configuration)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/llms/src/index.ts:24](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L24)

Source strings to concatenate with newlines and parse; defaults to an empty string.

#### Inherited from

[`ModelInput`](ModelInput.md).[`css`](ModelInput.md#css)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/llms/src/index.ts:32](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L32)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`dialect`](ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/llms/src/index.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L26)

Parsed entries; when supplied, they take precedence over `css` and parser options.

#### Inherited from

[`ModelInput`](ModelInput.md).[`entries`](ModelInput.md#entries)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/llms/src/index.ts:51](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L51)

Include records marked `@visibility internal`; defaults to false.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`includeInternal`](RenderLlmsOptions.md#includeinternal)

***

### intro?

```ts
intro?: string;
```

Defined in: [emitters/llms/src/index.ts:49](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L49)

A one-line summary rendered as a blockquote under the title.

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`intro`](RenderLlmsOptions.md#intro)

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/llms/src/index.ts:30](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L30)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`lang`](ModelInput.md#lang)

***

### outFile?

```ts
outFile?: string;
```

Defined in: [emitters/llms/src/index.ts:172](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L172)

Output file (default `llms.txt`).

***

### title?

```ts
title?: string;
```

Defined in: [emitters/llms/src/index.ts:47](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L47)

The H1 title (default `"CSS components"`).

#### Inherited from

[`RenderLlmsOptions`](RenderLlmsOptions.md).[`title`](RenderLlmsOptions.md#title)
