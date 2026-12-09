// @vitest-environment happy-dom

import { installVersionFallback } from "@viteplus/versions/fallback";
import { parse } from "postcss";
import { expect, test, vi } from "vite-plus/test";
import { createApp } from "vue";

import theme from "../../.vitepress/theme/index.ts";

import customCss from "../../.vitepress/theme/styles/custom.css?raw";

vi.mock(import("@viteplus/versions/fallback"), () => ({ installVersionFallback: vi.fn() }));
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

test("installs the version fallback only when router and site data are available", () => {
  const router = {};
  const siteData = {};
  vi.mocked(installVersionFallback).mockClear();
  theme.enhanceApp?.({ app: createApp({}), router, siteData: undefined });
  theme.enhanceApp?.({ app: createApp({}), router: undefined, siteData });

  expect(installVersionFallback).not.toHaveBeenCalled();

  theme.enhanceApp?.({ app: createApp({}), router, siteData });

  expect(installVersionFallback).toHaveBeenCalledWith(router, siteData);
});

test("the migration icon is limited to the preview home action", () => {
  const styles = parse(customCss);
  const icons = [];
  styles.walkRules((rule) => {
    if (rule.selector.endsWith("::before") && rule.toString().includes("circle-fading-arrow-up")) {
      icons.push(rule);
    }
  });

  expect(icons).toHaveLength(1);

  const preview = globalThis.document.createElement("div");
  preview.innerHTML = `
    <div class="VPHome"><div class="VPHero">
      <a class="VPButton" href="/next/guide/migrating-to-1">Migrate to 1.0</a>
      <a class="VPButton" href="/cssdoc/next/guide/migrating-to-1">Migrate to 1.0</a>
      <a class="VPButton" href="/guide/migrating-to-1">Stable</a>
      <a class="VPButton" href="/next/playground">Try it</a>
    </div></div>
    <a class="VPButton" href="/next/guide/migrating-to-1">Other link</a>
  `;
  const matches = preview.querySelectorAll(icons[0].selector.replace("::before", ""));

  expect([...matches].map((link) => link.textContent)).toEqual([
    "Migrate to 1.0",
    "Migrate to 1.0",
  ]);
  expect(icons[0].toString()).toContain("background-color: currentColor");
});
