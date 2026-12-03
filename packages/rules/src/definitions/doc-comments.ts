/** Reference descriptions for doc-comments rules. */
export const DOC_COMMENTS = {
  "alias-requires-canonical": "An aliased modifier has no canonical target in `{@alias}` metadata.",
  "deprecated-requires-canonical":
    "A deprecated modifier has neither a `{@replacement}` target nor a note.",
  "missing-summary": "A record lacks a summary in its header.",
  "unknown-release-stage": "An `@stage` value isn't among the configured release stages.",
  "unknown-annotation-ref": "`@ref` doesn't match an `@annotation` entry in the record.",
  "disabled-block-tag": "A recognized block tag is disabled by the effective configuration.",
  "disabled-remark-kind":
    "A recognized `@remarks` kind is disabled by the effective configuration.",
  "duplicate-singleton-metadata":
    "Singleton metadata occurs more than once in its applicable scope.",
  "duplicate-singleton-tag":
    "A tag that allows one occurrence appears more than once, including through an alias.",
  "empty-prose": "A prose tag has no description.",
  "unattached-prose": "Text appears before the first block tag.",
  "invalid-inline-tag": "An inline tag has invalid syntax or is missing a required argument.",
  "markdown-in-plain-prose":
    "Markdown syntax appears in prose configured to use plain-text rendering.",
  "markdown-unclosed-fence": "A fenced Markdown code block in prose isn't closed.",
  "malformed-tag-header": "A block-tag header is malformed or lacks a required argument.",
  "missing-prose-divider": "Prose is missing the required divider after a tag subject.",
  "public-ref-to-private-annotation": "A public reference targets an annotation marked private.",
  "record-deprecation-requires-replacement": "A deprecated record doesn't identify a replacement.",
  "since-format": "A `@since` value doesn't match the configured version format.",
  "tag-order": "A tag, remark kind, or example label appears outside the configured order.",
  "undocumented-surface": "An AST-derived surface lacks a corresponding documentation tag.",
  "unknown-block-tag": "A block tag isn't recognized by the built-in or configured tag vocabulary.",
  "unknown-inline-tag":
    "An inline tag isn't recognized by the built-in or configured tag vocabulary.",
  "unknown-remark-kind":
    "A `@remarks` kind isn't recognized by the built-in or configured vocabulary.",
  "unsafe-prose-link": "A prose link uses a URL scheme or form that isn't allowed.",
} as const;
