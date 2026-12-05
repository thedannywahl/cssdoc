# Interface: ModelInput

Defined in: [emitters/llms/src/index.ts:22](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L22)

Either a CSS source or an already-parsed model.

## Extended by

- [`WriteLlmsOptions`](WriteLlmsOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/llms/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L28)

Tag configuration used when parsing CSS.

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/llms/src/index.ts:24](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L24)

Source strings to concatenate with newlines and parse; defaults to an empty string.

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/llms/src/index.ts:32](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L32)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/llms/src/index.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L26)

Parsed entries; when supplied, they take precedence over `css` and parser options.

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/llms/src/index.ts:30](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/llms/src/index.ts#L30)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.
