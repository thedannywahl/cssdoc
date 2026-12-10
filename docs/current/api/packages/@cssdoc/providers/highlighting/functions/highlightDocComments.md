# Function: highlightDocComments()

```ts
function highlightDocComments(source, configuration?): DocHighlight[];
```

Defined in: [packages/providers/src/highlighting.ts:333](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/highlighting.ts#L333)

Highlight doc comments within a CSS source, retaining source-relative offsets.

## Parameters

### source

`string`

CSS text containing comments.

### configuration?

[`CssDocConfiguration`](../../../core/classes/CssDocConfiguration.md)

Active tag vocabulary.

## Returns

[`DocHighlight`](../interfaces/DocHighlight.md)[]

Highlights from doc comments in source order.
