# Function: parseCssDocsFromSource()

```ts
function parseCssDocsFromSource(source, opts?): CssDocEntry[];
```

Defined in: [packages/embedded/src/index.ts:371](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L371)

Project a host source and parse its cssdoc records. Unless `opts.parse` is provided, the parser is
selected from the detected dialects using [projectionDialect](projectionDialect.md).

## Parameters

### source

`string`

The complete host-language source.

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) & [`ParseOptions`](../../core/interfaces/ParseOptions.md) = `{}`

Projection and core parser options.

## Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

The parsed records, or an empty array if projection or parsing throws.
