# Interface: ModelInput

Defined in: [emitters/llms/src/index.ts:20](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L20)

Either a CSS source or an already-parsed model.

## Extended by

- [`WriteLlmsOptions`](WriteLlmsOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/llms/src/index.ts:23](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L23)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/llms/src/index.ts:21](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L21)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/llms/src/index.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L27)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/llms/src/index.ts:22](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L22)

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/llms/src/index.ts:25](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/llms/src/index.ts#L25)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.
