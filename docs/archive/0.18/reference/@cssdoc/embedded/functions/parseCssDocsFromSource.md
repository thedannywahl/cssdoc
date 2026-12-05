# Function: parseCssDocsFromSource()

```ts
function parseCssDocsFromSource(source, opts?): CssDocEntry[];
```

Defined in: [packages/embedded/src/index.ts:289](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/embedded/src/index.ts#L289)

Parse cssdoc records out of a host source (projects first). Returns `[]` if the projection can't parse.

## Parameters

### source

`string`

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) & [`ParseOptions`](../../core/interfaces/ParseOptions.md) = `{}`

## Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]
