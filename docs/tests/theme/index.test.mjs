// @vitest-environment happy-dom

import { expect, test, vi } from "vite-plus/test";
import { createApp } from "vue";

import theme from "../../.vitepress/theme/index.ts";

vi.mock(import("vitepress/theme"), () => ({ default: {} }));
vi.mock(import("@viteplus/versions/components/version-switcher.component.vue"), () => ({
  default: {},
}));
vi.mock(import("vitepress/dist/client/theme-default/components/VPLink.vue"), () => ({
  default: {},
}));
vi.mock(import("vitepress"), async (importOriginal) => ({
  ...(await importOriginal()),
  defineClientComponent: (loader) => ({ loader }),
}));

test("the site theme registers Mermaid and lazily loads the client-only playground", async () => {
  const app = createApp({});
  theme.enhanceApp?.({ app, router: undefined, siteData: undefined });

  expect(app.component("vitepress-mermaid")).toBeDefined();

  const playground = app.component("CssdocPlayground");

  expect(playground).toBeDefined();
  expect((await playground.loader()).default).toBeDefined();
});
