# Function: parseInlineLink()

```ts
function parseInlineLink(text, tag): InlineLinkResult;
```

Defined in: [packages/core/src/inline.ts:488](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L488)

Interpret a scanned link's target and plain-text label without resolving references.

## Parameters

### text

`string`

The source text supplied to [scanInlineTags](scanInlineTags.md).

### tag

[`InlineTag`](../interfaces/InlineTag.md)

A link returned by the scanner for that text.

## Returns

[`InlineLinkResult`](../type-aliases/InlineLinkResult.md)

A decoded URL or authored reference and optional label, or a syntax error.

## Throws

If the tag isn't a link or its offsets don't describe the supplied text.
