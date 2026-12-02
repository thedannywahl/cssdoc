# Parser and model APIs

`parseCssDocs` from `@cssdoc/core` parses CSS and returns one `CssDocEntry` per record. It derives
modifiers, parts, custom properties, and alias relationships from the CSS AST. See
[Document a component](./authoring) for the comment syntax.

## Parsing comments without CSS

Import `parseDocComment` from `@cssdoc/core/lite` to inspect authored comment blocks without
loading a CSS parser. It accepts a complete doc comment or unframed text. Blocks include unknown
and disabled tags and carry UTF-16 offsets; `blockSourceRange` maps offsets in a block back to the
input, preserving source line endings and whitespace. The lite entry interprets prose as plain text.

Use `@cssdoc/core/prose` for Markdown-aware parsing without a CSS parser. `scanInlineTags` finds
enabled inline tags with source offsets, and `parseInlineLink` decodes a link label and validates
external URLs. `parseReference` validates reference framing but doesn't resolve records or member
subjects. The [index API](./index-reference) resolves references against a project scope.

## Schemas and serialization

`toJson` emits a versioned snapshot. `cssDocSchema` and `cssDocEntrySchema` provide static draft-07
schemas for the snapshot and one entry, respectively, from either `@cssdoc/core` or
`@cssdoc/core/lite`. Runtime validators are available separately from `@cssdoc/core/schema`.
For public output with cross-record link projection, use an emitter or the index's public projection
rather than relying on serialization alone.

To update schemas after editing `packages/core/src/schema.ts`, run
`vp run @cssdoc/core#sync:model-schema`; the workspace check detects generated-schema drift.

## Custom media

`buildCustomMediaDeclarations` derives custom-media declarations from structure profile references
in a model. `compileCustomMediaDeclarations` parses CSS and builds them in one step. Both accept a
`resolveValue` callback for profile values. See the [core API](/reference/@cssdoc/core/) for their
options and return types.
