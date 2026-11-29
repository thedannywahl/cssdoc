# @cssdoc/spec

The canonical cssdoc tag vocabulary — the single source of truth for the doc-comment tags, shared by
the parser and every syntax grammar. Zero dependencies, data only.

Each tag carries its name, syntactic `kind` (`record` / `block` / `modifier` / `inline`), any
`aliasFor` target, whether it `allowMultiple`, whether inline syntax is `headerOnly`, its `recordKind`
(for record tags), and its `argument` shape (for `@modifier`, `@part`/`@slot`, and `@cssproperty`).

```ts
import { CSSDOC_TAGS, cssdocTagNamesByKind, cssdocTagNamesByArgument } from "@cssdoc/spec";

cssdocTagNamesByKind("inline"); // ["link", "private", "inheritDoc", "as", "replacement", "restricted", "syntax", "initial", "inherits", "profile", "for", "label"]
cssdocTagNamesByArgument("custom-property"); // ["cssproperty", "property"]
```

Header metadata scanning also accepts scoped forms of `@interaction`, `@global`, `@deprecated`, and
`@alias`, whose block-tag definitions remain unchanged.

## Consumers

- [`@cssdoc/core`](../core) seeds its parser's tag-definition registry from `CSSDOC_TAGS`.
- [`@cssdoc/tmlanguage`](../../syntaxes/cssdoc/tmlanguage) generates its TextMate grammar from it.
- [`@cssdoc/codemirror`](../../syntaxes/cssdoc/codemirror) builds its highlighter's matcher from it.

Add or change a tag here, and the parser and both grammars follow.
