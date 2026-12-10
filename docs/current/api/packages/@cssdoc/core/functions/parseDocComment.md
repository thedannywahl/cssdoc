# Function: parseDocComment()

```ts
function parseDocComment(
   raw, 
   configuration?, 
   parse?
): ParsedDoc;
```

Defined in: [packages/core/src/full-grammar.ts:326](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L326)

Interpret a doc comment with full-core prose semantics while preserving authored boundaries.

Recognized, unknown, and disabled blocks remain available for diagnostics. Prose defaults to
Markdown; remark-kind overrides win over tag overrides and the global mode. Protected code and
block ownership are determined by the shared scanner, so mode changes cannot hide a later tag.

## Parameters

### raw

`string`

Complete framed comment or unframed comment body; preserve original bytes for spans.

### configuration?

[`CssDocConfiguration`](../classes/CssDocConfiguration.md) = `...`

Active vocabulary, metadata parents, prose modes, and remark policies.

### parse?

[`CssParse`](../type-aliases/CssParse.md)

Optional stylesheet parser used for authored structure trees.

## Returns

[`ParsedDoc`](../interfaces/ParsedDoc.md)

Parsed tag data and source-preserving prose, including private authoring content.
This function doesn't perform project lookup or establish that every authored tag is valid.
