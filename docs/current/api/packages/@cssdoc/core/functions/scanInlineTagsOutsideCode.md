# Function: scanInlineTagsOutsideCode()

```ts
function scanInlineTagsOutsideCode(
   text, 
   protectedRanges, 
   configuration?
): InlineTag[];
```

Defined in: [packages/core/src/inline.ts:396](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L396)

Scan inline tags between protected ranges such as Markdown code spans.

## Parameters

### text

`string`

Text to scan.

### protectedRanges

readonly `object`[]

Ordered, non-overlapping UTF-16 ranges to exclude.

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md) = `...`

Active tag vocabulary.

## Returns

[`InlineTag`](../interfaces/InlineTag.md)[]

Source-relative inline tags in source order.

## Throws

If a protected range is invalid or out of order.
