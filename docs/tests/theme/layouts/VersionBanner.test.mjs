// @vitest-environment happy-dom

import { mount } from "@vue/test-utils";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { computed, nextTick, reactive, ref } from "vue";

import { apiSidebarKey } from "../../../.vitepress/theme/api-sidebar.ts";
import siteTheme from "../../../.vitepress/theme/index.ts";
import VersionBanner from "../../../.vitepress/theme/layouts/VersionBanner.vue";

const vitepress = vi.hoisted(() => ({ base: "", data: undefined, router: undefined }));

vi.mock(import("@viteplus/versions/components/version-switcher.component.vue"), () => ({
  default: {},
}));

vi.mock(import("../../../.vitepress/versions/versions.ts"), () => ({
  siteDocsVersions: { latest: "0.20", versions: { "0.20": { release: "0.20.1", label: "0.20" } } },
}));

vi.mock(import("vitepress"), async (importOriginal) => ({
  ...(await importOriginal()),
  dataSymbol: Symbol("vitepress-data"),
  useData: () => vitepress.data,
  withBase: (path) => `${vitepress.base}${path}`,
  useRouter: () => vitepress.router,
  useRoute: () => ({
    get path() {
      return `${vitepress.base}/${vitepress.router.route.data.relativePath}`;
    },
  }),
}));

vi.mock(import("vitepress/theme"), async () => {
  const { h } = await import("vue");
  return {
    default: {
      Layout: {
        setup(_, { slots }) {
          return () =>
            h("div", { class: "Layout" }, [
              slots["layout-top"]?.(),
              h("header", { class: "VPNav" }, h("div", { class: "VPNavBar" })),
              slots["not-found"]?.(),
            ]);
        },
      },
    },
    VPLink: {
      props: ["href"],
      render() {
        return h("a", { href: this.href }, this.$slots.default?.());
      },
    },
  };
});

const wrappers = [];

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  globalThis.document.body.replaceChildren();
  vitepress.base = "";
});

const rules = [
  { id: "next", label: "Preview", message: "Next release", color: "important" },
  { id: "archive", label: "Archived", message: "Older release", color: "warning" },
  {
    id: "current-preview",
    enabled: false,
    label: "News",
    message: "A new release is coming.",
    color: "brand",
    link: { href: "/release-news", text: "Read more" },
  },
];

function setup(relativePath, versioning, kind, layout = "doc") {
  const route = reactive({ data: { relativePath, frontmatter: { layout } } });
  const theme = ref({
    versioning,
    banner: { role: false, rules: structuredClone(rules) },
  });
  vitepress.router = { route };
  vitepress.data = {
    theme,
    site: ref({ locales: {} }),
    page: computed(() => route.data),
    frontmatter: computed(() => route.data.frontmatter),
    localeIndex: ref("root"),
  };
  const wrapper = mount(VersionBanner, {
    props: { kind },
    attachTo: globalThis.document.body,
  });
  wrappers.push(wrapper);
  return { wrapper, route, theme };
}

async function settle() {
  await vi.dynamicImportSettled();
  await nextTick();
  await nextTick();
  await nextTick();
}

function link() {
  return globalThis.document.querySelector(".VPBanner a");
}

test("the installed plugin retains same-page release links and latest-home fallback", async () => {
  const { route, theme } = setup(
    "1.0.0/guide/introduction.md",
    {
      latestVersion: "0.20",
      versions: ["1.0.0", "0.20"],
      routes: { "0.20": ["0.20/index.md", "0.20/guide/introduction.md"] },
    },
    "next",
  );
  await settle();

  expect(globalThis.document.querySelector(".VPBanner [role]")).toBeNull();
  expect(link()?.getAttribute("href")).toBe("/0.20/guide/introduction.md");
  expect(link()?.textContent).toBe("View the current release.");

  route.data.relativePath = "1.0.0/guide/new-page.md";
  await settle();

  expect(link()?.getAttribute("href")).toBe("/0.20/index.md");

  route.data.relativePath = "1.0.0/index.md";
  await settle();

  expect(link()?.getAttribute("href")).toBe("/0.20/index.md");

  theme.value.versioning.latestVersion = "1.0.0";
  await settle();

  expect(link()?.getAttribute("href")).toBe("/1.0.0/index.md");
});

test("expired preview paths show a current-docs link, but unrelated 404s do not", async () => {
  const { wrapper, route } = setup(
    "next/guide/missing",
    { latestVersion: "0.20", versions: ["0.20"], routes: {} },
    "current",
  );
  wrapper.unmount();
  const layout = mount(siteTheme.Layout, {
    attachTo: globalThis.document.body,
    global: { provide: { [apiSidebarKey]: undefined } },
  });
  wrappers.push(layout);
  await settle();

  expect(layout.text()).toContain("This preview has been released");
  expect(layout.find("main h1").text()).toBe("Preview no longer available");
  expect(layout.find("a[href='/']").text()).toBe("Take me home");

  route.data.relativePath = "nextish/missing";
  await settle();

  expect(layout.text()).not.toContain("This preview has been released");

  route.data.relativePath = "missing";
  await settle();

  expect(layout.text()).not.toContain("This preview has been released");
});

test("the expired preview link respects the site base", async () => {
  vitepress.base = "/cssdoc";
  const { wrapper } = setup(
    "next/guide/missing",
    { latestVersion: "0.20", versions: ["0.20"], routes: {} },
    "current",
  );
  wrapper.unmount();
  const layout = mount(siteTheme.Layout, {
    global: { provide: { [apiSidebarKey]: undefined } },
  });
  wrappers.push(layout);
  await settle();

  expect(layout.find("a[href='/cssdoc/']").text()).toBe("Take me home");
});

test("archive rules use the current release and the generic warning theme", async () => {
  setup(
    "0.19/guide/introduction.md",
    {
      latestVersion: "0.20",
      versions: ["0.20", "0.19"],
      routes: { "0.20": ["0.20/guide/introduction.md"] },
    },
    "archive",
  );
  await settle();

  expect(globalThis.document.querySelector(".VPBanner > .content.warning")?.textContent).toContain(
    "Archived",
  );
  expect(link()?.getAttribute("href")).toBe("/0.20/guide/introduction.md");
});

test("the current preview announcement respects its enabled flag and brand style", async () => {
  const { theme } = setup(
    "0.20/index.md",
    {
      latestVersion: "0.20",
      versions: ["0.20"],
      routes: {},
    },
    "current-preview",
  );

  expect(globalThis.document.querySelector(".VPBanner")).toBeNull();

  theme.value.banner.rules[2].enabled = true;
  await settle();
  const banner = globalThis.document.querySelector(".VPBanner > .content.brand");

  expect(banner?.querySelector(".label")?.textContent).toBe("News: ");
  expect(banner?.textContent).toContain("A new release is coming.");
  expect(link()?.getAttribute("href")).toBe("/release-news");
  expect(link()?.textContent).toBe("Read more");
});

test("current docs can use frontmatter without showing release-specific rules", async () => {
  const { route } = setup(
    "0.20/guide/introduction.md",
    {
      latestVersion: "0.20",
      versions: ["0.20"],
      routes: {},
    },
    "current",
  );

  expect(globalThis.document.querySelector(".VPBanner")).toBeNull();

  route.data.frontmatter.banner = { message: "Page announcement" };
  await settle();

  expect(globalThis.document.querySelector(".VPBanner [role]")).toBeNull();
  expect(globalThis.document.querySelector(".VPBanner")?.textContent).toBe("Page announcement");
});

test("the versioned layout works when banners are disabled", async () => {
  const { wrapper, theme } = setup(
    "0.20/index.md",
    { latestVersion: "0.20", versions: ["0.20"], routes: {} },
    "current",
  );
  wrapper.unmount();
  theme.value.banner = false;
  const layout = mount(siteTheme.Layout, {
    global: { provide: { [apiSidebarKey]: undefined } },
  });
  wrappers.push(layout);
  await settle();

  expect(layout.find(".Layout").exists()).toBe(true);
  expect(layout.find(".VPBanner").exists()).toBe(false);
});

test("the banner accepts boolean and non-string page layouts", async () => {
  const { route } = setup(
    "0.20/index.md",
    { latestVersion: "0.20", versions: ["0.20"], routes: {} },
    "current",
    false,
  );
  await settle();

  expect(globalThis.document.querySelector(".VPBanner")).toBeNull();

  route.data.frontmatter.layout = { invalid: true };
  await settle();

  expect(globalThis.document.querySelector(".VPBanner")).toBeNull();
});
