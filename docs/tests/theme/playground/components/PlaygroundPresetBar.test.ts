// @vitest-environment happy-dom

import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundPresetBar from "../../../../.vitepress/theme/playground/components/PlaygroundPresetBar.vue";

test("marks the active preset and emits the selected key", async () => {
  const wrapper = mount(PlaygroundPresetBar, {
    props: {
      active: "bem",
      presets: {
        bem: { label: "BEM", css: "", config: "", html: "" },
        bare: { label: "Bare", css: "", config: "", html: "" },
      },
    },
  });
  const buttons = wrapper.findAll("button");

  expect(buttons.map((button) => button.text())).toEqual(["BEM", "Bare"]);
  expect(buttons[0]?.classes()).toContain("is-active");
  expect(buttons[1]?.classes()).not.toContain("is-active");

  await buttons[1]?.trigger("click");

  expect(wrapper.emitted("select")).toEqual([["bare"]]);

  await wrapper.setProps({ active: "bare" });

  expect(buttons[0]?.classes()).not.toContain("is-active");
  expect(buttons[1]?.classes()).toContain("is-active");
});
