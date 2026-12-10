# Function: parseDocCommentProse()

```ts
function parseDocCommentProse(raw, configuration?): object;
```

Defined in: [packages/core/src/full-grammar.ts:305](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/full-grammar.ts#L305)

Collect comment blocks and interpret prose without constructing the semantic record model.

Use this surface for highlighting, diagnostics, or prose transforms that need original boundaries
and effective modes without extracting CSS facts. Ranges refer to the supplied UTF-16 string;
framing removal doesn't renumber original offsets. Lite uses the same boundaries with plain prose.

## Parameters

### raw

`string`

Complete framed comment or unframed text.

### configuration?

[`CssDocConfiguration`](../../classes/CssDocConfiguration.md) = `...`

Vocabulary, prose modes, and kind policies; defaults to standard settings.

## Returns

`object`

Ordered authored blocks and interpreted prose bodies. Private content remains present.

### blocks

```ts
blocks: readonly DocCommentBlock[];
```

### prose

```ts
prose: readonly DocCommentProse[];
```
