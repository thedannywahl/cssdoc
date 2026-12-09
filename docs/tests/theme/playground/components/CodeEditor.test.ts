// @vitest-environment happy-dom

import { syntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { mount } from "@vue/test-utils";
import { EditorView } from "codemirror";
import { beforeEach, expect, test, vi } from "vite-plus/test";
import { nextTick, ref } from "vue";

import CodeEditor from "../../../../.vitepress/theme/playground/components/CodeEditor.vue";

const isDark = ref(false);
// oxlint-disable-next-line vitest/prefer-import-in-mock -- Only the theme ref is needed outside VitePress.
vi.mock("vitepress", () => ({ useData: () => ({ isDark }) }));

beforeEach(() => {
  isDark.value = false;
});

test.each([
  ["css", ".button { color: red; }", "StyleSheet"],
  ["html", "<div>hello</div>", "Document"],
  ["json", '{"name":"button"}', "JsonText"],
] as const)("loads %s syntax and follows external document updates", async (lang, text, tree) => {
  const wrapper = mount(CodeEditor, { props: { lang, modelValue: text } });
  await vi.waitFor(() => expect(wrapper.find(".cm-editor").exists()).toBe(true));
  const { element } = wrapper.get(".cm-editor");
  if (!(element instanceof HTMLElement)) throw new TypeError("Expected an editor element");
  const view = EditorView.findFromDOM(element);
  if (!view) throw new Error("Expected a CodeMirror view");

  expect(syntaxTree(view.state).topNode.name).toBe(tree);
  expect(view.state.doc.toString()).toBe(text);

  await wrapper.setProps({ modelValue: "new text" });

  expect(view.state.doc.toString()).toBe("new text");
  expect(wrapper.emitted("update:modelValue")).toBeUndefined();

  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: "edited" } });

  expect(wrapper.emitted("update:modelValue")).toEqual([["edited"]]);

  const destroy = vi.spyOn(view, "destroy");
  wrapper.unmount();

  expect(destroy).toHaveBeenCalledWith();
});

test("applies readonly mode and follows the site theme", async () => {
  isDark.value = true;
  const wrapper = mount(CodeEditor, {
    props: { lang: "json", modelValue: "{}", readonly: true },
  });
  await vi.waitFor(() => expect(wrapper.find(".cm-editor").exists()).toBe(true));
  const { element } = wrapper.get(".cm-editor");
  if (!(element instanceof HTMLElement)) throw new TypeError("Expected an editor element");
  const view = EditorView.findFromDOM(element);
  if (!view) throw new Error("Expected a CodeMirror view");

  expect(view.state.facet(EditorState.readOnly)).toBe(true);
  expect(wrapper.get(".cm-content").attributes("contenteditable")).toBe("false");

  const darkClasses = wrapper.get(".cm-editor").attributes("class");
  isDark.value = false;
  await nextTick();

  expect(wrapper.get(".cm-editor").attributes("class")).not.toBe(darkClasses);

  isDark.value = true;
  await nextTick();

  expect(wrapper.get(".cm-editor").attributes("class")).toBe(darkClasses);

  wrapper.unmount();
});

test("does not create an editor after an immediate unmount", async () => {
  const wrapper = mount(CodeEditor, { props: { lang: "css", modelValue: "" } });
  wrapper.unmount();
  await vi.dynamicImportSettled();

  expect(wrapper.find(".cm-editor").exists()).toBe(false);
});

test.each(["next", undefined, "0.20"] as const)("loads the %s CSS highlighter", async (version) => {
  const wrapper = mount(CodeEditor, {
    props: { lang: "css", modelValue: "/** @component button */\n.button {}", version },
    attachTo: document.body,
  });
  try {
    await vi.waitFor(() => expect(wrapper.find(".cm-editor").exists()).toBe(true));

    const tag = wrapper.get(".cm-cssdoc-tag").element;
    const inner = tag.querySelector("span");
    if (!inner) throw new Error("Expected a CSS syntax span inside the cssdoc tag");

    expect(tag.textContent).toBe("@component");

    const inheritsColor = [...document.styleSheets].some((sheet) =>
      [...sheet.cssRules].some(
        (rule) =>
          rule instanceof CSSStyleRule &&
          inner.matches(rule.selectorText) &&
          rule.style.color === "inherit",
      ),
    );

    expect(inheritsColor).toBe(version !== "0.20");
  } finally {
    wrapper.unmount();
  }
});
