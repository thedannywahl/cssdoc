# Interface: ModelInput

Defined in: [packages/embedded/src/index.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L63)

A parsed model or source input shared by the output adapters.

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/embedded/src/index.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L69)

Tag configuration used when parsing CSS.

***

### css?

```ts
css?: string | string[];
```

Defined in: [packages/embedded/src/index.ts:65](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L65)

Source strings to concatenate with newlines and parse; defaults to an empty string.

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [packages/embedded/src/index.ts:75](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L75)

Stylesheet dialect used to select the parser. Defaults to CSS.

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [packages/embedded/src/index.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L67)

Parsed entries; when supplied, they take precedence over source and parser options.

***

### lang?

```ts
lang?: "css" | EmbeddedHost;
```

Defined in: [packages/embedded/src/index.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L73)

Non-CSS hosts extract embedded CSS first. Defaults to CSS.

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [packages/embedded/src/index.ts:71](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L71)

Portable source key recorded on parsed entries.
