# Interface: WriteJsonOptions

Defined in: [emitters/json/src/index.ts:70](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L70)

Options for [writeJson](../functions/writeJson.md).

## Extends

- [`ModelInput`](ModelInput.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/json/src/index.ts:24](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L24)

The tag configuration to parse `css` with.

#### Inherited from

[`ModelInput`](ModelInput.md).[`configuration`](ModelInput.md#configuration)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/json/src/index.ts:20](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L20)

CSS source (one string or several concatenated) to parse.

#### Inherited from

[`ModelInput`](ModelInput.md).[`css`](ModelInput.md#css)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/json/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L28)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`dialect`](ModelInput.md#dialect)

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/json/src/index.ts:22](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L22)

An already-parsed model (takes precedence over `css`).

#### Inherited from

[`ModelInput`](ModelInput.md).[`entries`](ModelInput.md#entries)

***

### includeInternal?

```ts
includeInternal?: boolean;
```

Defined in: [emitters/json/src/index.ts:78](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L78)

Include records marked `@visibility internal`; defaults to false.

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/json/src/index.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L26)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.

#### Inherited from

[`ModelInput`](ModelInput.md).[`lang`](ModelInput.md#lang)

***

### outDir

```ts
outDir: string;
```

Defined in: [emitters/json/src/index.ts:72](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L72)

The output directory (created if missing).

***

### perRecord?

```ts
perRecord?: boolean;
```

Defined in: [emitters/json/src/index.ts:74](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L74)

Also write one file per record under `records/`, plus an `index.json` (default `false`).

***

### schema?

```ts
schema?: boolean;
```

Defined in: [emitters/json/src/index.ts:76](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/json/src/index.ts#L76)

Also write the model JSON Schema as `model.schema.json` (default `false`).
