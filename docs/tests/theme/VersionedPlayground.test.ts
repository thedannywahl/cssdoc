// @vitest-environment happy-dom

import { flushPromises, mount } from "@vue/test-utils";
import { expect, test, vi } from "vite-plus/test";

import CodeEditor from "../../.vitepress/theme/playground/components/CodeEditor.vue";
import VersionedPlayground from "../../.vitepress/theme/VersionedPlayground.vue";
import { docsVersions } from "../../.vitepress/versions/versions.ts";

test("switches the pinned runtime and forwards custom inputs", async () => {
  await Promise.all([
    import("../../.vitepress/theme/PlaygroundInputs018.vue"),
    import("../../.vitepress/theme/PlaygroundInputs019.vue"),
    import("../../.vitepress/theme/PlaygroundInputs020.vue"),
    import("../../.vitepress/theme/Playground018.vue"),
    import("../../.vitepress/theme/Playground019.vue"),
    import("../../.vitepress/theme/Playground020.vue"),
    import("../../.vitepress/theme/playground/runtime/WorkspacePlayground.vue"),
    import("../../.vitepress/theme/playground/runtime/PlaygroundInputsNext.vue"),
    import("../../.vitepress/theme/playground/components/CssdocPlayground.vue"),
  ]);
  const presets = {
    custom: {
      label: "Custom",
      config: "{}",
      css: "/** @component widget */\n.widget {}",
      html: '<div class="widget"></div>',
    },
  };
  const wrapper = mount(VersionedPlayground, {
    props: { version: "0.18", schema: "custom schema", presets },
    global: { stubs: { CodeEditor: true, "vitepress-mermaid": true } },
  });
  await flushPromises();
  await vi.waitFor(() => expect(wrapper.findAllComponents(CodeEditor)).toHaveLength(4), {
    timeout: 10_000,
  });
  expect(wrapper.text()).toContain("0.18.1");
  expect(wrapper.findAllComponents(CodeEditor)[1].props("modelValue")).toBe("custom schema");
  expect(wrapper.findAllComponents(CodeEditor)[2].props("version")).toBe("0.18");
  expect(wrapper.text()).toContain(".widget");

  await wrapper.setProps({ version: "0.19" });
  await vi.waitFor(() => {
    expect(wrapper.text()).toContain("0.19.0");
    expect(wrapper.findAllComponents(CodeEditor)[2]?.props("version")).toBe("0.19");
  });
  expect(wrapper.findAllComponents(CodeEditor)[1].props("modelValue")).toBe("custom schema");
  expect(wrapper.text()).toContain(".widget");

  await wrapper.setProps({ version: "0.20" });
  await flushPromises();
  await vi.waitFor(
    () => {
      expect(wrapper.findAllComponents(CodeEditor)[2]?.props("version")).toBe("0.20");
    },
    { timeout: 10_000 },
  );
  expect(wrapper.text()).toContain("0.20.1");
  expect(wrapper.findAllComponents(CodeEditor)[1].props("modelValue")).toBe("custom schema");
  expect(wrapper.findAllComponents(CodeEditor)[2].props("version")).toBe("0.20");
  expect(wrapper.text()).toContain(".widget");
  docsVersions.versions["2.0.0"] = {
    release: "2.0.0-alpha.1",
    path: "src",
    label: "2.0.0 (next)",
    runtime: "workspace",
  };
  try {
    await wrapper.setProps({ version: "2.0.0" });
    await vi.waitFor(
      () => {
        expect(wrapper.text()).toContain("2.0.0-alpha.1");
        expect(wrapper.findAllComponents(CodeEditor)).toHaveLength(4);
        expect(wrapper.findAllComponents(CodeEditor)[2].props("version")).toBeUndefined();
      },
      { timeout: 10_000 },
    );
    expect(wrapper.findAllComponents(CodeEditor)[1].props("modelValue")).toBe("custom schema");
    expect(wrapper.text()).toContain(".widget");
  } finally {
    delete docsVersions.versions["2.0.0"];
    wrapper.unmount();
  }
}, 20_000);
