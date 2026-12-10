# Function: parseDocComment()

```ts
function parseDocComment(
   raw, 
   configuration?, 
   parse?
): ParsedDoc;
```

Defined in: [packages/core/src/grammar.ts:138](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar.ts#L138)

Parse a doc-comment's inner text or a complete block into a [ParsedDoc](../../interfaces/ParsedDoc.md). The `configuration`
decides which tags are active and which custom tags to capture. Unknown and unsupported tags
remain in [ParsedDoc.blocks](../../interfaces/ParsedDoc.md#blocks) but don't populate the interpreted fields.

## Parameters

### raw

`string`

A complete doc comment or unframed text without leading comment markers.

### configuration?

[`CssDocConfiguration`](../../classes/CssDocConfiguration.md) = `...`

The active tag configuration (defaults to the full standard vocabulary).

### parse?

[`CssParse`](../../type-aliases/CssParse.md)

An optional CSS parser used to build structure trees.

## Returns

[`ParsedDoc`](../../interfaces/ParsedDoc.md)

The structured tags.
