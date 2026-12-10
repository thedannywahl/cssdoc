# Function: scanInlineMetadata()

```ts
function scanInlineMetadata(text, configuration?): InlineTag[];
```

Defined in: [packages/core/src/inline.ts:271](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L271)

Scan recognized inline metadata in a block-tag header, including metadata aliases of block tags.

## Parameters

### text

`string`

Header text, excluding any prose divider and body.

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md) = `...`

Active tag vocabulary.

## Returns

[`InlineTag`](../interfaces/InlineTag.md)[]

Metadata ranges in source order.
