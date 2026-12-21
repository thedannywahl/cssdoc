import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { DefaultTheme, SiteData } from "vitepress";
import { shallowRef } from "vue";

import { frozenSidebars } from "../../.vitepress/config/versions.ts";
import { createApiSidebarLoader } from "../../.vitepress/theme/api-sidebar.ts";
import { siteDocsVersions } from "../../.vitepress/versions/versions.ts";

vi.mock(import("../../.vitepress/versions/versions.ts"), async (importOriginal) => {
  const actual = await importOriginal();
  const { next: _next, ...withoutPreview } = actual.siteDocsVersions;
  return { ...actual, siteDocsVersions: withoutPreview };
});

type Item = DefaultTheme.SidebarItem;

beforeEach(() => {
  vi.stubEnv("DEV", false);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const generated: Item[] = [
  {
    text: "@cssdoc/core",
    link: "/api/packages/@cssdoc/core/",
    items: [
      {
        text: "Functions",
        items: [
          { text: "parseCssDocs", link: "/api/packages/@cssdoc/core/functions/parseCssDocs.md" },
        ],
      },
    ],
  },
];

function fixture() {
  const sidebars = frozenSidebars();
  return shallowRef<SiteData<DefaultTheme.Config>>({
    base: "/custom-base/",
    lang: "en",
    dir: "ltr",
    title: "cssdoc",
    description: "",
    head: [],
    appearance: true,
    router: { prefetchLinks: true },
    themeConfig: {},
    locales: Object.fromEntries(
      ["1.0", "0.20", "0.19", "0.18"].map((version) => [
        version,
        {
          label: version,
          themeConfig: {
            logoLink: `/${version}/`,
            sidebar: Object.fromEntries(
              Object.entries(sidebars)
                .filter(([route]) => route.startsWith(`/${version}/`))
                .map(([route, items]) => [
                  route.slice(1),
                  items.map((item) => ({ ...item, base: `/${version}/` })),
                ]),
            ),
          },
        },
      ]),
    ),
  });
}

function find(items: Item[], text: string): Item | undefined {
  for (const item of items) {
    if (item.text === text) return item;
    const child = find(item.items ?? [], text);
    if (child) return child;
  }
  return undefined;
}

function itemsAt(site: SiteData<DefaultTheme.Config>, version: string, route: string): Item[] {
  const sidebar = site.locales[version].themeConfig?.sidebar;
  if (!sidebar || Array.isArray(sidebar)) throw new Error("Missing sidebar routes");
  const items = sidebar[route];
  if (!Array.isArray(items)) throw new TypeError(`Missing sidebar items at ${route}`);
  return items;
}

test.each([
  ["1.0", "api/packages"],
  ["0.20", "reference"],
  ["0.19", "reference"],
  ["0.18", "reference"],
])("loads %s package categories from that version's frozen TypeDoc data", async (version, api) => {
  const site = fixture();
  const original = site.value;
  const load = createApiSidebarLoader(site);
  const root = `/${version}/${api}/@cssdoc/cssdoc/`;
  await load(`${root.slice(1)}index.md`, version);
  const active = itemsAt(site.value, version, root);

  expect(find(active, "@cssdoc/cssdoc")?.collapsed).toBe(false);
  expect(find(active, "Functions")?.collapsed).toBe(true);
  expect(find(active, "Completion")?.link).toBe(`/${api}/@cssdoc/cssdoc/interfaces/Completion.md`);
  expect(find(active, "@cssdoc/html")?.items).toBeUndefined();
  expect(active[0].base).toBe(`/${version}/`);
  expect(site.value.locales[version].themeConfig?.logoLink).toBe(`/${version}/`);
  expect(original.locales[version].themeConfig?.sidebar).not.toHaveProperty(root);
});

test("keeps guides and the API overview shallow without loading symbol data", async () => {
  const site = fixture();
  const original = site.value;
  const loader = vi.fn<() => Promise<Item[]>>(() => Promise.resolve(generated));
  const load = createApiSidebarLoader(site, {
    "../../current/api/packages/typedoc-sidebar.json": loader,
  });

  await load("1.0/guide/getting-started.md", "1.0");
  await load("1.0/api/index.md", "1.0");

  expect(loader).not.toHaveBeenCalled();
  expect(site.value).toBe(original);
});

test("development loads the current version's API from stable authoring sources", async () => {
  vi.stubEnv("DEV", true);
  const site = fixture();
  const loader = vi.fn<() => Promise<Item[]>>(() => Promise.resolve(generated));
  const load = createApiSidebarLoader(site, {
    "../../stable/api/packages/typedoc-sidebar.json": loader,
  });
  await load("1.0/api/packages/@cssdoc/core/index.md", "1.0");

  expect(loader).toHaveBeenCalledOnce();
  expect(
    find(itemsAt(site.value, "1.0", "/1.0/api/packages/@cssdoc/core/"), "parseCssDocs"),
  ).toBeDefined();
});

test("development loads the current version's frozen API when a preview is active", async () => {
  vi.stubEnv("DEV", true);
  siteDocsVersions.next = "next";
  try {
    const site = fixture();
    const loader = vi.fn<() => Promise<Item[]>>(() => Promise.resolve(generated));
    const load = createApiSidebarLoader(site, {
      "../../current/api/packages/typedoc-sidebar.json": loader,
    });
    await load("1.0/api/packages/@cssdoc/core/index.md", "1.0");

    expect(loader).toHaveBeenCalledOnce();
    expect(
      find(itemsAt(site.value, "1.0", "/1.0/api/packages/@cssdoc/core/"), "parseCssDocs"),
    ).toBeDefined();
  } finally {
    delete siteDocsVersions.next;
  }
});

test("does not apply an older request after navigating to a guide", async () => {
  const site = fixture();
  const original = site.value;
  const pending = Promise.withResolvers<Item[]>();
  const load = createApiSidebarLoader(site, {
    "../../current/api/packages/typedoc-sidebar.json": () => pending.promise,
  });
  const first = load("1.0/api/packages/@cssdoc/core/index.md", "1.0");
  await load("1.0/guide/getting-started.md", "1.0");
  pending.resolve(generated);
  await first;

  expect(site.value).toBe(original);
});

test("does not apply an older request after navigating to an unregistered version", async () => {
  const site = fixture();
  const original = site.value;
  const pending = Promise.withResolvers<Item[]>();
  const load = createApiSidebarLoader(site, {
    "../../current/api/packages/typedoc-sidebar.json": () => pending.promise,
  });
  const first = load("1.0/api/packages/@cssdoc/core/index.md", "1.0");
  await load("unknown/api/packages/@cssdoc/core/index.md", "unknown");
  pending.resolve(generated);
  await first;

  expect(site.value).toBe(original);
});

test("surfaces navigation-data loading failures", async () => {
  const site = fixture();
  const load = createApiSidebarLoader(site, {
    "../../current/api/packages/typedoc-sidebar.json": () => Promise.reject(new Error("network")),
  });

  await expect(load("1.0/api/packages/@cssdoc/core/index.md", "1.0")).rejects.toThrow("network");
});

test("ignores unregistered versions and reports missing data for registered versions", async () => {
  const site = fixture();
  const original = site.value;
  const load = createApiSidebarLoader(site, {});
  await load("unknown/api/packages/@cssdoc/core/index.md", "unknown");

  expect(site.value).toBe(original);
  await expect(load("1.0/api/packages/@cssdoc/core/index.md", "1.0")).rejects.toThrow(
    "Missing TypeDoc sidebar for 1.0",
  );
});

test("expands grouped sidebar routes while preserving inherited and explicit bases", async () => {
  const site = fixture();
  site.value.locales["1.0"].themeConfig = {
    sidebar: {
      "/0.20/api/": [],
      "/1.0/api/": {
        base: "/1.0/",
        items: [
          { text: "@cssdoc/core", link: "/api/packages/@cssdoc/core/" },
          { text: "Other", link: "/other", base: "/external/" },
        ],
      },
      "/1.0/empty/": {},
    },
  };
  const load = createApiSidebarLoader(site, {
    "../../current/api/packages/typedoc-sidebar.json": () => Promise.resolve(generated),
  });
  await load("1.0/api/packages/@cssdoc/core/index.md", "1.0");
  const active = itemsAt(site.value, "1.0", "/1.0/api/packages/@cssdoc/core/");

  expect(find(active, "parseCssDocs")).toBeDefined();
  expect(active[0].base).toBe("/1.0/");
  expect(active[1].base).toBe("/external/");
  expect(itemsAt(site.value, "1.0", "/1.0/empty/")).toEqual([]);
});

test("falls back to site-wide routes when the locale has no theme configuration", async () => {
  const site = fixture();
  site.value.themeConfig.sidebar = {
    "/1.0/api/": [{ text: "@cssdoc/core", link: "/api/packages/@cssdoc/core/" }],
  };
  delete site.value.locales["1.0"];
  const load = createApiSidebarLoader(site, {
    "../../current/api/packages/typedoc-sidebar.json": () => Promise.resolve(generated),
  });
  await load("1.0/api/packages/@cssdoc/core/index.md", "1.0");

  expect(
    find(itemsAt(site.value, "1.0", "/1.0/api/packages/@cssdoc/core/"), "parseCssDocs"),
  ).toBeDefined();
});

test("reports invalid route maps instead of silently publishing incomplete navigation", async () => {
  const site = fixture();
  site.value.locales["1.0"].themeConfig = { sidebar: [] };
  const original = site.value;
  const load = createApiSidebarLoader(site, {
    "../../current/api/packages/typedoc-sidebar.json": () => Promise.resolve(generated),
  });

  await expect(load("1.0/api/packages/@cssdoc/core/index.md", "1.0")).rejects.toThrow(
    "Missing sidebar routes for 1.0",
  );
  expect(site.value).toBe(original);
});

test("leaves navigation unchanged for packages missing from the generated symbol tree", async () => {
  const site = fixture();
  const original = site.value;
  const load = createApiSidebarLoader(site, {
    "../../current/api/packages/typedoc-sidebar.json": () => Promise.resolve(generated),
  });
  await load("1.0/api/packages/@cssdoc/unknown/index.md", "1.0");

  expect(site.value).toBe(original);
});
