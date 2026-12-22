// @vitest-environment happy-dom

import { parseCssDocs } from "@cssdoc/core";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundEntryFacets from "../../../../.vitepress/theme/playground/components/PlaygroundEntryFacets.vue";
import PlaygroundMembers from "../../../../.vitepress/theme/playground/components/PlaygroundMembers.vue";
import PlaygroundProperties from "../../../../.vitepress/theme/playground/components/PlaygroundProperties.vue";

test("renders optional accessibility and examples and forwards the entry to child facets", async () => {
  const entry = parseCssDocs("/** @component button */\n.button {}")[0];
  if (entry === undefined) throw new Error("Expected a button entry");
  const assignedValues = { "--size": "2rem" };
  const wrapper = mount(PlaygroundEntryFacets, {
    props: { entry, assignedValues },
    global: { stubs: { PlaygroundMembers: true, PlaygroundProperties: true } },
  });

  expect(wrapper.find(".pg__a11y").exists()).toBe(false);
  expect(wrapper.find(".pg__example").exists()).toBe(false);

  const documented = {
    ...entry,
    accessibility: "Use **keyboard** controls.",
    examples: ["**Example**", "Another example with <script>alert(1)</script>"],
  };
  await wrapper.setProps({ entry: documented });

  expect(wrapper.get(".pg__a11y strong").text()).toBe("keyboard");
  expect(wrapper.findAll(".pg__example")).toHaveLength(2);
  expect(wrapper.get(".pg__example strong").text()).toBe("Example");
  expect(wrapper.find(".pg__example script").exists()).toBe(false);
  expect(wrapper.getComponent(PlaygroundMembers).props("entry")).toEqual(documented);
  expect(wrapper.getComponent(PlaygroundProperties).props("assignedValues")).toEqual(
    assignedValues,
  );
});

test("renders structured workspace examples alongside historical string examples", () => {
  const [entry] = parseCssDocs(`/** @component button
 * @example docs - **Workspace example**
 */ .button {}`);
  if (entry === undefined) throw new Error("Expected a button entry");
  const wrapper = mount(PlaygroundEntryFacets, {
    props: { entry, assignedValues: {} },
    global: { stubs: { PlaygroundMembers: true, PlaygroundProperties: true } },
  });

  expect(wrapper.get(".pg__example strong").text()).toBe("Workspace example");
});

test("renders accessibility remarks from the current model", () => {
  const [entry] = parseCssDocs(`/** @component button
 * @remarks a11y - Use **keyboard** controls.
 */ .button {}`);
  const wrapper = mount(PlaygroundEntryFacets, {
    props: { entry, assignedValues: {} },
    global: { stubs: { PlaygroundMembers: true, PlaygroundProperties: true } },
  });

  expect(wrapper.get(".pg__a11y strong").text()).toBe("keyboard");
});
