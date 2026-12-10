# Function: grammarkdownHighlight()

```ts
function grammarkdownHighlight(): Extension;
```

Defined in: [syntaxes/grammarkdown/codemirror/src/index.ts:229](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/codemirror/src/index.ts#L229)

Install Grammarkdown highlighting and its light/dark CodeMirror base theme.

The returned extension retokenizes when the document changes and stores decorations in the editor
state. It doesn't need a separate language parser and doesn't validate grammar productions.
Override cm-grammarkdown-* classes in the consuming editor to customize presentation.

## Returns

`Extension`

A CodeMirror 6 extension containing the decoration state field and base theme.

## Example

```ts
import { EditorView } from "@codemirror/view";
import { grammarkdownHighlight } from "@cssdoc/grammarkdown-codemirror";
new EditorView({ doc: "Name : Identifier", extensions: [grammarkdownHighlight()] });
```
