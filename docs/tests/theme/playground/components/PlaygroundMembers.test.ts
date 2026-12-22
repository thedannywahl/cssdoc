// @vitest-environment happy-dom

import { parseCssDocs } from "@cssdoc/core";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundMembers from "../../../../.vitepress/theme/playground/components/PlaygroundMembers.vue";

test("groups populated member facets and presents modifier metadata", async () => {
  const entry = parseCssDocs("/** @component button */\n.button {}")[0];
  if (entry === undefined) throw new Error("Expected a button entry");

  const wrapper = mount(PlaygroundMembers, { props: { entry } });

  expect(wrapper.findAll(".pg__facet")).toHaveLength(0);

  await wrapper.setProps({
    entry: {
      ...entry,
      modifiers: [
        { name: "button--busy", prop: "busy", description: "Working" },
        { name: "button--color-red", prop: "color", value: "red", deprecated: {} },
        { name: "button--old", prop: "old", deprecated: { canonical: "button--new" } },
      ],
      parts: [{ name: "label", description: "The label" }],
      shadowParts: [{ name: "indicator", description: "The indicator" }],
      states: [{ name: "open", kind: "custom", description: "Open state" }],
      slots: [{ name: "icon", description: "An icon" }],
    },
  });

  const facets = wrapper.findAll(".pg__facet");

  expect(facets.map((facet) => facet.get("h5").text())).toEqual([
    "Modifiers",
    "Parts",
    "Shadow parts",
    "States",
    "Slots",
  ]);

  const modifiers = facets[0]?.findAll(".pg__member");

  expect(modifiers?.map((row) => row.get(".pg__pill").text())).toEqual([
    "busy",
    "color=red",
    "old",
  ]);
  expect(modifiers?.[0]?.get(".pg__desc").text()).toBe("Working");
  expect(modifiers?.[0]?.find(".pg__badge").exists()).toBe(false);
  expect(modifiers?.[1]?.get(".pg__badge").text()).toBe("deprecated");
  expect(modifiers?.[2]?.get(".pg__badge").text()).toBe("deprecated → button--new");
  expect(facets.slice(1).map((facet) => facet.get(".pg__member code").text())).toEqual([
    "label",
    "indicator",
    "open",
    "icon",
  ]);
  expect(facets.slice(1).map((facet) => facet.get(".pg__desc").text())).toEqual([
    "The label",
    "The indicator",
    "Open state",
    "An icon",
  ]);
});

test("renders historical entries without shadow-part data", () => {
  const entry = parseCssDocs("/** @component button */\n.button {}")[0];
  if (entry === undefined) throw new Error("Expected a button entry");

  const wrapper = mount(PlaygroundMembers, {
    props: { entry: { ...entry, shadowParts: undefined, parts: [{ name: "label" }] } },
  });

  expect(wrapper.findAll(".pg__facet").map((facet) => facet.get("h5").text())).toEqual(["Parts"]);
});
