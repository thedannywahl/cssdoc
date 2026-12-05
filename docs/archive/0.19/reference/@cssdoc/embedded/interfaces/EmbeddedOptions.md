# Interface: EmbeddedOptions

Defined in: [packages/embedded/src/index.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L27)

Options for the extraction/projection. Extra `ParseOptions`/`LintOptions` fields pass through.

## Properties

### filename?

```ts
filename?: string;
```

Defined in: [packages/embedded/src/index.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L31)

The source's filename, used by `host: "auto"` to choose a scanner.

***

### host?

```ts
host?: "auto" | EmbeddedHost;
```

Defined in: [packages/embedded/src/index.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L29)

Which host scanner to run. `"auto"` (default) picks by [EmbeddedOptions.filename](#filename), else runs all.

***

### tags?

```ts
tags?: readonly string[];
```

Defined in: [packages/embedded/src/index.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L33)

JS tag identifiers that introduce a CSS template. Defaults to the common CSS-in-JS set.
