# @cssdoc/codemirror

`@cssdoc/codemirror` — a CodeMirror 6 extension that highlights cssdoc doc-comment tags inside CSS
comments, the way TSDoc highlights JSDoc tags inside `/** … */` comments. It's the CodeMirror
counterpart to the TextMate grammar in `@cssdoc/tmlanguage`, sharing the same tag vocabulary and
regex patterns from `@cssdoc/regex`.

The extension scans CSS comment nodes in the visible syntax tree. Colours ship as a base theme and
can be overridden.

Uses tier-organized regex patterns from `@cssdoc/regex` for consistency and maintainability.

## Example

```ts
import { cssdocHighlight } from "@cssdoc/codemirror";
import { css } from "@codemirror/lang-css";
import { EditorView } from "@codemirror/view";

new EditorView({ extensions: [css(), cssdocHighlight()], parent: document.body });
```

## Interfaces

- [CssdocToken](interfaces/CssdocToken.md)

## Type Aliases

- [CssdocTokenType](type-aliases/CssdocTokenType.md)

## Functions

- [cssdocHighlight](functions/cssdocHighlight.md)
- [tokenizeComment](functions/tokenizeComment.md)
