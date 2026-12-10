# Function: extractCssBlocks()

```ts
function extractCssBlocks(source, opts?): CssBlock[];
```

Defined in: [packages/embedded/src/index.ts:690](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L690)

Extract each embedded CSS region as a discrete block, with its source position and dialect.

## Parameters

### source

`string`

The complete host-language source.

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) = `{}`

Host detection and CSS template tag options.

## Returns

[`CssBlock`](../interfaces/CssBlock.md)[]

Blocks in scanner order, with interpolations masked in their CSS.
