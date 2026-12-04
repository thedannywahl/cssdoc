# Prose, remarks, and examples

Use a short introduction in the record header, then repeat `@remarks` for additional guidance.
Every prose body starts after a whitespace-separated `-` or `—` divider. Header metadata goes
before the divider; an inline-looking phrase in prose doesn't become header metadata.

## Prose modes

| Entry or setting      | Behavior                                                                          |
| --------------------- | --------------------------------------------------------------------------------- |
| Full `@cssdoc/core`   | Markdown by default; understands CommonMark structure                             |
| `@cssdoc/core/prose`  | Markdown-aware comment/prose interpretation without a stylesheet parser           |
| `@cssdoc/core/lite`   | Always plain text; shares source boundaries and retains example bodies and labels |
| `prose.mode: "plain"` | Treat formatting as literal text while recognizing supported cssdoc inline syntax |
| `prose.mode: "auto"`  | Detect Markdown constructs; otherwise select plain text                           |

A remark-kind override in `prose.remarkKinds` wins over `prose.tags`, which wins over `prose.mode`.
Omitted overrides inherit; `null` clears an inherited explicit setting. Automatic mode recognizes
emphasis, links, images, code, headings, lists, quotes, thematic/hard breaks, and multiple paragraphs.
Raw HTML, soft line breaks, punctuation, and cssdoc inline tags alone don't select Markdown.

The scanner determines block ownership before inline parsing. Inline backticks cannot hide the next
block tag. Fenced and indented code protect tag-like content; an unclosed fence owns the remaining
comment. Full and lite use the same boundaries and UTF-16 source offsets. An odd run of backslashes
before an inline opener escapes it. Code retains its original content.

## Remarks

| Kind                   | Intended content                   | Default visibility |
| ---------------------- | ---------------------------------- | ------------------ |
| No kind                | Extended description               | Public             |
| `usage`                | How to use or include the CSS      | Public             |
| `compat`               | Compatibility constraints          | Public             |
| `a11y`                 | Accessibility guidance             | Public             |
| `see`                  | Further reading, with inline links | Public             |
| `todo`                 | Author work still to do            | Private            |
| `deprecation`, `alias` | Relationship guidance              | Public             |

Repeat tags when prose or metadata differs. Repeatable prose retains its authored order.
Configure additional case-sensitive lowercase kebab-case kinds through `remarks.kinds`, including
`enabled` and `visibility`. Unknown/disabled kinds remain available for diagnostics rather than
silently becoming standard guidance. `{@private}` makes the block private. Use
`@remarks deprecation {@for .button--old} - ...` to target a CSS-backed deprecated modifier;
`alias` guidance similarly requires matching alias metadata. Untargeted guidance stays record-level.

## Examples

Write `@example docs, demo -` followed by authored Markdown, usually including a fenced code block.
Labels are unique lowercase alphanumeric/hyphenated identifiers; an example matches a label filter
when any label matches. Labels aren't headings and don't appear in published example bodies.
Repeat the tag for separate examples. There is no `@demo` field, automatic preview fence, or
`resolveDemo` hook. A `demo` fence is ordinary Markdown; interactive previews belong to a consumer.

`{@private}` before the divider hides an example and its labels. Public projection happens before
label filtering, so selecting a label never reveals private content. Per-surface filter objects
replace the inherited filter as a unit. `"all"` disables label filtering; `null` restores the surface
default, and omission inherits. See [render configuration](/reference/project/config-render).

## Annotations and reference privacy

`@annotation ID - text` defines an explanation. `@ref ID` cites it; a prose-bearing `@ref` also
defines an explanation. Inline CSS comments can attach references to a CSS site. Definitions and
references are public by default, and public annotations render by default.

A private definition's text is omitted. A public reference to a private definition keeps only its
authored ID and attachment information in public JSON; published text shows the ID unlinked, without
a legend entry. Private reference prose is omitted. These rules are independent of diagnostic
severity. Record links to private targets become their authored label, or `reference` when unlabeled,
without exposing the target identity, URL, raw syntax, or resolution metadata.

See [the tag catalog](/reference/authoring/doc-comment-tags),
[references](/reference/authoring/references), and
[the examples guide](/guide/write/examples-and-remarks).
