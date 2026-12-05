// @vitest-environment happy-dom

import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import CodeEditor from "../../../../.vitepress/theme/playground/components/CodeEditor.vue";
import PlaygroundConfigEditor from "../../../../.vitepress/theme/playground/components/PlaygroundConfigEditor.vue";

test("forwards edits, displays errors, and keeps the schema editor read-only", async () => {
  const wrapper = mount(PlaygroundConfigEditor, {
    props: { modelValue: '{"tags":[]}', schema: '{"type":"object"}', error: undefined },
    global: { stubs: { CodeEditor: true } },
  });
  const editors = wrapper.findAllComponents(CodeEditor);

  expect(editors).toHaveLength(2);
  expect(editors[0]?.props()).toMatchObject({ modelValue: '{"tags":[]}', lang: "json" });
  expect(editors[1]?.props()).toMatchObject({
    modelValue: '{"type":"object"}',
    lang: "json",
    readonly: true,
  });
  expect(wrapper.find(".pg__error").exists()).toBe(false);

  editors[0]?.vm.$emit("update:modelValue", "{");

  expect(wrapper.emitted("update:modelValue")).toEqual([["{"]]);

  await wrapper.setProps({ error: "Unexpected end" });

  expect(wrapper.get(".pg__error").text()).toContain("Unexpected end");
});
