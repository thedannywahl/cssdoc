# Interface: BuildHtmlOptions

Defined in: [emitters/html/src/index.ts:318](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L318)

Options for [buildHtml](../functions/buildHtml.md).

## Extends

- [`ModelInput`](ModelInput.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/html/src/index.ts:30](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L30)

#### Inherited from

[`ModelInput`](ModelInput.md).[`configuration`](ModelInput.md#configuration)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/html/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L28)

#### Inherited from

[`ModelInput`](ModelInput.md).[`css`](ModelInput.md#css)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/html/src/index.ts:34](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L34)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`dialect`](ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/html/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L29)

#### Inherited from

[`ModelInput`](ModelInput.md).[`entries`](ModelInput.md#entries)

***

### exampleFilter?

```ts
exampleFilter?: ExampleFilter | null;
```

Defined in: [emitters/html/src/index.ts:321](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L321)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/html/src/index.ts:323](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L323)

Include records marked `@visibility internal`; defaults to false.

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/html/src/index.ts:32](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L32)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`lang`](ModelInput.md#lang)

***

### outDir

```ts
outDir: string;
```

Defined in: [emitters/html/src/index.ts:319](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L319)

***

### title?

```ts
title?: string;
```

Defined in: [emitters/html/src/index.ts:320](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L320)
