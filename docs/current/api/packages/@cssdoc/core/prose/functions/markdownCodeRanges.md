# Function: markdownCodeRanges()

```ts
function markdownCodeRanges(text, configuration?): object[];
```

Defined in: [packages/core/src/full-grammar.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L29)

Find CommonMark inline and block code ranges in framing-free prose.

## Parameters

### text

`string`

Markdown prose.

### configuration?

[`CssDocConfiguration`](../../classes/CssDocConfiguration.md) = `...`

Active inline-tag vocabulary.

## Returns

`object`[]

Half-open UTF-16 ranges relative to the prose.
