// @vitest-environment happy-dom

import type { CssPropertyDeclared } from "@cssdoc/core";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundDeclaredProperty from "../../../../.vitepress/theme/playground/components/PlaygroundDeclaredProperty.vue";

test("renders syntax, prose, initial value, and a distinct assigned value", () => {
  const property: CssPropertyDeclared = {
    name: "--button-size",
    syntax: "<length>",
    initialValue: "1rem",
    description: "See **size**.",
  };
  const wrapper = mount(PlaygroundDeclaredProperty, {
    props: { property, assignedValue: "2rem" },
  });

  expect(wrapper.get("code").text()).toBe("--button-size");
  expect(wrapper.text()).toContain("<length>");
  expect(wrapper.text()).toContain("initial 1rem");
  expect(wrapper.get(".pg__pill--resolved").text()).toBe("last assignment: 2rem");
  expect(wrapper.get(".pg__desc strong").text()).toBe("size");
});

test("omits a resolved value when it matches the trimmed initial value or is empty", async () => {
  const property: CssPropertyDeclared = { name: "--gap", initialValue: " 1rem " };
  const wrapper = mount(PlaygroundDeclaredProperty, {
    props: { property, assignedValue: "1rem" },
  });

  expect(wrapper.find(".pg__pill--resolved").exists()).toBe(false);
  expect(wrapper.find(".pg__desc").exists()).toBe(false);

  await wrapper.setProps({ assignedValue: "" });

  expect(wrapper.find(".pg__pill--resolved").exists()).toBe(false);

  await wrapper.setProps({ assignedValue: "3rem" });

  expect(wrapper.get(".pg__pill--resolved").text()).toBe("last assignment: 3rem");
});

test("renders historical default values", () => {
  const wrapper = mount(PlaygroundDeclaredProperty, {
    props: { property: { name: "--gap", defaultValue: "1rem" }, assignedValue: "1rem" },
  });

  expect(wrapper.text()).toContain("default 1rem");
  expect(wrapper.find(".pg__pill--resolved").exists()).toBe(false);
});
