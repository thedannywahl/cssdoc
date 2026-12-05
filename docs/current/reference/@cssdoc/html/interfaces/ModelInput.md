# Interface: ModelInput

Defined in: [emitters/html/src/index.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L27)

Either a CSS source or an already-parsed model.

## Extended by

- [`BuildHtmlOptions`](BuildHtmlOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [emitters/html/src/index.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L33)

Tag configuration used when parsing CSS.

***

### css?

```ts
css?: string | string[];
```

Defined in: [emitters/html/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L29)

Source strings to concatenate with newlines and parse; defaults to an empty string.

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [emitters/html/src/index.ts:37](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L37)

The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`.

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [emitters/html/src/index.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L31)

Parsed entries; when supplied, they take precedence over `css` and parser options.

***

### lang?

```ts
lang?: "css" | "markdown" | "html" | "js";
```

Defined in: [emitters/html/src/index.ts:35](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/html/src/index.ts#L35)

The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`.
