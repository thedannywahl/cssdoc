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
  expect(htmlOutput.props("error")).toEqual(expect.any(String));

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

test.each([
  ["bem", "tabs--vertical", []],
  [
    "bem",
    "tabs--huge",
    expect.arrayContaining([expect.objectContaining({ rule: "unknown-modifier" })]),
  ],
  [
    "bem",
    "tabs--boxed",
    expect.arrayContaining([expect.objectContaining({ rule: "deprecated-modifier" })]),
  ],
  ["rscss", "-orientation-vertical", []],
  [
    "rscss",
    "-orientation-huge",
    expect.arrayContaining([expect.objectContaining({ rule: "unknown-modifier" })]),
  ],
  [
    "rscss",
    "-variant-boxed",
    expect.arrayContaining([expect.objectContaining({ rule: "deprecated-modifier" })]),
  ],
  ["bare", "vertical", []],
  ["bare", "huge", expect.arrayContaining([expect.objectContaining({ rule: "unknown-modifier" })])],
  [
    "bare",
    "boxed",
    expect.arrayContaining([expect.objectContaining({ rule: "deprecated-modifier" })]),
  ],
])("the %s sandbox checks %s", async (key, modifier, expected) => {
  const wrapper = mount(CssdocPlayground, {
    props: { schemaJson: "{}", presets },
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
  wrapper.getComponent(PlaygroundPresetBar).vm.$emit("select", key);
  if (key === "bare") {
    wrapper
      .getComponent(PlaygroundConfigEditor)
      .vm.$emit(
        "update:modelValue",
        presets.bare.config.replace('"unknown-modifier": "off"', '"unknown-modifier": "warn"'),
      );
  }
  await nextTick();
  const editor = wrapper.findAllComponents(CodeEditor)[1];
  const output = wrapper.getComponent(PlaygroundHtmlOutput);

  expect(output.props("diagnostics")).toEqual([]);

  const snippet = `<div class="tabs ${modifier}"></div>`;
  editor.vm.$emit("update:modelValue", presets[key].html.replace(`<!-- ${snippet} -->`, snippet));
  await nextTick();

  expect(output.props("diagnostics")).toEqual(expected);
});

test.each([
  [
    '@property --tabs-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }',
    "cssPropertiesDeclared",
    "--tabs-radius",
  ],
  [".tabs:state(loading) { opacity: 0.5; }", "states", "loading"],
  [".tabs:disabled { opacity: 0.4; }", "states", "disabled"],
  [".tabs::part(indicator) { height: 2px; }", "shadowParts", "indicator"],
])("the CSS sandbox extracts %s", async (snippet, field, name) => {
  const wrapper = mount(CssdocPlayground, {
    props: { schemaJson: "{}", presets },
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
  const editor = wrapper.findAllComponents(CodeEditor)[0];
  const output = wrapper.getComponent(PlaygroundCssOutput);
  editor.vm.$emit("update:modelValue", presets.bem.css.replace(`/* ${snippet} */`, snippet));
  await nextTick();

  const expected: unknown = expect.arrayContaining([expect.objectContaining({ name })]);

  expect(output.props("entries")).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        [field]: expected,
      }),
    ]),
  );
});

test("the CSS sandbox reports invalid assignments", async () => {
  const wrapper = mount(CssdocPlayground, {
    props: { schemaJson: "{}", presets },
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
  const editor = wrapper.findAllComponents(CodeEditor)[0];
  const output = wrapper.getComponent(PlaygroundCssOutput);
  const snippet = ".tabs { --tabs-gap: #F00; }";
  editor.vm.$emit("update:modelValue", presets.bem.css.replace(`/* ${snippet} */`, snippet));
  await nextTick();

  expect(output.props("diagnostics")).toEqual(
    expect.arrayContaining([expect.objectContaining({ rule: "invalid-property-value" })]),
  );
});

test("the interpolation preset derives a family and checks matching HTML", async () => {
  const wrapper = mount(CssdocPlayground, {
    props: { schemaJson: "{}", presets },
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
  wrapper.getComponent(PlaygroundPresetBar).vm.$emit("select", "interpolation");
  await nextTick();
  const output = wrapper.getComponent(PlaygroundCssOutput);
  const usage = wrapper.getComponent(PlaygroundHtmlOutput);

  expect(output.props("error")).toBeUndefined();
  expect(output.props("entries")).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        modifiers: [expect.objectContaining({ name: "card--size-*", pattern: true })],
      }),
    ]),
  );
  expect(usage.props("diagnostics")).toEqual([]);

  const sourceEditor = wrapper.findAllComponents(CodeEditor)[0];

  expect(sourceEditor.props("lang")).toBe("html");

  sourceEditor.vm.$emit("update:modelValue", presets.interpolation.css.replace("${size}", "small"));
  await nextTick();

  const modifiers: unknown = expect.arrayContaining([
    expect.objectContaining({ name: "card--size-small" }),
  ]);

  expect(output.props("entries")).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        modifiers,
      }),
    ]),
  );

  sourceEditor.vm.$emit("update:modelValue", presets.interpolation.css);
  await nextTick();

  const snippet = '<div class="card card--color-red">Card</div>';
  wrapper
    .findAllComponents(CodeEditor)[1]
    .vm.$emit(
      "update:modelValue",
      presets.interpolation.html.replace(`<!-- ${snippet} -->`, snippet),
    );
  await nextTick();

  expect(usage.props("diagnostics")).toEqual(
    expect.arrayContaining([expect.objectContaining({ rule: "unknown-modifier" })]),
  );
});
