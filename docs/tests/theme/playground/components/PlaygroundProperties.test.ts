// @vitest-environment happy-dom

import { parseCssDocs } from "@cssdoc/core";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundDeclaredProperty from "../../../../.vitepress/theme/playground/components/PlaygroundDeclaredProperty.vue";
import PlaygroundProperties from "../../../../.vitepress/theme/playground/components/PlaygroundProperties.vue";

test("renders declared and consumed properties only when present", async () => {
  const entry = parseCssDocs("/** @component button */\n.button {}")[0];
  if (entry === undefined) throw new Error("Expected a button entry");
  const assignedValues = { "--size": "2rem" };
  const wrapper = mount(PlaygroundProperties, { props: { entry, assignedValues } });

  expect(wrapper.findAll(".pg__facet")).toHaveLength(0);

  await wrapper.setProps({
    entry: {
      ...entry,
      cssPropertiesDeclared: [{ name: "--size", initialValue: "1rem" }, { name: "--color" }],
      cssPropertiesConsumed: [{ name: "--theme" }, { name: "--spacing" }],
    },
  });

  expect(wrapper.findAll(".pg__facet-label").map((label) => label.text())).toEqual([
    "Custom properties",
    "Consumes",
  ]);

  const properties = wrapper.findAllComponents(PlaygroundDeclaredProperty);

  expect(properties).toHaveLength(2);
  expect(properties[0]?.props("assignedValue")).toBe("2rem");
  expect(properties[1]?.props("assignedValue")).toBeUndefined();
  expect(
    wrapper
      .findAll(".pg__facet")[1]
      ?.findAll("code")
      .map((code) => code.text()),
  ).toEqual(["--theme", "--spacing"]);

  await wrapper.setProps({
    entry: { ...entry, cssPropertiesConsumed: [{ name: "--theme" }] },
  });

  expect(wrapper.findAll(".pg__facet-label").map((label) => label.text())).toEqual(["Consumes"]);
});
