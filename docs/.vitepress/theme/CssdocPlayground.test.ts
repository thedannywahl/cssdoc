// @vitest-environment happy-dom

import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";
import { nextTick } from "vue";

import CodeEditor from "./CodeEditor.vue";
import CssdocPlayground from "./CssdocPlayground.vue";
import PlaygroundConfigEditor from "./PlaygroundConfigEditor.vue";
import PlaygroundCssOutput from "./PlaygroundCssOutput.vue";
import PlaygroundHtmlOutput from "./PlaygroundHtmlOutput.vue";
import PlaygroundPresetBar from "./PlaygroundPresetBar.vue";
import { presets } from "./presets.ts";

test("updates parsed output and diagnostics as the editors and preset change", async () => {
  const wrapper = mount(CssdocPlayground, {
    global: {
      stubs: {
        CodeEditor: true,
        PlaygroundConfigEditor: true,
        PlaygroundCssOutput: true,
        PlaygroundHtmlOutput: true,
        PlaygroundPresetBar: true,
      },
    },
  });
  const configEditor = wrapper.getComponent(PlaygroundConfigEditor);
  const presetBar = wrapper.getComponent(PlaygroundPresetBar);
  const cssOutput = wrapper.getComponent(PlaygroundCssOutput);
  const htmlOutput = wrapper.getComponent(PlaygroundHtmlOutput);
  const editors = wrapper.findAllComponents(CodeEditor);
  expect(presetBar.props("active")).toBe("bem");
  expect(presets.bem.css).toContain("@component tabs");
  expect(cssOutput.props("error")).toBeUndefined();
  expect(cssOutput.props("entries")).not.toEqual([]);
  expect(editors[0]?.props("modelValue")).toBe(presets.bem.css);
  expect(editors[1]?.props("modelValue")).toBe(presets.bem.html);

  configEditor.vm.$emit("update:modelValue", "{");
  await nextTick();
  expect(configEditor.props("error")).toContain("offset");
  configEditor.vm.$emit("update:modelValue", "{}");
  editors[0]?.vm.$emit("update:modelValue", "/** @component button */\n.button { --size: 2rem; }");
  editors[1]?.vm.$emit("update:modelValue", '<div class="button button--missing"></div>');
  await nextTick();
  expect(configEditor.props("error")).toBeUndefined();
  expect(cssOutput.props("entries")).toEqual([expect.objectContaining({ name: "button" })]);
  expect(cssOutput.props("assignedValues")).toEqual({ "--size": "2rem" });
  expect(htmlOutput.props("bases")).toEqual(["button"]);
  expect(htmlOutput.props("diagnostics")).toEqual(
    expect.arrayContaining([expect.objectContaining({ rule: "unknown-modifier" })]),
  );

  editors[0]?.vm.$emit("update:modelValue", ".button {");
  await nextTick();
  expect(cssOutput.props("error")).toEqual(expect.any(String));
  expect(cssOutput.props("entries")).toEqual([]);
  expect(cssOutput.props("assignedValues")).toEqual({});
  expect(htmlOutput.props("bases")).toEqual([]);

  presetBar.vm.$emit("select", "bare");
  await nextTick();
  expect(presetBar.props("active")).toBe("bare");
  expect(editors[0]?.props("modelValue")).toBe(presets.bare.css);
  expect(editors[1]?.props("modelValue")).toBe(presets.bare.html);
  expect(configEditor.props("modelValue")).toBe(presets.bare.config);
  expect(cssOutput.props("error")).toBeUndefined();
});
