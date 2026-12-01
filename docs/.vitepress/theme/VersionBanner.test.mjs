// @vitest-environment happy-dom

import { mount } from "@vue/test-utils";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { reactive, ref } from "vue";

import VersionBanner from "./VersionBanner.vue";

const vitepress = vi.hoisted(() => ({ data: undefined, router: undefined }));

vi.mock(import("vitepress"), async (importOriginal) => ({
  ...(await importOriginal()),
  useData: () => vitepress.data,
  useRouter: () => vitepress.router,
}));

vi.mock(import("vitepress/dist/client/theme-default/components/VPLink.vue"), async () => {
  const { h } = await import("vue");
  return {
    default: {
      props: ["href"],
      render() {
        return h("a", { href: this.href }, this.$slots.default?.());
      },
    },
  };
});

afterEach(() => {
  globalThis.document.body.replaceChildren();
});

test("links to the same page in the latest version, or its home when the page is absent", async () => {
  const route = reactive({ data: { relativePath: "1.0.0/guide/introduction.md" } });
  const theme = ref({
    versioning: {
      latestVersion: "0.20",
      versions: ["1.0.0", "0.20"],
      routes: {
        "0.20": ["0.20/index.md", "0.20/guide/introduction.md"],
      },
    },
  });
  vitepress.router = { route };
  vitepress.data = { theme, site: ref({ locales: {} }) };
  globalThis.document.body.innerHTML =
    '<header class="VPNav"><div class="VPNavBar"></div></header>';
  const wrapper = mount(VersionBanner, {
    props: { kind: "next" },
    attachTo: globalThis.document.body,
  });
  const link = globalThis.document.querySelector(".docs-version-banner a");

  expect(link?.getAttribute("href")).toBe("/0.20/guide/introduction.md");
  route.data.relativePath = "1.0.0/guide/new-page.md";
  await wrapper.vm.$nextTick();
  expect(link?.getAttribute("href")).toBe("/0.20/index.md");
  route.data.relativePath = "1.0.0/index.md";
  await wrapper.vm.$nextTick();
  expect(link?.getAttribute("href")).toBe("/0.20/index.md");
  theme.value.versioning.latestVersion = "1.0.0";
  await wrapper.vm.$nextTick();
  expect(link?.getAttribute("href")).toBe("/1.0.0/index.md");
  wrapper.unmount();
});

test("archive banners link to the current release", () => {
  vitepress.router = { route: reactive({ data: { relativePath: "0.19/guide/introduction.md" } }) };
  vitepress.data = {
    theme: ref({
      versioning: {
        latestVersion: "0.20",
        versions: ["0.20", "0.19"],
        routes: { "0.20": ["0.20/guide/introduction.md"] },
      },
    }),
    site: ref({ locales: {} }),
  };
  globalThis.document.body.innerHTML =
    '<header class="VPNav"><div class="VPNavBar"></div></header>';
  const wrapper = mount(VersionBanner, {
    props: { kind: "archive" },
    attachTo: globalThis.document.body,
  });
  const banner = globalThis.document.querySelector(".docs-version-banner");

  expect(banner?.textContent).toContain("Archived");
  expect(banner?.querySelector("a")?.getAttribute("href")).toBe("/0.20/guide/introduction.md");
  wrapper.unmount();
});

test("the current home banner displays the configured announcement and link", () => {
  vitepress.router = { route: reactive({ data: { relativePath: "0.20/index.md" } }) };
  vitepress.data = {
    theme: ref({
      versioning: { latestVersion: "0.20", versions: ["0.20"], routes: {} },
      currentHomeBanner: {
        label: "News",
        text: "A new release is coming.",
        link: "/release-news",
        linkText: "Read more",
      },
    }),
    site: ref({ locales: {} }),
  };
  globalThis.document.body.innerHTML =
    '<header class="VPNav"><div class="VPNavBar"></div></header>';
  const wrapper = mount(VersionBanner, {
    props: { kind: "current-home" },
    attachTo: globalThis.document.body,
  });
  const banner = globalThis.document.querySelector(".docs-version-banner");

  expect(banner?.querySelector(".docs-version-banner__label")?.textContent).toBe("News");
  expect(banner?.textContent).toContain("A new release is coming.");
  expect(banner?.querySelector("a")?.getAttribute("href")).toBe("/release-news");
  expect(banner?.querySelector("a")?.textContent).toBe("Read more");
  wrapper.unmount();
});
