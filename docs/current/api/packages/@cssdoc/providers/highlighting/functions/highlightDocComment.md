# Function: highlightDocComment()

```ts
function highlightDocComment(text, configuration?): DocHighlight[];
```

Defined in: [packages/providers/src/highlighting.ts:306](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/highlighting.ts#L306)

Highlight recognized tags and protected code using source-mapped prose boundaries.

## Parameters

### text

`string`

One complete or incomplete doc comment.

### configuration?

[`CssDocConfiguration`](../../../core/classes/CssDocConfiguration.md) = `...`

Active tag vocabulary.

## Returns

[`DocHighlight`](../interfaces/DocHighlight.md)[]

Non-overlapping spans in source order. Disabled and unknown tags aren't highlighted.
