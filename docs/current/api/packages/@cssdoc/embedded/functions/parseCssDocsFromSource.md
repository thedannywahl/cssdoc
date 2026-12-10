# Function: parseCssDocsFromSource()

```ts
function parseCssDocsFromSource(source, opts?): CssDocEntry[];
```

Defined in: [packages/embedded/src/index.ts:756](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L756)

Project a host source and parse its cssdoc records. Unless `opts.parse` is provided, the parser is
selected independently for each detected dialect.

## Parameters

### source

`string`

The complete host-language source.

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) & [`ParseOptions`](../../core/interfaces/ParseOptions.md) = `{}`

Projection and core parser options.

## Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

The parsed records.

## Throws

If projection or parsing fails.
