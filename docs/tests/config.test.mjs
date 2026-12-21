import { mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

import { expect, test, vi } from "vite-plus/test";
import { createMarkdownRenderer } from "vitepress";

import resolveSite from "../.vitepress/config.ts";
import { docsVersionPath } from "../.vitepress/versions/version-registry.ts";
import { docsVersions } from "../.vitepress/versions/versions-node.ts";

const config = resolveSite({ command: "build", mode: "production" });
const { latest } = docsVersions;

const headFor = (page) =>
  config.transformHead({
    pageData: {
      relativePath: "guide/setup.md",
      title: "Setup",
      description: "Page description",
      frontmatter: {},
      ...page,
    },
    siteData: { title: "Site", description: "Site description" },
  });

test("the site disables live announcements for version banners", () => {
  expect(config.themeConfig.banner.role).toBe(false);
});

test("the docs build checks dead links", () => {
  expect(config.ignoreDeadLinks).toBe(false);
});

test.each([
  `${latest}/api/packages/@cssdoc/core/functions/parseCssDocs.md`,
  "next/api/packages/@cssdoc/core/interfaces/ParseOptions.md",
  "0.20/reference/@cssdoc/core/functions/parseCssDocs.md",
])("generated TypeDoc pages limit their outline to H2: %s", async (relativePath) => {
  const page = { relativePath, frontmatter: { title: "API page" } };
  await config.transformPageData(page);

  expect(page.frontmatter).toEqual({ title: "API page", outline: 2 });
});

test.each([
  [`${latest}/guide/getting-started.md`, {}],
  [`${latest}/reference/specification/model-format.md`, { outline: "deep" }],
  [`${latest}/api/index.md`, { outline: false }],
])("authored pages keep their outline settings: %s", async (relativePath, frontmatter) => {
  const page = { relativePath, frontmatter: { ...frontmatter } };
  await config.transformPageData(page);

  expect(page.frontmatter).toEqual(frontmatter);
});

test("the completed build enforces the site budget and reports large pages", async () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-site-config-"));
  const largeOutDir = mkdtempSync(join(tmpdir(), "cssdoc-site-budget-"));
  const logger = { info: vi.fn(), warn: vi.fn() };
  try {
    const page = join(outDir, "index.html");
    writeFileSync(page, "x".repeat(60_001));
    await config.buildEnd({ outDir, logger });

    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("60000-byte guideline"));

    const largePage = join(largeOutDir, "index.html");
    writeFileSync(largePage, "");
    truncateSync(largePage, 200_000_001);

    await expect(config.buildEnd({ outDir: largeOutDir, logger })).rejects.toThrow("budget");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
    rmSync(largeOutDir, { recursive: true, force: true });
  }
});

test("the site head includes each light and dark favicon variant", () => {
  const icons = config.head.filter(
    ([tag, attributes]) => tag === "link" && attributes.rel === "icon",
  );

  expect(icons.map(([, attributes]) => attributes.href)).toEqual([
    "/favicon.ico",
    "/favicon-light.ico",
    "/favicon-light.png",
    "/icon.svg",
    "/favicon-dark.ico",
    "/favicon-dark.png",
    "/icon-dark.svg",
  ]);
  expect(icons[2][1]).toMatchObject({
    media: "(prefers-color-scheme: light)",
    sizes: "512x512",
    type: "image/png",
  });
  expect(icons[6][1]).toMatchObject({
    media: "(prefers-color-scheme: dark)",
    type: "image/svg+xml",
  });
});

test("current docs use their own tree", () => {
  expect(config.rewrites("docs/current/guide/getting-started.md")).toBe(
    `${latest}/guide/getting-started.md`,
  );
  expect(config.themeConfig.versioning.routes[latest]).toContain(
    `${latest}/guide/getting-started.md`,
  );
  expect(config.srcExclude).toContain("releases/**");
  expect(config.srcExclude).toContain("README.md");
});

test("inactive preview is excluded from the build", async () => {
  vi.resetModules();
  vi.doMock(import("../.vitepress/versions/versions-node.ts"), async (importOriginal) => {
    const { docsVersions: original } = await importOriginal();
    const { next: _next, ...versions } = original.versions;
    return { docsVersions: { latest: original.latest, versions } };
  });
  try {
    const { default: resolveConfig } = await import("../.vitepress/config.ts");
    const stable = resolveConfig({ command: "build", mode: "production" });

    expect(stable.srcExclude).toContain("next/**");
    expect(stable.themeConfig.versioning.versions).not.toContain("next");
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
    vi.resetModules();
  }
});

test("version locales don't advertise separate languages", () => {
  for (const locale of Object.values(config.locales)) {
    expect(locale.label ?? "").toBe("");
  }
});

test("an active preview uses the next route", async () => {
  vi.resetModules();
  vi.doMock(import("../.vitepress/versions/versions-node.ts"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      docsVersions: {
        ...original.docsVersions,
        next: "next",
        versions: {
          ...original.docsVersions.versions,
          next: { release: "1.0.0-beta.1", label: "1.0.0 (next)" },
        },
      },
    };
  });
  vi.doMock(import("../.vitepress/config/versions.ts"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      versionsConfig: {
        ...original.versionsConfig,
        versions: {
          ...original.versionsConfig.versions,
          next: {
            label: "Preview",
            path: relative(process.cwd(), join(import.meta.dirname, "../stable")),
          },
        },
      },
    };
  });
  try {
    const { default: resolveConfig } = await import("../.vitepress/config.ts");
    const preview = resolveConfig({ command: "build", mode: "production" });

    expect(preview.rewrites("docs/stable/playground.md")).toBe("next/playground.md");
    expect(preview.themeConfig.versioning.versions).toContain("next");
    expect(preview.srcExclude).not.toContain("next/**");
    expect(preview.locales.next.themeConfig.nav).toContainEqual({
      text: "Playground",
      link: "/next/playground",
    });
    expect(preview.locales[latest].themeConfig.nav.some((item) => item.text === "Playground")).toBe(
      true,
    );
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
    vi.doUnmock("../.vitepress/config/versions.ts");
    vi.resetModules();
  }
});

test("modern archived navigation omits the playground while current and preview retain it", async () => {
  vi.resetModules();
  vi.doMock(import("../.vitepress/versions/versions-node.ts"), () => ({
    docsVersions: {
      latest: "1.1",
      next: "next",
      versions: { "1.0": {}, 1.1: {}, next: {} },
    },
  }));
  vi.doMock(import("../.vitepress/config/versions.ts"), () => ({
    apiSidebar: [],
    frozenSidebars: () => ({}),
    frozenNav: (version) =>
      version === "1.0"
        ? [
            { text: "Guides", link: "/guide/" },
            { text: "Playground", link: "/playground" },
          ]
        : undefined,
  }));
  try {
    const { themeConfig } = await import("../.vitepress/config/theme.ts");

    expect(themeConfig.nav.root).toContainEqual({ text: "Playground", link: "/playground" });
    expect(themeConfig.nav["1.0"]).toEqual([
      { text: "Guides", link: "/guide/" },
      { component: "VersionSwitcher" },
    ]);
    expect(themeConfig.nav["1.1"]).toBeUndefined();
    expect(themeConfig.nav.next).toBeUndefined();
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
    vi.doUnmock("../.vitepress/config/versions.ts");
    vi.resetModules();
  }
});

test("stable package catalog links remain available in current and archived versions", () => {
  for (const version of ["0.18", "0.19", "0.20"]) {
    expect(config.themeConfig.versioning.routes[version]).toContain(`${version}/guide/packages.md`);
  }
});

test("the 0.20 frozen version keeps its navigation and retires its archived playground", () => {
  const { nav } = config.locales["0.20"].themeConfig;

  expect(nav).toContainEqual({ text: "API", link: "/0.20/api/" });
  expect(nav).toContainEqual({ text: "Reference", link: "/0.20/guide/reference" });
  expect(nav.some((item) => item.text === "Playground")).toBe(latest === "0.20");
});

test("the 0.20 API and its frozen navigation come from the tagged release", () => {
  const tree = docsVersionPath(docsVersions, "0.20");
  const reference = readFileSync(
    new URL(`../${tree}/reference/@cssdoc/core/functions/parseCssDocs.md`, import.meta.url),
    "utf8",
  );
  const sidebar = JSON.parse(
    readFileSync(new URL(`../${tree}/snapshot/sidebar.json`, import.meta.url)),
  );

  expect(reference).toContain("blob/v0.20.1/packages/core/");
  expect(JSON.stringify(sidebar["/reference/"])).toContain("/reference/@cssdoc/core/");
  expect(JSON.stringify(sidebar["/reference/"])).not.toContain("/functions/parseCssDocs.md");
});

test.each(["0.18", "0.19"])("the %s archive has its own routes and navigation", (version) => {
  expect(config.themeConfig.versioning.versions.filter((entry) => entry === version)).toHaveLength(
    1,
  );
  expect(config.themeConfig.versioning.labels[version]).toBe(version);
  expect(config.themeConfig.versioning.routes[version]).not.toContain(
    `${version}/guide/playground.md`,
  );
  expect(config.locales[version].themeConfig.nav.some((item) => item.text === "Playground")).toBe(
    false,
  );
  expect(config.themeConfig.versioning.routes[version]).toContain(
    `${version}/guide/modifier-conventions.md`,
  );
  expect(config.themeConfig.versioning.routes[version]).toContain(
    `${version}/reference/@cssdoc/core/functions/parseCssDocs.md`,
  );
  expect(config.locales[version].themeConfig.nav).toContainEqual({
    text: "Packages",
    link: `/${version}/guide/packages`,
  });
  expect(config.locales[version].themeConfig.nav).toContainEqual({
    text: "API reference",
    link: `/${version}/reference/`,
  });
  expect(Object.values(config.locales[version].themeConfig.sidebar).flat()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        items: expect.arrayContaining([
          expect.objectContaining({ link: "/guide/modifier-conventions" }),
        ]),
      }),
    ]),
  );
  expect(config.themeConfig.versioning.latestVersion).toBe(latest);

  const sidebar = JSON.parse(
    readFileSync(new URL(`../archive/${version}/snapshot/sidebar.json`, import.meta.url), "utf8"),
  );

  expect(JSON.stringify(sidebar)).not.toContain("/guide/playground");
  expect(sidebar["/reference/"].length).toBeGreaterThan(0);
  expect(sidebar["/reference/"]).toContainEqual({
    text: "@cssdoc/core",
    link: "/reference/@cssdoc/core/",
  });
  expect(sidebar["/reference/"].every((item) => item.link && !item.items)).toBe(true);
});

test("per-page metadata uses canonical clean URLs and page-specific content", async () => {
  await expect(headFor({})).resolves.toContainEqual([
    "link",
    { rel: "canonical", href: "https://cssdoc.dev/guide/setup" },
  ]);
  await expect(
    headFor({ relativePath: "guide/index.md", frontmatter: { title: "Custom" } }),
  ).resolves.toContainEqual(["meta", { property: "og:title", content: "Custom" }]);
  await expect(
    headFor({ relativePath: "index.md", frontmatter: { layout: "home" } }),
  ).resolves.toContainEqual(["link", { rel: "canonical", href: "https://cssdoc.dev/" }]);
  await expect(headFor({ title: "", description: "" })).resolves.toContainEqual([
    "meta",
    { property: "og:description", content: "Site description" },
  ]);
  await expect(headFor({ title: "", description: "" })).resolves.toContainEqual([
    "meta",
    { property: "og:title", content: "Site" },
  ]);
  await expect(headFor({ frontmatter: { title: 1 } })).rejects.toThrow("title must be a string");
  await expect(headFor({ frontmatter: { description: false } })).rejects.toThrow(
    "description must be a string",
  );
});

test("empty frontmatter metadata falls back to page and site metadata", async () => {
  const frontmatter = { title: "", description: "" };
  const pageHead = await headFor({ frontmatter });

  expect(pageHead).toContainEqual(["meta", { property: "og:title", content: "Setup" }]);
  expect(pageHead).toContainEqual([
    "meta",
    { property: "og:description", content: "Page description" },
  ]);

  const siteHead = await headFor({ frontmatter, title: "", description: "" });

  expect(siteHead).toContainEqual(["meta", { property: "og:title", content: "Site" }]);
  expect(siteHead).toContainEqual([
    "meta",
    { property: "og:description", content: "Site description" },
  ]);
});

test("archive pages point search engines to the current release", async () => {
  const heads = await Promise.all([
    Promise.resolve(headFor({ relativePath: "0.18/guide/getting-started.md" })),
    Promise.resolve(headFor({ relativePath: "0.19/guide/getting-started.md" })),
  ]);
  for (const head of heads) {
    expect(head).toContainEqual([
      "link",
      { rel: "canonical", href: `https://cssdoc.dev/${latest}/guide/getting-started` },
    ]);
    expect(head).toContainEqual(["meta", { name: "robots", content: "noindex, follow" }]);
  }

  await expect(
    headFor({ relativePath: `${latest}/guide/getting-started.md` }),
  ).resolves.not.toContainEqual(["meta", { name: "robots", content: "noindex, follow" }]);
});

test("archive pages without a current counterpart omit the canonical link", async () => {
  const head = await headFor({ relativePath: "0.18/guide/modifier-conventions.md" });

  expect(head.some(([tag, attributes]) => tag === "link" && attributes.rel === "canonical")).toBe(
    false,
  );
  expect(head).toContainEqual([
    "meta",
    { property: "og:url", content: "https://cssdoc.dev/0.18/guide/modifier-conventions" },
  ]);
  expect(head).toContainEqual(["meta", { name: "robots", content: "noindex, follow" }]);
});

test("preview pages link to the current release only when the page exists there", async () => {
  vi.resetModules();
  vi.doMock(import("../.vitepress/versions/versions-node.ts"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      docsVersions: {
        ...original.docsVersions,
        next: "next",
        versions: {
          ...original.docsVersions.versions,
          next: { release: "1.0.0-beta.1", label: "1.0.0 (next)" },
        },
      },
    };
  });
  try {
    const { pageMetadata } = await import("../.vitepress/config/seo.ts");
    const head = (relativePath) =>
      pageMetadata("https://cssdoc.dev")({
        pageData: { relativePath, title: "Page", description: "", frontmatter: {} },
        siteData: { title: "Site", description: "Site description" },
      });
    const canonical = (entries) =>
      entries.find(([tag, attributes]) => tag === "link" && attributes.rel === "canonical");
    const shared = head("next/guide/getting-started.md");

    expect(canonical(shared)).toEqual([
      "link",
      { rel: "canonical", href: `https://cssdoc.dev/${latest}/guide/getting-started` },
    ]);
    expect(shared).toContainEqual(["meta", { name: "robots", content: "noindex, follow" }]);

    const previewOnly = head("next/guide/preview-only-test.md");

    expect(canonical(previewOnly)).toBeUndefined();
    expect(previewOnly).toContainEqual(["meta", { name: "robots", content: "noindex, follow" }]);
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
    vi.resetModules();
  }
});

test("the sitemap contains only current-release pages and no version alternates", async () => {
  const items = await config.sitemap.transformItems([
    { url: "0.18/guide/authoring", links: [{ lang: "en", url: "0.18/guide/authoring" }] },
    { url: `${latest}/guide/authoring`, links: [{ lang: "en", url: "next/guide/authoring" }] },
    { url: "next/guide/authoring" },
  ]);

  expect(items).toEqual([{ url: `${latest}/guide/authoring`, links: [] }]);
});

test("Shiki applies diagnostic highlights and grammar production anchors", async () => {
  const markdown = await createMarkdownRenderer(process.cwd(), config.markdown);

  await expect(
    markdown.renderAsync('```css diagnostic-warning=".card"\n.card {}\n```'),
  ).resolves.toContain("cssdoc-example-warning");
  await expect(
    markdown.renderAsync('```css diagnostic-error=".missing"\n.card {}\n```'),
  ).rejects.toThrow("Diagnostic target missing");
  await expect(markdown.renderAsync("```grammarkdown\nIdentifier : Name\n```")).resolves.toContain(
    'id="production-identifier"',
  );
  await expect(markdown.renderAsync("```grammarkdown\n   Name\n```")).resolves.not.toContain(
    'id="production-',
  );
  await expect(markdown.renderAsync("```css\n.card {}\n```")).resolves.not.toContain(
    "cssdoc-example-warning",
  );
});

test("the diagnostic transformer accepts examples without Shiki metadata", () => {
  const options = {};

  config.markdown.codeTransformers[0].preprocess(".card {}", options);

  expect(options.decorations).toBeUndefined();
});

test("the configured Markdown plugin renders Mermaid fences", async () => {
  const markdown = await createMarkdownRenderer(process.cwd());
  config.markdown.config(markdown);

  expect(markdown.render("```mermaid\nflowchart LR\n A --> B\n```")).toContain("vitepress-mermaid");
});

test("frozen navigation leaves link prefixes to the version plugin", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      readFileSync(path, ...args) {
        return String(path).endsWith("/current/snapshot/sidebar.json")
          ? JSON.stringify({
              "/": [{ text: "Frozen guides", items: [{ link: "/guide/introduction" }] }],
            })
          : original.readFileSync(path, ...args);
      },
    };
  });

  try {
    const { default: resolveConfig } = await import("../.vitepress/config.ts");
    const frozen = resolveConfig({ command: "build", mode: "production" });
    const [group] = frozen.locales[latest].themeConfig.sidebar[latest];

    expect(group.base).toBe(`/${latest}/`);
    expect(group.items[0].link).toBe("/guide/introduction");
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("the site rejects an archive missing from the registry", async () => {
  vi.resetModules();
  vi.doMock(import("../.vitepress/versions/versions-node.ts"), () => ({
    docsVersions: {
      latest: "0.20",
      versions: {
        "0.20": { label: "0.20" },
      },
    },
  }));
  try {
    await expect(
      import("../.vitepress/config.ts").then(({ default: resolveConfig }) =>
        resolveConfig({ command: "build", mode: "production" }),
      ),
    ).rejects.toThrow("Unregistered documentation archive:");
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
    vi.resetModules();
  }
});

test("the site rejects an archive directory assigned to the current version", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      readdirSync: (path, ...args) =>
        String(path).endsWith("/docs/archive")
          ? [{ name: latest, isDirectory: () => true }]
          : original.readdirSync(path, ...args),
    };
  });
  try {
    await expect(import("../.vitepress/config/versions.ts")).rejects.toThrow(
      `Unregistered documentation archive: ${latest}`,
    );
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("the site ignores non-directory archive entries and missing generated API navigation", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      existsSync: (path) =>
        !String(path).endsWith("/api/packages/typedoc-sidebar.json") && original.existsSync(path),
      readdirSync: (path, ...args) =>
        String(path).endsWith("/docs/archive")
          ? [{ name: "README.md", isDirectory: () => false }]
          : original.readdirSync(path, ...args),
    };
  });
  try {
    const { apiSidebar } = await import("../.vitepress/config/versions.ts");

    expect(apiSidebar).toEqual([]);
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

/** Serves a navigation snapshot for the current line, which the checkout may not carry yet. */
const currentNavSnapshot = [
  { text: "Guides", link: "/guide/introduction" },
  { text: "API", link: "/api/" },
  { text: "Reference", link: "/guide/reference" },
  { text: "Playground", link: "/guide/playground" },
];

test("each frozen line restores its navigation snapshot unchanged", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    const current = (path) => String(path).endsWith("/current/snapshot/nav.json");
    return {
      ...original,
      existsSync: (path) => current(path) || original.existsSync(path),
      readFileSync: (path, ...args) =>
        current(path) ? JSON.stringify(currentNavSnapshot) : original.readFileSync(path, ...args),
    };
  });
  const prefixed = (version, items) => [
    ...items.map(({ text, link }) => ({ text, link: `/${version}${link}` })),
    { component: "VersionSwitcher" },
  ];
  const archived = [
    { text: "Guides", link: "/guide/introduction" },
    { text: "Packages", link: "/guide/packages" },
    { text: "API reference", link: "/reference/" },
  ];
  try {
    const { default: resolveConfig } = await import("../.vitepress/config.ts");
    const site = resolveConfig({ command: "build", mode: "production" });

    expect(site.locales["0.18"].themeConfig.nav).toEqual(prefixed("0.18", archived));
    expect(site.locales["0.19"].themeConfig.nav).toEqual(prefixed("0.19", archived));
    expect(site.locales[latest].themeConfig.nav).toEqual(prefixed(latest, currentNavSnapshot));
    expect(site.locales.root.themeConfig.nav).toEqual(prefixed(latest, currentNavSnapshot));
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("an archive without a navigation snapshot fails the build", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      existsSync: (path) =>
        !String(path).endsWith("/archive/0.19/snapshot/nav.json") && original.existsSync(path),
    };
  });
  try {
    await expect(
      import("../.vitepress/config.ts").then(({ default: resolveConfig }) =>
        resolveConfig({ command: "build", mode: "production" }),
      ),
    ).rejects.toThrow("Missing frozen navigation for 0.19");
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("the current version uses workspace navigation when its snapshot is absent", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      existsSync: (path) =>
        !String(path).endsWith("/current/snapshot/nav.json") && original.existsSync(path),
    };
  });
  try {
    const { frozenNav } = await import("../.vitepress/config/versions.ts");

    expect(frozenNav(latest)).toBeUndefined();
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("the preview uses workspace navigation instead of a frozen snapshot", async () => {
  vi.resetModules();
  vi.doMock(import("../.vitepress/versions/versions-node.ts"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      docsVersions: {
        ...original.docsVersions,
        next: "next",
        versions: {
          ...original.docsVersions.versions,
          next: { label: "Next", release: "1.0.0-beta.1" },
        },
      },
    };
  });
  try {
    const { frozenNav } = await import("../.vitepress/config/versions.ts");

    expect(frozenNav("next")).toBeUndefined();
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
    vi.resetModules();
  }
});

test.each(["null", "[]", '"invalid"'])(
  "rejects a frozen sidebar snapshot that is not an object: %s",
  async (snapshot) => {
    vi.resetModules();
    vi.doMock(import("node:fs"), async (importOriginal) => {
      const original = await importOriginal();
      return {
        ...original,
        readFileSync: (path, ...args) =>
          String(path).endsWith("/current/snapshot/sidebar.json")
            ? snapshot
            : original.readFileSync(path, ...args),
      };
    });
    try {
      const { frozenSidebars } = await import("../.vitepress/config/versions.ts");

      expect(() => frozenSidebars()).toThrow(`Invalid frozen navigation for ${latest}`);
    } finally {
      vi.doUnmock("node:fs");
      vi.resetModules();
    }
  },
);

test("a missing modern navigation snapshot fails instead of falling back to legacy", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      readFileSync(path, ...args) {
        if (String(path).endsWith("/current/snapshot/sidebar.json")) {
          throw new Error("Missing modern snapshot");
        }
        return original.readFileSync(path, ...args);
      },
    };
  });
  try {
    await expect(
      import("../.vitepress/config.ts").then(({ default: resolveConfig }) =>
        resolveConfig({ command: "build", mode: "production" }),
      ),
    ).rejects.toThrow("Missing modern snapshot");
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});
