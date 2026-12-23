// @vitest-environment happy-dom

import type { Diagnostic } from "@cssdoc/providers";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundHtmlOutput from "../../../../.vitepress/theme/playground/components/PlaygroundHtmlOutput.vue";

test("switches between a clean result and referenced bases with findings", async () => {
  const wrapper = mount(PlaygroundHtmlOutput, { props: { bases: [], diagnostics: [] } });

  expect(wrapper.get(".pg__ok").text()).toContain("No usage findings");
  expect(wrapper.find(".pg__meta").exists()).toBe(false);

  const diagnostic: Diagnostic = {
    aspect: "modifier",
    rule: "unknown-modifier",
    message: "Unknown modifier",
    severity: "warning",
  };
  await wrapper.setProps({ bases: ["button", "card"], diagnostics: [diagnostic] });

  expect(wrapper.findAll(".pg__meta code").map((base) => base.text())).toEqual([
    ".button",
    ".card",
  ]);
  expect(wrapper.find(".pg__ok").exists()).toBe(false);
  expect(wrapper.get(".pg__diag--warning").text()).toContain("unknown-modifier");
  expect(wrapper.get(".pg__diag").text()).toContain("Unknown modifier");

  await wrapper.setProps({ bases: [], diagnostics: [], error: "Could not parse CSS" });

  expect(wrapper.get(".pg__error").text()).toContain("Could not parse CSS");
  expect(wrapper.find(".pg__ok").exists()).toBe(false);
});
