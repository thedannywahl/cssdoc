# Function: scanSelectorHeaderMetadata()

```ts
function scanSelectorHeaderMetadata(text, configuration?): InlineTag[];
```

Defined in: [packages/core/src/inline.ts:361](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L361)

Scan recognized metadata outside CSS strings, brackets, and functions.

## Parameters

### text

`string`

Selector header text without its prose.

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md) = `...`

Active tag vocabulary.

## Returns

[`InlineTag`](../interfaces/InlineTag.md)[]

Top-level metadata ranges in source order.
