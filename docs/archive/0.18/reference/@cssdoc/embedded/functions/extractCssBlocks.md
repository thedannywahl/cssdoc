# Function: extractCssBlocks()

```ts
function extractCssBlocks(source, opts?): CssBlock[];
```

Defined in: [packages/embedded/src/index.ts:265](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/embedded/src/index.ts#L265)

Extract each embedded CSS region as a discrete block, with its source position and dialect.

## Parameters

### source

`string`

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) = `{}`

## Returns

[`CssBlock`](../interfaces/CssBlock.md)[]
