# Interface: ModelInput

Defined in: [packages/embedded/dist/index.d.mts:77](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L77)

A parsed model or source input shared by the output adapters.

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/embedded/dist/index.d.mts:83](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L83)

Tag configuration used when parsing CSS.

***

### css?

```ts
css?: string | string[];
```

Defined in: [packages/embedded/dist/index.d.mts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L79)

Source strings to concatenate with newlines and parse; defaults to an empty string.

***

### dialect?

```ts
dialect?: CssDialect;
```

Defined in: [packages/embedded/dist/index.d.mts:89](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L89)

Stylesheet dialect used to select the parser. Defaults to CSS.

***

### entries?

```ts
entries?: CssDocEntry[];
```

Defined in: [packages/embedded/dist/index.d.mts:81](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L81)

Parsed entries; when supplied, they take precedence over source and parser options.

***

### lang?

```ts
lang?: "css" | EmbeddedHost;
```

Defined in: [packages/embedded/dist/index.d.mts:87](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L87)

Non-CSS hosts extract embedded CSS first. Defaults to CSS.

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [packages/embedded/dist/index.d.mts:85](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/dist/index.d.mts#L85)

Portable source key recorded on parsed entries.
