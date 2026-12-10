# Function: lintCssDocsFromSource()

```ts
function lintCssDocsFromSource(source, opts?): Violation[];
```

Defined in: [packages/embedded/src/index.ts:782](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L782)

Project a host source and lint its cssdoc records. Unless `opts.parse` is provided, the parser is
selected independently for each detected dialect.

## Parameters

### source

`string`

The complete host-language source.

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) & [`LintOptions`](../../lint-core/interfaces/LintOptions.md) = `{}`

Projection and lint options.

## Returns

[`Violation`](../../lint-core/interfaces/Violation.md)[]

Violations with source-relative line numbers.

## Throws

If projection or linting fails.
