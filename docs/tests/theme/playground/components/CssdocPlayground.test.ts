// @vitest-environment happy-dom

import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";
import { nextTick } from "vue";

import CodeEditor from "../../../../.vitepress/theme/playground/components/CodeEditor.vue";
import CssdocPlayground from "../../../../.vitepress/theme/playground/components/CssdocPlayground.vue";
import PlaygroundConfigEditor from "../../../../.vitepress/theme/playground/components/PlaygroundConfigEditor.vue";
import PlaygroundCssOutput from "../../../../.vitepress/theme/playground/components/PlaygroundCssOutput.vue";
import PlaygroundHtmlOutput from "../../../../.vitepress/theme/playground/components/PlaygroundHtmlOutput.vue";
import PlaygroundPresetBar from "../../../../.vitepress/theme/playground/components/PlaygroundPresetBar.vue";
import { presets } from "../../../../.vitepress/theme/playground/model/presets.ts";

test("updates parsed output and diagnostics as the editors and preset change", async () => {
  const wrapper = mount(CssdocPlayground, {
    props: { schemaJson: '{"title":"test schema"}', presets },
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

  expect(configEditor.props("schema")).toBe('{"title":"test schema"}');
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

test("accepts a custom preset without a built-in BEM example", () => {
  const custom = {
    custom: {
      label: "Custom",
      css: "/** @component widget */\n.widget {}",
      html: '<div class="widget"></div>',
      config: "{}",
    },
  };
  const wrapper = mount(CssdocPlayground, {
    props: { schemaJson: "custom schema", presets: custom },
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

  expect(wrapper.getComponent(PlaygroundPresetBar).props("active")).toBe("custom");
  expect(wrapper.getComponent(PlaygroundConfigEditor).props("schema")).toBe("custom schema");
  expect(wrapper.getComponent(PlaygroundCssOutput).props("entries")).toEqual([
    expect.objectContaining({ name: "widget" }),
  ]);
});

test("applies the current ruleOptions.structureIgnore setting", async () => {
  const custom = {
    custom: {
      label: "Custom",
      css: "/** @component card\n * @structure\n * .card { .external {} }\n */\n.card {}",
      html: "",
      config: '{"ruleOptions":{"structureIgnore":["external"]}}',
    },
  };
  const wrapper = mount(CssdocPlayground, {
    props: { schemaJson: "{}", presets: custom },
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
  const output = wrapper.getComponent(PlaygroundCssOutput);

  expect(output.props("diagnostics")).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ rule: "structure-unknown-selector" })]),
  );

  wrapper.getComponent(PlaygroundConfigEditor).vm.$emit("update:modelValue", "{}");
  await nextTick();

  expect(output.props("diagnostics")).toEqual(
    expect.arrayContaining([expect.objectContaining({ rule: "structure-unknown-selector" })]),
  );
});
