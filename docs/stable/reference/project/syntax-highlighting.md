# Syntax highlighting reference

Use [the setup guide](/guide/setup/syntax-highlighting) for a CodeMirror/Shiki example.
The shared vocabulary comes from @cssdoc/spec; highlighters don't replace parsing or diagnostics.

## CodeMirror

cssdocHighlight scans comment nodes after the CSS language extension. Pass CssDocConfiguration for
custom/disabled tags. The `cm-cssdoc-*` classes correspond to the exported token kinds. The extension
requires CodeMirror 6 peers; its state belongs to the editor view. Grammarkdown uses
`cm-grammarkdown-*` classes and can tokenize text without an editor via tokenizeGrammarkdown.
Install `@codemirror/language`, `@codemirror/state`, and `@codemirror/view` at version 6 for cssdoc;
the grammarkdown extension needs the state and view peers. Sharing the host editor's instances
avoids loading a second CodeMirror runtime.

## TextMate and Shiki

The main @cssdoc/tmlanguage export is a Shiki-compatible doc-comment injection with scope
text.cssdoc. Its raw asset is cssdoc.injection.tmLanguage.json. The legacy cssdocAtRules export and
cssdoc.atrules.injection.tmLanguage.json remain compatibility registrations; they no longer mark
ordinary CSS/SCSS/Less at-rules as documentation tags outside comments.

Protected code isn't interpreted as block tags. Nested structure at-rules retain structure ownership.
Line-by-line TextMate tokenization can still be ambiguous when a top-level CSS-named tag's opening
brace occurs on a later line; parsing remains the authority for syntax and semantic results.
Header metadata values use the `variable.parameter.cssdoc` scope, while prose link payloads use
`markup.underline.link.cssdoc`. TextMate remains a lexical fallback and doesn't validate all
parent-specific metadata placements, or recover every complex header argument boundary. For selected
single-line built-in headers it scopes the argument and `-`/`—` prose divider separately.
An unclosed header-metadata brace yields at the next line-start built-in block tag so it doesn't
absorb subsequent headers.
For valid description-only headers, it scopes the divider without inventing an argument.
Record opener names (`@component`, `@name`, `@utility`, and `@declaration`) and `@memberOf`
references use the type-name scope while retaining metadata and divider boundaries.
`@ref` keeps numeric targets in the numeric scope and named targets in the generic argument scope;
both forms retain the prose-divider boundary.
Selector/name subjects for `@modifier`, `@part`, `@wrapper`, `@selector`, `@pseudo`, `@csspart`, and
`@slot` use the existing part-value scope, including multi-token selectors and bracketed attribute
selectors with quoted whitespace. `@property` scopes its custom-property subject with the existing
custom-property scope while retaining metadata and divider boundaries. `@cssstate` uses that same
scope for named, pseudo, and attribute-reflected state values. `@affects` scopes its complete
source-and-target expression as one argument. `@scope`, `@container`, `@supports`, and `@media` scope
the full prelude through parentheses and quoted strings up to a top-level divider; this remains
lexical and doesn't validate CSS conditions. Comma-separated `@token` and `@member` values are
scoped as complete lists, excluding inline metadata and prose dividers. `@extends` remains a
single-reference header; a following dash isn't treated as a prose divider or part of the reference.

## Tag boundaries and customization

The language server's semantic decorator tokens cover the full tag name, including its leading
`@` (`@component`, `@link`), but not inline-tag braces. This differs from 1.0, where semantic tag
tokens omitted `@`; integrations that inspect or transform semantic-token ranges should account for
the wider range. CodeMirror's exported category names and `cm-cssdoc-*` classes are unchanged,
though header-metadata payloads now use the `keyword` category instead of `link`.
Provider-backed highlighters give syntactically valid header subjects an argument span whether or
not the tag uses a prose divider. When present, `-` or `—` is a separate one-character divider
span. Header-metadata payloads remain distinct from `{@link}` content; CodeMirror reserves its
`link` token category for link content.

### Upgrading from 1.0

| Integration                 | 1.0                                                 | 1.1                                                 | Action                                                                                                                |
| --------------------------- | --------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| LSP semantic tag range      | `component` in `@component`                         | `@component`                                        | Include the leading `@` when inspecting tag text. The token type remains `decorator`; the legend is unchanged.        |
| CodeMirror metadata payload | `cm-cssdoc-link`                                    | `cm-cssdoc-keyword`                                 | Update themes that styled metadata as a link. The keyword class also applies to other arguments.                      |
| TextMate metadata payload   | Not consistently separate from other inline content | `variable.parameter.cssdoc`                         | Add that scope to a theme if metadata needs distinct styling. `{@link}` content keeps `markup.underline.link.cssdoc`. |
| Provider argument spans     | Some undivided subjects had no argument span        | Valid undivided subjects receive an `argument` span | Handle the additional spans; existing role names are unchanged.                                                       |

For example, a CodeMirror theme that used to color a metadata value through the link class:

```css
.cm-cssdoc-link {
  color: teal;
}
```

can also style its 1.1 category. This affects other keyword arguments as well:

```css
.cm-cssdoc-link,
.cm-cssdoc-keyword {
  color: teal;
}
```

The TextMate grammar recognizes built-in tags at the start of a doc comment or a doc-comment line.
It leaves mentions such as `@component` in prose unscoped. TextMate is static: it can't read a
workspace's custom or disabled tag configuration, so it won't recognize custom tags and may still
scope a built-in tag disabled by the workspace. Provider-backed CodeMirror and language server
highlighting use the active `CssDocConfiguration`. TextMate also doesn't validate every
parent-specific inline metadata placement; the parser remains authoritative.

To inspect an editor result in VS Code, place the cursor on a tag and run **Developer: Inspect
Editor Tokens and Scopes**. The inspector reports TextMate scopes and, when semantic highlighting
is active, the semantic token type and modifiers. Check that the tag token spans `@` through the
tag name; inline braces are separate punctuation.

@cssdoc/grammarkdown-tmlanguage exports a Shiki language plus grammarkdown.tmLanguage.json with
scope source.grammarkdown. See [the syntax package APIs](/api/) for token kinds and functions.
Browser consumers of lite/embedded features require RegExp.escape; cssdoc doesn't bundle a polyfill.
