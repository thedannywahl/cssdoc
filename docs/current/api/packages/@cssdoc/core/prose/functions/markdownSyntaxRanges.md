# Function: markdownSyntaxRanges()

```ts
function markdownSyntaxRanges(text, configuration?): MarkdownSyntaxRange[];
```

Defined in: [packages/core/src/full-grammar.ts:92](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L92)

Find Markdown construct ranges while keeping cssdoc inline tags opaque.

## Parameters

### text

`string`

Markdown prose.

### configuration?

[`CssDocConfiguration`](../../classes/CssDocConfiguration.md) = `...`

Active inline-tag vocabulary.

## Returns

[`MarkdownSyntaxRange`](../interfaces/MarkdownSyntaxRange.md)[]

Source-relative ranges, including nested constructs.
