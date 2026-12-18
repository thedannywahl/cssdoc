// @vitest-environment happy-dom

import { installVersionFallback } from "@viteplus/versions/fallback";
import { mount } from "@vue/test-utils";
import { parse } from "postcss";
import { expect, test, vi } from "vite-plus/test";
import { createApp, nextTick, ref } from "vue";

import { apiSidebarKey } from "../../.vitepress/theme/api-sidebar.ts";
import theme from "../../.vitepress/theme/index.ts";
import VersionBanner from "../../.vitepress/theme/layouts/VersionBanner.vue";
import { siteDocsVersions } from "../../.vitepress/versions/versions.ts";

import customCss from "../../.vitepress/theme/styles/custom.css?raw";

const { mockUseData, mockUseRoute } = vi.hoisted(() => ({
  mockUseData: vi.fn(),
  mockUseRoute: vi.fn(),
}));

vi.mock(import("../../.vitepress/versions/versions.ts"), async (importOriginal) => {
  const actual = await importOriginal();
  const { next: _next, ...withoutPreview } = actual.siteDocsVersions;
  return { ...actual, siteDocsVersions: withoutPreview };
});
vi.mock(import("@viteplus/versions/fallback"), async (importOriginal) => ({
  ...(await importOriginal()),
  installVersionFallback: vi.fn(),
}));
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
  useData: mockUseData,
  useRoute: mockUseRoute,
  withBase: (path) => `/custom-base${path}`,
}));
vi.mock(import("../../.vitepress/theme/layouts/VersionBanner.vue"), () => ({
  default: { props: ["kind"], template: '<main><slot name="not-found" /></main>' },
}));
vi.mock(import("../../.vitepress/theme/layouts/PreviewNotFound.vue"), () => ({
  default: { template: "<p>Preview has ended</p>" },
}));

function layoutData(relativePath = "1.0/index.md", path = "/custom-base/1.0/") {
  const data = {
    page: ref({ relativePath }),
    localeIndex: ref("1.0"),
    theme: ref({
      versioning: { versions: ["1.0"], latestVersion: "1.0", locales: [] },
      banner: false,
    }),
  };
  mockUseData.mockReturnValue(data);
  mockUseRoute.mockReturnValue({ path });
  return data;
}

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

test("the mounted layout synchronizes package navigation when the page or locale changes", async () => {
  const data = layoutData();
  const load = vi.fn().mockResolvedValue(undefined);
  const wrapper = mount(theme.Layout, { global: { provide: { [apiSidebarKey]: load } } });
  try {
    expect(load).toHaveBeenCalledWith("1.0/index.md", "1.0");

    data.page.value.relativePath = "1.0/api/packages/@cssdoc/core/index.md";
    await nextTick();

    expect(load).toHaveBeenLastCalledWith("1.0/api/packages/@cssdoc/core/index.md", "1.0");

    data.localeIndex.value = "de";
    await nextTick();

    expect(load).toHaveBeenLastCalledWith("1.0/api/packages/@cssdoc/core/index.md", "de");
  } finally {
    wrapper.unmount();
  }
});

test("retired preview URLs show the not-found slot without requiring a sidebar loader", () => {
  layoutData("next/guide/old-page.md", "/custom-base/next/guide/old-page");
  const wrapper = mount(theme.Layout, { global: { provide: { [apiSidebarKey]: undefined } } });
  try {
    expect(wrapper.text()).toContain("Preview has ended");
  } finally {
    wrapper.unmount();
  }
});

test("the released homepage stays banner-free without a registered preview", async () => {
  const data = layoutData();
  data.theme.value.banner = { rules: [{ id: "current-preview", enabled: false }] };
  const wrapper = mount(theme.Layout, { global: { provide: { [apiSidebarKey]: undefined } } });
  try {
    expect(wrapper.getComponent(VersionBanner).props("kind")).toBe("current");

    data.theme.value.banner.rules[0].enabled = true;
    await nextTick();

    expect(wrapper.getComponent(VersionBanner).props("kind")).toBe("current");
  } finally {
    wrapper.unmount();
  }
});

test("the released homepage shows the preview banner when a preview is registered", () => {
  siteDocsVersions.next = "next";
  try {
    const data = layoutData();
    data.theme.value.banner = { rules: [{ id: "current-preview", enabled: true }] };
    const wrapper = mount(theme.Layout, { global: { provide: { [apiSidebarKey]: undefined } } });
    try {
      expect(wrapper.getComponent(VersionBanner).props("kind")).toBe("current-preview");
    } finally {
      wrapper.unmount();
    }
  } finally {
    delete siteDocsVersions.next;
  }
});

test("the migration icon follows the home action across documentation versions and base paths", () => {
  const styles = parse(customCss);
  const icons = [];
  styles.walkRules((rule) => {
    if (rule.selector.endsWith("::before") && rule.toString().includes("circle-fading-arrow-up")) {
      icons.push(rule);
    }
  });

  expect(icons).toHaveLength(1);

  const homepage = globalThis.document.createElement("div");
  homepage.innerHTML = `
    <div class="VPHome"><div class="VPHero">
      <a class="VPButton" href="/next/guide/migrating-to-1">Migrate to 1.0</a>
      <a class="VPButton" href="/cssdoc/next/guide/migrating-to-1">Migrate to 1.0</a>
      <a class="VPButton" href="/1.0/guide/migrating-to-1">Migrate to 1.0</a>
      <a class="VPButton" href="/cssdoc/1.0/guide/migrating-to-1">Migrate to 1.0</a>
      <a class="VPButton" href="/guide/migrating-to-1">Migrate to 1.0</a>
      <a class="VPButton" href="/next/playground">Try it</a>
      <a class="VPButton" href="/1.0/guide/getting-started">Get started</a>
    </div></div>
    <a class="VPButton" href="/next/guide/migrating-to-1">Other link</a>
  `;
  const matches = homepage.querySelectorAll(icons[0].selector.replace("::before", ""));

  expect([...matches].map((link) => link.getAttribute("href"))).toEqual([
    "/next/guide/migrating-to-1",
    "/cssdoc/next/guide/migrating-to-1",
    "/1.0/guide/migrating-to-1",
    "/cssdoc/1.0/guide/migrating-to-1",
    "/guide/migrating-to-1",
  ]);
  expect(icons[0].toString()).toContain("background-color: currentColor");
});
