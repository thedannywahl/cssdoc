// @vitest-environment happy-dom

import { flushPromises, mount } from "@vue/test-utils";
import { expect, test, vi } from "vite-plus/test";

import defaultSchema from "../../../packages/config/cssdoc.schema.json?raw";
import CodeEditor from "../../.vitepress/theme/playground/components/CodeEditor.vue";
import { presets as defaultPresets } from "../../.vitepress/theme/playground/model/presets.ts";
import PlaygroundInputsNext from "../../.vitepress/theme/playground/runtime/PlaygroundInputsNext.vue";
import VersionedPlayground from "../../.vitepress/theme/VersionedPlayground.vue";
import { siteDocsVersions as docsVersions } from "../../.vitepress/versions/versions.ts";

test("the workspace playground uses default schema and presets when inputs are omitted", () => {
  const playground = { template: "<div />", props: ["schemaJson", "presets"] };
  const wrapper = mount(PlaygroundInputsNext, { props: { playground } });

  expect(wrapper.findComponent(playground).props()).toEqual({
    schemaJson: defaultSchema,
    presets: defaultPresets,
  });

  wrapper.unmount();
});

test("switches the pinned runtime and forwards custom inputs", async () => {
  await Promise.all([
    import("../../.vitepress/theme/PlaygroundInputs020.vue"),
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
    props: { version: "0.20", schema: "custom schema", presets },
    global: { stubs: { CodeEditor: true, "vitepress-mermaid": true } },
  });
  await flushPromises();
  await vi.waitFor(() => expect(wrapper.findAllComponents(CodeEditor)).toHaveLength(4), {
    timeout: 10_000,
  });

  expect(wrapper.text()).toContain("0.20.1");
  expect(wrapper.findAllComponents(CodeEditor)[1].props("modelValue")).toBe("custom schema");
  expect(wrapper.findAllComponents(CodeEditor)[2].props("version")).toBe("0.20");
  expect(wrapper.text()).toContain(".widget");

  docsVersions.versions["2.0.0"] = {
    release: "2.0.0-alpha.1",
    label: "2.0.0 (next)",
  };
  const previousNext = docsVersions.next;
  docsVersions.next = "2.0.0";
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
    docsVersions.next = previousNext;
    wrapper.unmount();
  }
}, 20_000);

test("reports a missing release bundle instead of falling back to another runtime", () => {
  docsVersions.versions["2.0.0"] = {
    release: "2.0.0",
    label: "2.0.0",
  };
  try {
    expect(() => mount(VersionedPlayground, { props: { version: "2.0.0" } })).toThrow(
      "Missing playground runtime: releases/2.0.0/playground/dist/playground.js",
    );
  } finally {
    delete docsVersions.versions["2.0.0"];
  }
});

test("reports an unknown playground version", () => {
  expect(() => mount(VersionedPlayground, { props: { version: "unknown" } })).toThrow(
    "Unknown playground version: unknown",
  );
});

test("defaults to the active preview when no version is provided", async () => {
  docsVersions.versions["2.0.0"] = { release: "2.0.0-beta.1", label: "Preview" };
  const previousNext = docsVersions.next;
  docsVersions.next = "2.0.0";
  try {
    const wrapper = mount(VersionedPlayground, {
      global: { stubs: { CodeEditor: true, "vitepress-mermaid": true } },
    });

    await flushPromises();

    expect(wrapper.text()).toContain("Playground runtime: 2.0.0-beta.1");

    wrapper.unmount();
  } finally {
    delete docsVersions.versions["2.0.0"];
    docsVersions.next = previousNext;
  }
});

test("defaults to the latest release when there is no active preview", async () => {
  const previousNext = docsVersions.next;
  docsVersions.next = undefined;
  try {
    const wrapper = mount(VersionedPlayground, {
      global: { stubs: { CodeEditor: true, "vitepress-mermaid": true } },
    });
    await flushPromises();

    expect(wrapper.text()).toContain(
      `Playground runtime: ${docsVersions.versions[docsVersions.latest].release}`,
    );

    wrapper.unmount();
  } finally {
    docsVersions.next = previousNext;
  }
});

test("a current-line patch release without a bundle keeps the pinned runtime", async () => {
  const { default: PlaygroundInputs020 } =
    await import("../../.vitepress/theme/PlaygroundInputs020.vue");
  const entry = docsVersions.versions["0.20"];
  const { release } = entry;
  entry.release = "0.20.99";
  try {
    const wrapper = mount(VersionedPlayground, {
      props: { version: "0.20" },
      global: { stubs: { CodeEditor: true, "vitepress-mermaid": true } },
    });
    await flushPromises();
    await vi.waitFor(() => expect(wrapper.findComponent(PlaygroundInputs020).exists()).toBe(true), {
      timeout: 10_000,
    });

    expect(wrapper.text()).toContain("Playground runtime: 0.20.99");

    wrapper.unmount();
  } finally {
    entry.release = release;
  }
}, 20_000);
