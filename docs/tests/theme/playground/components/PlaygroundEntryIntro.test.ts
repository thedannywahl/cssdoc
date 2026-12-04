// @vitest-environment happy-dom

import { parseCssDocs } from "@cssdoc/core";
import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundEntryIntro from "../../../../.vitepress/theme/playground/components/PlaygroundEntryIntro.vue";

test("shows optional entry metadata and safely renders its summary", async () => {
  const entry = parseCssDocs("/** @component button */\n.button {}")[0];
  if (entry === undefined) throw new Error("Expected a button entry");
  const wrapper = mount(PlaygroundEntryIntro, { props: { entry } });

  expect(wrapper.get(".pg__cls").text()).toBe(".button");
  expect(wrapper.get(".pg__pill").text()).toBe("component");
  expect(wrapper.find(".pg__pill--stage").exists()).toBe(false);
  expect(wrapper.find(".pg__summary").exists()).toBe(false);
  expect(wrapper.find(".pg__badge").exists()).toBe(false);

  await wrapper.setProps({
    entry: {
      ...entry,
      releaseStage: "beta",
      since: "1.2",
      summary: "**Button** <script>alert(1)</script>",
      deprecated: "Use link",
    },
  });

  expect(wrapper.findAll(".pg__pill--stage").map((pill) => pill.text())).toEqual([
    "beta",
    "since 1.2",
  ]);
  expect(wrapper.get(".pg__summary strong").text()).toBe("Button");
  expect(wrapper.find(".pg__summary script").exists()).toBe(false);
  expect(wrapper.get(".pg__badge").text()).toBe("deprecated → Use link");
});
