# Interface: EmbeddedOptions

Defined in: [packages/embedded/src/index.ts:152](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L152)

Options for the extraction/projection. Extra `ParseOptions`/`LintOptions` fields pass through.

## Properties

### filename?

```ts
filename?: string;
```

Defined in: [packages/embedded/src/index.ts:156](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L156)

The source's filename, used by `host: "auto"` to choose a scanner.

***

### host?

```ts
host?: "auto" | EmbeddedHost;
```

Defined in: [packages/embedded/src/index.ts:154](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L154)

Which host scanner to run. `"auto"` (default) picks by [EmbeddedOptions.filename](#filename), else runs all.

***

### tags?

```ts
tags?: readonly string[];
```

Defined in: [packages/embedded/src/index.ts:158](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L158)

JS tag identifiers that introduce a CSS template. Defaults to the common CSS-in-JS set.
