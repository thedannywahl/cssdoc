# Function: scanInlineTagCandidatesOutsideCode()

```ts
function scanInlineTagCandidatesOutsideCode(
   text, 
   protectedRanges, 
   configuration?
): InlineTagCandidate[];
```

Defined in: [packages/core/src/inline.ts:426](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L426)

Scan inline-tag-shaped tokens between protected ranges such as Markdown code spans.

## Parameters

### text

`string`

Text to scan.

### protectedRanges

readonly `object`[]

Ordered, non-overlapping UTF-16 ranges to exclude.

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md) = `...`

Active vocabulary, used to parse known link aliases.

## Returns

[`InlineTagCandidate`](../interfaces/InlineTagCandidate.md)[]

Source-relative candidates in source order.

## Throws

If a protected range is invalid or out of order.
