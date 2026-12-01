# Interface: BuildHtmlOptions

Defined in: [emitters/html/src/index.ts:312](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L312)

Options for [buildHtml](../functions/buildHtml.md).

## Extends

- [`ModelInput`](ModelInput.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/html/src/index.ts:24](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L24)

#### Inherited from

[`ModelInput`](ModelInput.md).[`configuration`](ModelInput.md#configuration)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/html/src/index.ts:22](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L22)

#### Inherited from

[`ModelInput`](ModelInput.md).[`css`](ModelInput.md#css)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/html/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L28)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`dialect`](ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/html/src/index.ts:23](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L23)

#### Inherited from

[`ModelInput`](ModelInput.md).[`entries`](ModelInput.md#entries)

***

### exampleFilter?

```ts
exampleFilter?: ExampleFilter | null;
```

Defined in: [emitters/html/src/index.ts:315](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L315)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/html/src/index.ts:317](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L317)

Include records marked `@visibility internal`; defaults to false.

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/html/src/index.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L26)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`lang`](ModelInput.md#lang)

***

### outDir

```ts
outDir: string;
```

Defined in: [emitters/html/src/index.ts:313](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L313)

***

### title?

```ts
title?: string;
```

Defined in: [emitters/html/src/index.ts:314](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L314)
