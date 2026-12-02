# @cssdoc/lint-core

The shared doc-comment-hygiene rules for CSS, independent of any linter. Both
[`@cssdoc/stylelint-plugin`](../../plugins/stylelint) and [`@cssdoc/eslint-plugin`](../../plugins/eslint)
call `lintCssDocs` and translate its violations into their host's diagnostics — so the checks live in
one place.

Hosts with a loaded `CssDocConfigFile` can use `lintOptionsForFile(config, path, hostOptions)` to
resolve file overrides and apply host options last before calling `lintCssDocs`.
Editors that already hold source and sibling indexes can use `lintIndexedCssDocs` with resolved
policy to retain provider diagnostics and their spans.

## Rules

| Rule                             | Fires when                                                                                                                  |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `missing-summary`                | A record has no header description.                                                                                         |
| `undocumented-surface`           | An AST-derived modifier, part, state, pseudo-element, registered custom property, or supported at-rule lacks documentation. |
| `deprecated-requires-canonical`  | A deprecated modifier has no canonical replacement (`{@link -x}`) or note.                                                  |
| `surface-not-found`              | An authored selector or at-rule surface description has no matching CSS surface.                                            |
| `duplicate-record-id`            | A record id appears more than once for the same kind.                                                                       |
| `duplicate-record-id-cross-kind` | A record id is shared across multiple kinds.                                                                                |
| `structure-unknown-selector`     | `@structure` references an unknown selector/class target.                                                                   |
| `reference-not-found`            | A `@structure` reference, membership, or affects target doesn't resolve to a record.                                        |
| `ambiguous-reference`            | An unqualified reference or relationship matches multiple records.                                                          |
| `unknown-annotation-ref`         | A `@ref` points at no local annotation.                                                                                     |
| `readonly-redefinition`          | A `@readonly` record redefines a declaration in a later rule.                                                               |
| `sealed-reset-value`             | A `@sealed` record uses disallowed reset-like keywords.                                                                     |
| `invalid-default-value`          | A registered property's default value doesn't match its syntax grammar.                                                     |
| `invalid-property-value`         | A custom-property assignment doesn't match the registered syntax grammar.                                                   |
| `invalid-fallback-value`         | A `var(--x, fallback)` fallback doesn't match the registered syntax grammar.                                                |
| `cssdoc-directive`               | An expectation matched no diagnostic, or a directive names an unknown or inapplicable rule.                                 |

## Usage

`missing-summary` is off by default; enable it with `{ rules: { "missing-summary": "warn" } }` if you
want every record to require a header description. A fix inserts a placeholder for unambiguous bare
record headers; other headers require a manual edit.

```ts
import { lintCssDocs } from "@cssdoc/lint-core";

for (const v of lintCssDocs(css, { rules: { "missing-summary": false } })) {
  console.warn(`${v.record}:${v.line} [${v.rule}] ${v.message}`);
}
```

## License

MIT
