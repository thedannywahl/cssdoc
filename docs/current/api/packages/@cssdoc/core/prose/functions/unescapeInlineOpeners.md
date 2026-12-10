# Function: unescapeInlineOpeners()

```ts
function unescapeInlineOpeners(
   text, 
   mode, 
   configuration?
): string;
```

Defined in: [packages/core/src/full-grammar.ts:171](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L171)

Remove the escaping backslash from inline openers while preserving protected code.

Markdown output uses entities for remaining backslashes so the Markdown parser doesn't consume
them as escapes. The result is intended for rendering, not storage or source mapping.

## Parameters

### text

`string`

Framing-free authored prose.

### mode

`"plain"` \| `"markdown"`

Effective prose mode.

### configuration?

[`CssDocConfiguration`](../../classes/CssDocConfiguration.md)

Active inline-tag vocabulary.

## Returns

`string`

Prose prepared for the selected renderer.
