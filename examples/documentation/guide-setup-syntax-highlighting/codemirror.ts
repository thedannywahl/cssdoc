import { css } from "@codemirror/lang-css";
import { cssdocHighlight } from "@cssdoc/codemirror";
import { EditorView, basicSetup } from "codemirror";

new EditorView({
  extensions: [basicSetup, css(), cssdocHighlight()],
  parent: document.body,
});
