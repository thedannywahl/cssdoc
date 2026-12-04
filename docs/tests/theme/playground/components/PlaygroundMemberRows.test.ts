// @vitest-environment happy-dom

import { mount } from "@vue/test-utils";
import { expect, test } from "vite-plus/test";

import PlaygroundMemberRows from "../../../../.vitepress/theme/playground/components/PlaygroundMemberRows.vue";

test("renders member metadata and safely formats description prose", () => {
  const wrapper = mount(PlaygroundMemberRows, {
    props: {
      items: [
        {
          name: ".button--old",
          value: "active",
          deprecated: "Use the new variant",
          description: "**Important** <script>alert(1)</script>",
        },
        { name: ".button--new", value: undefined, deprecated: undefined, description: undefined },
      ],
    },
  });

  const rows = wrapper.findAll(".pg__member");

  expect(rows).toHaveLength(2);
  expect(rows[0]?.get("code").text()).toBe(".button--old");
  expect(rows[0]?.get(".pg__pill").text()).toBe("active");
  expect(rows[0]?.get(".pg__badge").text()).toBe("Use the new variant");
  expect(rows[0]?.get(".pg__desc strong").text()).toBe("Important");
  expect(rows[0]?.find("script").exists()).toBe(false);
  expect(rows[1]?.find(".pg__pill").exists()).toBe(false);
  expect(rows[1]?.find(".pg__badge").exists()).toBe(false);
  expect(rows[1]?.find(".pg__desc").exists()).toBe(false);
});
