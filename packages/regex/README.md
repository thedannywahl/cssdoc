# @cssdoc/regex

Native regular expressions and literal syntax primitives for CSS and cssdoc, with grammar metadata
and test fixtures. The parser, providers, and syntax tooling share these patterns.

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/)

## Usage

Patterns are native `RegExp` literals. Import them directly and use their `.source` and `.flags`
when composing patterns. Clone a pattern before adding a global or sticky flag so its `lastIndex`
remains independent:

```typescript
import { CSS_IDENTIFIER } from "@cssdoc/regex";

const globalIdentifier = new RegExp(CSS_IDENTIFIER.source, `${CSS_IDENTIFIER.flags}g`);
const match = CSS_IDENTIFIER.exec("button");
if (match?.groups.identifier !== undefined) console.log(match.groups.identifier);
```

Patterns with named captures expose a `NamedRegExp` contract: `.exec()` returns typed groups or
`null`, and each group can be `undefined`. Escape literal runtime input with `RegExp.escape`;
don't escape input authored as regex syntax. `RegExp.escape` requires Node 24 or a current browser.

See the [contributor workflow](https://github.com/thedannywahl/cssdoc/blob/main/.agents/regex-patterns.md)
for pattern definitions and tests.
