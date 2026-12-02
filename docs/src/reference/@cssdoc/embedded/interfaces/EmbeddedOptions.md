# Interface: EmbeddedOptions

Defined in: [packages/embedded/src/index.ts:63](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L63)

Options for the extraction/projection. Extra `ParseOptions`/`LintOptions` fields pass through.

## Properties

### filename?

```ts
filename?: string;
```

Defined in: [packages/embedded/src/index.ts:67](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L67)

The source's filename, used by `host: "auto"` to choose a scanner.

***

### host?

```ts
host?: "auto" | EmbeddedHost;
```

Defined in: [packages/embedded/src/index.ts:65](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L65)

Which host scanner to run. `"auto"` (default) picks by [EmbeddedOptions.filename](#filename), else runs all.

***

### tags?

```ts
tags?: readonly string[];
```

Defined in: [packages/embedded/src/index.ts:69](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L69)

JS tag identifiers that introduce a CSS template. Defaults to the common CSS-in-JS set.
