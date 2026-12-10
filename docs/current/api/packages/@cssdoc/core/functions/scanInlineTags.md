# Function: scanInlineTags()

```ts
function scanInlineTags(text, configuration?): InlineTag[];
```

Defined in: [packages/core/src/inline.ts:257](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L257)

Scan recognized inline tags without interpreting their arguments.

## Parameters

### text

`string`

Text to scan.

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md) = `...`

Active tag vocabulary.

## Returns

[`InlineTag`](../interfaces/InlineTag.md)[]

Non-overlapping ranges in source order, including incomplete tags.
