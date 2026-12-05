# Interface: ModelInput

Defined in: [emitters/html/src/index.ts:21](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L21)

Either a CSS source or an already-parsed model.

## Extended by

- [`BuildHtmlOptions`](BuildHtmlOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/html/src/index.ts:24](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L24)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/html/src/index.ts:22](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L22)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/html/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L28)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/html/src/index.ts:23](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L23)

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/html/src/index.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/emitters/html/src/index.ts#L26)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.
