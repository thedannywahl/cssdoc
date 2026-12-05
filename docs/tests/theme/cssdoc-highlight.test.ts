// @vitest-environment happy-dom

import { css } from "@codemirror/lang-css";
import { EditorState } from "@codemirror/state";
import { EditorView } from "codemirror";
import { expect, test } from "vite-plus/test";

import { cssdocHighlight } from "../../../syntaxes/cssdoc/codemirror/src/index.ts";

test("decorates CSS comments and updates decorations after edits", () => {
  const view = new EditorView({
    state: EditorState.create({
      doc: "/** @component card */\n.card { color: red; }",
      extensions: [css(), cssdocHighlight()],
    }),
    parent: document.body,
  });
  try {
    expect(view.dom.querySelector(".cm-cssdoc-tag")?.textContent).toBe("@component");
    expect(view.dom.querySelector(".cm-cssdoc-record")?.textContent).toBe("card");

    view.dispatch({
      changes: {
        from: 0,
        to: view.state.doc.length,
        insert: "/* cssdoc-disable missing-summary */",
      },
    });

    expect(view.dom.querySelector(".cm-cssdoc-tag")).toBeNull();
    expect(view.dom.querySelector(".cm-cssdoc-keyword")?.textContent).toBe("cssdoc-disable");
    expect(view.dom.querySelector(".cm-cssdoc-rule")?.textContent).toBe("missing-summary");
  } finally {
    view.destroy();
  }
});
