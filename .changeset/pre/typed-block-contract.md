---
"@cssdoc/config": minor
"@cssdoc/core": minor
"@cssdoc/html": minor
"@cssdoc/index": minor
"@cssdoc/json": minor
"@cssdoc/language-server": minor
"@cssdoc/llms": minor
"@cssdoc/markdown": minor
"@cssdoc/providers": minor
"@cssdoc/rules": minor
---

Add configuration contracts for explicitly typed custom block tags. Private custom block
occurrences are omitted from the legacy `customBlocks` projection.
Typed custom-block value problems report through the `invalid-custom-block-value` rule.
The language server completes enum and boolean values and permitted inline metadata, and shows
the declared type and description on hover.
Markdown, HTML, and LLM output include projected custom blocks and their validation states.
Pass the active configuration to direct Markdown and HTML renderers when custom inline aliases
appear in custom-block prose, so public projection can interpret links safely.
Serialize typed custom blocks with `@cssdoc/json`; core's lite `toJson` rejects those snapshots
because it doesn't include contract validation or source-aware link projection.
