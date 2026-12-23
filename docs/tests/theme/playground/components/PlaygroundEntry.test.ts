// @vitest-environment happy-dom

import { parseCssDocs } from "@cssdoc/core";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundEntry from "../../../../.vitepress/theme/playground/components/PlaygroundEntry.vue";
import PlaygroundEntryFacets from "../../../../.vitepress/theme/playground/components/PlaygroundEntryFacets.vue";
import PlaygroundEntryIntro from "../../../../.vitepress/theme/playground/components/PlaygroundEntryIntro.vue";
import PlaygroundEntryStructure from "../../../../.vitepress/theme/playground/components/PlaygroundEntryStructure.vue";

test("passes the entry and assigned values to its three sections", () => {
  const entry = parseCssDocs("/** @component button */\n.button {}")[0];
  if (entry === undefined) throw new Error("Expected a button entry");
  const assignedValues = { "--size": "2rem" };
  const wrapper = mount(PlaygroundEntry, {
    props: { entry, assignedValues },
    global: {
      stubs: {
        PlaygroundEntryFacets: true,
        PlaygroundEntryIntro: true,
        PlaygroundEntryStructure: true,
      },
    },
  });

  expect(wrapper.getComponent(PlaygroundEntryIntro).props("entry")).toEqual(entry);
  expect(wrapper.getComponent(PlaygroundEntryStructure).props("entry")).toEqual(entry);
  expect(wrapper.getComponent(PlaygroundEntryFacets).props()).toMatchObject({
    entry,
    assignedValues,
  });
});

test("renders a current entry without a base class and with current modifier effects", () => {
  const entry = parseCssDocs("/** @component button */\n.button {}")[0];
  if (entry === undefined) throw new Error("Expected a button entry");

  const wrapper = mount(PlaygroundEntry, {
    props: {
      entry: {
        ...entry,
        className: undefined,
        modifiers: [{ name: "button--busy", prop: "busy", affects: [{ target: "label" }] }],
      },
      assignedValues: {},
    },
  });

  expect(wrapper.get(".pg__cls").text()).toBe("");
  expect(wrapper.get(".pg__facet .pg__member code").text()).toBe("button--busy");

  wrapper.unmount();
});
