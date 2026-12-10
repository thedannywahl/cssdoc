# @cssdoc/codemirror

`@cssdoc/codemirror` — a CodeMirror 6 extension that highlights cssdoc doc-comment tags inside CSS
comments, the way TSDoc highlights JSDoc tags inside `/** … */` comments. It's the CodeMirror
counterpart to the TextMate grammar in `@cssdoc/tmlanguage`, using the shared provider highlights.

The extension scans CSS comment nodes in the visible syntax tree. Colours ship as a base theme and
can be overridden.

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
