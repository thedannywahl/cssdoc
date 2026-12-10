# Function: scanSelectorHeaderCandidates()

```ts
function scanSelectorHeaderCandidates(text, configuration?): InlineTagCandidate[];
```

Defined in: [packages/core/src/inline.ts:311](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L311)

Scan inline-tag-shaped tokens outside CSS strings, brackets, and functions.

## Parameters

### text

`string`

Selector header text without its prose.

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md) = `...`

Active tag vocabulary.

## Returns

[`InlineTagCandidate`](../interfaces/InlineTagCandidate.md)[]

Top-level candidate ranges in source order.
