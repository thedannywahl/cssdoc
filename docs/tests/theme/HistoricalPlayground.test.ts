// @vitest-environment happy-dom

import { createHash } from "node:crypto";

import * as core018 from "@cssdoc/core-018";
import * as core019 from "@cssdoc/core-019";
import * as core020 from "@cssdoc/core-020";
import * as providers018 from "@cssdoc/providers-018";
import * as providers020 from "@cssdoc/providers-020";
import { mount } from "@vue/test-utils";
import { expect, test, vi } from "vite-plus/test";
import { nextTick } from "vue";

import { historicalPresets } from "../../.vitepress/theme/historical-presets.ts";
import { runtime as runtime018 } from "../../.vitepress/theme/historical-runtime-018.ts";
import { runtime as runtime020 } from "../../.vitepress/theme/historical-runtime-020.ts";
import HistoricalPlaygroundEntry from "../../.vitepress/theme/HistoricalPlaygroundEntry.vue";
import CodeEditor from "../../.vitepress/theme/playground/components/CodeEditor.vue";
import PlaygroundConfigEditor from "../../.vitepress/theme/playground/components/PlaygroundConfigEditor.vue";
import { presets as next } from "../../.vitepress/theme/playground/model/presets.ts";
import Playground018 from "../../.vitepress/theme/Playground018.vue";
import Playground019 from "../../.vitepress/theme/Playground019.vue";
import Playground020 from "../../.vitepress/theme/Playground020.vue";
import { docsVersions } from "../../.vitepress/versions/versions.ts";
import { parseCssDocs as parse019 } from "../../archive/0.19/snapshot/runtime.js";

const presets018 = historicalPresets("0.18");
const presets019 = historicalPresets("0.19");
const presets020 = historicalPresets("0.20");

test("historical presets reject missing registry entries and files", () => {
  expect(() => historicalPresets("missing")).toThrow("Missing examples");
  const entry = docsVersions.versions["0.18"];
  const original = entry.examples;
  try {
    entry.examples = "archive/missing/examples";
    expect(() => historicalPresets("0.18")).toThrow("Missing 0.18 playground example: tabs.css");
  } finally {
    entry.examples = original;
  }
});

test.each([
  ["next", next, "f8f51c71d7befd54c80513abd89ecbb72984f42802b9e417119424b71a465f1d"],
  ["0.18", presets018, "340aad43672e063cdf177e20722cdb3a7a9c2e2b2f468e181d8d40caef29b29f"],
  ["0.20", presets020, "8fa7ee78e856f49a323245a7aae6d9e9b0d183c0f85205bbf0737a831b7582b8"],
])("%s presets preserve their complete example bytes", (_version, presets, hash) => {
  expect(createHash("sha256").update(JSON.stringify(presets)).digest("hex")).toBe(hash);
});

test("historical runtime functions come from their own release", () => {
  expect(runtime018.toMermaid).toBe(core018.toMermaid);
  expect(runtime020.toMermaid).toBe(core020.toMermaid);
  expect(runtime018.mdnUrlForType).toBe(providers018.mdnUrlForType);
  expect(runtime020.mdnUrlForType).toBe(providers020.mdnUrlForType);
  expect(parse019(presets019.bem.css)).toEqual(core019.parseCssDocs(presets019.bem.css));
});

test("historical entries forward the release's diagram and property renderers", () => {
  const entry = core018.parseCssDocs(presets018.bem.css)[0];
  const toMermaid = vi.fn<typeof core018.toMermaid>(core018.toMermaid);
  const mdnUrlForType = vi.fn<typeof providers018.mdnUrlForType>(providers018.mdnUrlForType);
  const wrapper = mount(HistoricalPlaygroundEntry, {
    props: { entry, toMermaid, mdnUrlForType, assignedValues: { "--tabs-gap": "2rem" } },
    global: { stubs: { "vitepress-mermaid": true } },
  });
  expect(toMermaid).toHaveBeenCalledWith(entry.structure);
  expect(mdnUrlForType).toHaveBeenCalledWith(expect.any(String));
  expect(wrapper.text()).toContain("resolved: 2rem");
});

test.each([
  ["0.18", Playground018, presets018],
  ["0.19", Playground019, presets019],
  ["0.20", Playground020, presets020],
] as const)(
  "%s renders and updates its historical playground",
  async (version, component, presets) => {
    const wrapper = mount(component, {
      props: { schemaJson: '{"title":"custom"}', presets },
      global: { stubs: { CodeEditor: true, "vitepress-mermaid": true } },
    });
    const editor = wrapper.findAllComponents(CodeEditor);
    expect(editor[0]?.props("modelValue")).toBe(presets.bem.config);
    expect(editor[1]?.props("modelValue")).toBe('{"title":"custom"}');
    expect(editor[2]?.props("version")).toBe(version);
    expect(editor[2]?.props("modelValue")).toBe(presets.bem.css);
    expect(wrapper.text()).toContain("Modifiers");
    expect(wrapper.text()).toContain("Custom properties");
    expect(wrapper.text()).toContain("References");

    wrapper.getComponent(PlaygroundConfigEditor).vm.$emit("update:modelValue", "{");
    await nextTick();
    expect(wrapper.text()).toContain("Invalid JSON");

    editor[2]?.vm.$emit("update:modelValue", ".tabs {");
    await nextTick();
    expect(wrapper.find(".pg__error").exists()).toBe(true);

    await wrapper.findAll(".pg__preset")[2].trigger("click");
    expect(editor[2]?.props("modelValue")).toBe(presets.bare.css);
    expect(editor[3]?.props("modelValue")).toBe(presets.bare.html);
    expect(editor[0]?.props("modelValue")).toBe(presets.bare.config);
    expect(wrapper.find(".pg__preset.is-active").text()).toBe("bare");

    const replacement = { ...presets, bare: { ...presets.bare, css: ".replacement {}" } };
    await wrapper.setProps({ presets: replacement });
    await wrapper.findAll(".pg__preset")[2].trigger("click");
    expect(editor[2]?.props("modelValue")).toBe(".replacement {}");
  },
);
