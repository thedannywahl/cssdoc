// @vitest-environment happy-dom

import { parseCssDocs, toMermaid } from "@cssdoc/core";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundEntryStructure from "../../../../.vitepress/theme/playground/components/PlaygroundEntryStructure.vue";

test("renders a diagram only for a nonempty structure, with its optional description", async () => {
  const entry = parseCssDocs("/** @component button */\n.button {}")[0];
  if (entry === undefined) throw new Error("Expected a button entry");
  const wrapper = mount(PlaygroundEntryStructure, {
    props: { entry },
    global: { stubs: { "vitepress-mermaid": true } },
  });

  expect(wrapper.find(".pg__facet").exists()).toBe(false);

  await wrapper.setProps({ entry: { ...entry, structure: [] } });

  expect(wrapper.find(".pg__facet").exists()).toBe(false);

  const structure = [{ selector: ".button", children: [{ selector: ".label", children: [] }] }];
  await wrapper.setProps({ entry: { ...entry, structure } });

  expect(wrapper.get("h5").text()).toBe("Structure");
  expect(wrapper.find(".pg__summary").exists()).toBe(false);
  expect(wrapper.get("vitepress-mermaid-stub").attributes("graph")).toBe(
    encodeURIComponent(toMermaid(structure)),
  );

  await wrapper.setProps({ entry: { ...entry, structure, structureDescription: "A label" } });

  expect(wrapper.get(".pg__summary").text()).toBe("A label");
});
