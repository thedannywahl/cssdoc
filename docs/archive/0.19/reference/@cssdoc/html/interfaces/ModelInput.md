# Interface: ModelInput

Defined in: [emitters/html/src/index.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L27)

Either a CSS source or an already-parsed model.

## Extended by

- [`BuildHtmlOptions`](BuildHtmlOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/html/src/index.ts:30](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L30)

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/html/src/index.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L28)

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/html/src/index.ts:34](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L34)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/html/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L29)

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/html/src/index.ts:32](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/emitters/html/src/index.ts#L32)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.
