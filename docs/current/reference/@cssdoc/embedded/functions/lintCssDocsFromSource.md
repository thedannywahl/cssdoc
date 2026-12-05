# Function: lintCssDocsFromSource()

```ts
function lintCssDocsFromSource(source, opts?): Violation[];
```

Defined in: [packages/embedded/src/index.ts:391](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L391)

Project a host source and lint its cssdoc records. Unless `opts.parse` is provided, the parser is
selected from the detected dialects using [projectionDialect](projectionDialect.md).

## Parameters

### source

`string`

The complete host-language source.

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) & [`LintOptions`](../../lint-core/interfaces/LintOptions.md) = `{}`

Projection and lint options.

## Returns

[`Violation`](../../lint-core/interfaces/Violation.md)[]

Violations with source-relative line numbers, or an empty array if projection or linting throws.
