# Function: extractCssBlocks()

```ts
function extractCssBlocks(source, opts?): CssBlock[];
```

Defined in: [packages/embedded/src/index.ts:268](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L268)

Extract each embedded CSS region as a discrete block, with its source position and dialect.

## Parameters

### source

`string`

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) = `{}`

## Returns

[`CssBlock`](../interfaces/CssBlock.md)[]
