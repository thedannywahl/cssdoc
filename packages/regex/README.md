# @cssdoc/regex

Native regular expressions and literal syntax primitives for CSS and cssdoc, with grammar metadata
and test fixtures. The parser, providers, and syntax tooling share these patterns.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/reference/specification/patterns)

## Usage

Patterns are native `RegExp` literals. Import them directly and use their `.source` and `.flags`
when composing patterns. Clone a pattern before adding a global or sticky flag so its `lastIndex`
remains independent.

For example, ``new RegExp(CSS_IDENTIFIER.source, `${CSS_IDENTIFIER.flags}g`)`` creates a global
copy of `CSS_IDENTIFIER`.

Patterns with named captures expose a `NamedRegExp` contract: `.exec()` returns typed groups or
`null`, and each group can be `undefined`. `match[0]` is always a string. Use `.test()` when you
only need a boolean. `String.match()`, `matchAll()`, and registry lookups keep their native types,
and global and sticky flags and `lastIndex` behave as they do on any `RegExp`.

Escape literal runtime input with `RegExp.escape`; don't escape input authored as regex syntax.
`RegExp.escape` requires Node 24 or a current browser, and the package ships no polyfill.

Shared source fragments spell out case branches instead of relying on the `i` flag, because code
that reads `.source` doesn't inherit flags. Keep that in mind when you compose a pattern from
another pattern's `.source`.

## Pattern registry

`PATTERN_DEFINITIONS` maps each export name to its metadata: `name`, `tier` (0 for characters
through 4 for composite patterns), `source`, `flags`, `description`, named `captures` with their
descriptions, and `fixtures` with the inputs each pattern must and mustn't match. A pattern linked to
a grammar production also sets `grammarRule`, `grammarSource` (`cssdoc` or `css`), and
`grammarRelation`:

- `exact`: the pattern matches the whole production.
- `fragment`: the pattern matches part of the production.
- `related`: the pattern is a heuristic near the production, not a match for it.

To validate a complete string, anchor a pattern's source, for example
``new RegExp(`^(?:${CSS_IDENTIFIER.source})$`, CSS_IDENTIFIER.flags)``. Many patterns are
host-scanning heuristics rather than validators; each export's description says which. The
[Patterns reference](https://cssdoc.dev/guide/patterns) lists every pattern
with its fixtures.

## Scanner behavior

- Modifier attributes require a non-whitespace value. Empty unquoted class values still match.
- Function and custom-element scanners start at token boundaries instead of matching the end of an
  invalid name.
- Bracketed selector scanners reject unquoted nested openers and keep quoted and escaped brackets.
- Fence detection starts on the fence's own line instead of consuming blank lines before it, and it
  accepts carriage-return whitespace.

See the [contributor workflow](https://github.com/thedannywahl/cssdoc/blob/main/.agents/regex-patterns.md)
for pattern definitions and tests.

## License

MIT
