// @vitest-environment happy-dom

import { parseCssDocs } from "@cssdoc/core";
import type { Diagnostic } from "@cssdoc/providers";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundCssOutput from "../../../../.vitepress/theme/playground/components/PlaygroundCssOutput.vue";

test("shows clean, error, and diagnostic states without overlapping success messages", async () => {
  const wrapper = mount(PlaygroundCssOutput, {
    props: { entries: [], assignedValues: {}, diagnostics: [], error: undefined },
  });

  expect(wrapper.get(".pg__ok").text()).toContain("No lint issues");

  await wrapper.setProps({ error: "Could not parse CSS" });

  expect(wrapper.get(".pg__error").text()).toContain("Could not parse CSS");
  expect(wrapper.find(".pg__ok").exists()).toBe(false);

  const diagnostic: Diagnostic = {
    aspect: "modifier",
    rule: "unknown-modifier",
    message: "Unknown modifier",
    severity: "warning",
  };
  await wrapper.setProps({ error: undefined, diagnostics: [diagnostic] });

  expect(wrapper.find(".pg__error").exists()).toBe(false);
  expect(wrapper.find(".pg__ok").exists()).toBe(false);
  expect(wrapper.get(".pg__diag--warning").text()).toContain("unknown-modifier Unknown modifier");
});

test("passes each documented entry and assigned values to its renderer", () => {
  const entries = parseCssDocs("/** @component button */\n.button { color: red; }");

  expect(entries).toHaveLength(1);

  const assignedValues = { "--button-color": "red" };
  const wrapper = mount(PlaygroundCssOutput, {
    props: { entries, assignedValues, diagnostics: [], error: undefined },
    global: { stubs: { PlaygroundEntry: true } },
  });

  const entry = wrapper.getComponent({ name: "PlaygroundEntry" });

  expect(entry.props("entry")).toEqual(entries[0]);
  expect(entry.props("assignedValues")).toEqual(assignedValues);

  const snapshot: unknown = JSON.parse(wrapper.get("details code").text());

  expect(snapshot).toEqual(
    expect.objectContaining({
      modelSchemaVersion: "1.1.0",
      entries: [expect.objectContaining({ name: "button" })],
    }),
  );
});
