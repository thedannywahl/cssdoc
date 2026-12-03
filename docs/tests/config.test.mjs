import { mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { MarkdownExit } from "markdown-exit";
import { expect, test, vi } from "vite-plus/test";
import { createMarkdownRenderer } from "vitepress";

import config from "../.vitepress/config.ts";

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

test("the completed build enforces the site budget and reports large pages", async () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-site-config-"));
  const logger = { info: vi.fn(), warn: vi.fn() };
  try {
    const page = join(outDir, "index.html");
    writeFileSync(page, "x".repeat(60_001));
    await config.buildEnd({ outDir, logger });
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("60000-byte guideline"));
    truncateSync(page, 200_000_001);
    await expect(config.buildEnd({ outDir, logger })).rejects.toThrow("budget");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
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

test("current docs use their own tree while preview is inactive", () => {
  expect(config.rewrites("docs/current/guide/playground.md")).toBe("0.20/guide/playground.md");
  expect(config.rewrites("docs/current/reference/@cssdoc/core/functions/parseCssDocs.md")).toBe(
    "0.20/reference/@cssdoc/core/functions/parseCssDocs.md",
  );
  expect(config.themeConfig.versioning.routes["0.20"]).toContain(
    "0.20/reference/@cssdoc/core/functions/parseCssDocs.md",
  );
  expect(config.srcExclude).toContain("next/**");
  expect(config.themeConfig.versioning.versions).not.toContain("next");
  expect(config.srcExclude).toContain("releases/**");
  expect(config.srcExclude).toContain("README.md");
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
  try {
    const { default: preview } = await import("../.vitepress/config.ts");
    expect(preview.rewrites("docs/next/playground.md")).toBe("next/playground.md");
    expect(preview.themeConfig.versioning.versions).toContain("next");
    expect(preview.srcExclude).not.toContain("next/**");
    expect(preview.locales.next.themeConfig.nav).toContainEqual({
      text: "Playground",
      link: "/next/playground",
    });
    expect(preview.locales["0.20"].themeConfig.nav).toContainEqual({
      text: "Playground",
      link: "/0.20/guide/playground",
    });
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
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
    hasLegacySectionNavigation: () => false,
    legacyArchiveVersions: [],
  }));
  try {
    const { themeConfig } = await import("../.vitepress/config/theme.ts");
    expect(themeConfig.nav.root).toContainEqual({ text: "Playground", link: "/playground" });
    expect(themeConfig.nav["1.0"].some((item) => item.text === "Playground")).toBe(false);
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

test("the current frozen version keeps its original navigation and playground", () => {
  const { nav } = config.locales["0.20"].themeConfig;
  expect(nav).toContainEqual({ text: "API", link: "/0.20/api/" });
  expect(nav).toContainEqual({ text: "Reference", link: "/0.20/guide/reference" });
  expect(nav).toContainEqual({ text: "Playground", link: "/0.20/guide/playground" });
});

test("the 0.20 API and its frozen navigation come from the tagged release", () => {
  const reference = readFileSync(
    new URL("../current/reference/@cssdoc/core/functions/parseCssDocs.md", import.meta.url),
    "utf8",
  );
  const sidebar = JSON.parse(
    readFileSync(new URL("../current/snapshot/sidebar.json", import.meta.url)),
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
  expect(config.themeConfig.versioning.latestVersion).toBe("0.20");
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

test("per-page metadata uses canonical clean URLs and page-specific content", () => {
  expect(headFor({})).toContainEqual([
    "link",
    { rel: "canonical", href: "https://cssdoc.dev/guide/setup" },
  ]);
  expect(
    headFor({ relativePath: "guide/index.md", frontmatter: { title: "Custom" } }),
  ).toContainEqual(["meta", { property: "og:title", content: "Custom" }]);
  expect(headFor({ relativePath: "index.md", frontmatter: { layout: "home" } })).toContainEqual([
    "link",
    { rel: "canonical", href: "https://cssdoc.dev/" },
  ]);
  expect(headFor({ title: "", description: "" })).toContainEqual([
    "meta",
    { property: "og:description", content: "Site description" },
  ]);
  expect(headFor({ title: "", description: "" })).toContainEqual([
    "meta",
    { property: "og:title", content: "Site" },
  ]);
  expect(() => headFor({ frontmatter: { title: 1 } })).toThrow("title must be a string");
  expect(() => headFor({ frontmatter: { description: false } })).toThrow(
    "description must be a string",
  );
});

test("archive pages point search engines to the current release", () => {
  for (const version of ["0.18", "0.19"]) {
    const head = headFor({ relativePath: `${version}/guide/authoring.md` });
    expect(head).toContainEqual([
      "link",
      { rel: "canonical", href: "https://cssdoc.dev/0.20/guide/authoring" },
    ]);
    expect(head).toContainEqual(["meta", { name: "robots", content: "noindex, follow" }]);
  }
  expect(headFor({ relativePath: "0.20/guide/authoring.md" })).not.toContainEqual([
    "meta",
    { name: "robots", content: "noindex, follow" },
  ]);
});

test("the sitemap contains only current-release pages and no version alternates", async () => {
  const items = await config.sitemap.transformItems([
    { url: "0.18/guide/authoring", links: [{ lang: "en", url: "0.18/guide/authoring" }] },
    { url: "0.20/guide/authoring", links: [{ lang: "en", url: "1.0.0/guide/authoring" }] },
    { url: "1.0.0/guide/authoring" },
  ]);
  expect(items).toEqual([{ url: "0.20/guide/authoring", links: [] }]);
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
});

test("the configured Markdown plugin renders Mermaid fences", () => {
  const markdown = new MarkdownExit();
  config.markdown.config(markdown);
  expect(markdown.render("```mermaid\nflowchart LR\n A --> B\n```")).toContain("vitepress-mermaid");
});

test("frozen navigation leaves link prefixes to the version plugin", async () => {
  vi.resetModules();
  vi.doMock(import("../.vitepress/versions/versions-node.ts"), () => ({
    docsVersions: {
      latest: "1.0.0",
      versions: {
        0.18: {
          label: "0.18",
          path: "archive/0.18",
          runtime: "0.18",
        },
        0.19: {
          label: "0.19",
          path: "archive/0.19",
          runtime: "0.19",
        },
        "1.0.0": {
          label: "1.0.0",
          path: "current",
          runtime: "releases/1.0.0/playground/dist/playground.js",
        },
      },
    },
  }));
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
    const { default: frozen } = await import("../.vitepress/config.ts");
    const [group] = frozen.locales["1.0.0"].themeConfig.sidebar["1.0.0"];
    expect(group.base).toBe("/1.0.0/");
    expect(group.items[0].link).toBe("/guide/introduction");
    expect(frozen.srcExclude).toContain("next/**");
    expect(frozen.srcExclude).toContain("reference/**");
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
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
        "0.20": { label: "0.20", path: "current", runtime: "0.20" },
      },
    },
  }));
  try {
    await expect(import("../.vitepress/config.ts")).rejects.toThrow(
      "Unregistered documentation archive:",
    );
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
    vi.resetModules();
  }
});

test("legacy navigation follows frozen page layout", async () => {
  vi.resetModules();
  vi.doMock(import("../.vitepress/versions/versions-node.ts"), () => ({
    docsVersions: {
      latest: "0.20",
      versions: {
        0.18: {
          label: "0.18",
          path: "archive/0.18",
          runtime: "0.18",
        },
        0.19: {
          label: "0.19",
          path: "archive/0.19",
          runtime: "0.19",
        },
        "0.20": { label: "0.20", path: "current", runtime: "0.20" },
      },
    },
  }));
  try {
    const { default: site } = await import("../.vitepress/config.ts");
    expect(site.locales["0.19"].themeConfig.nav).toContainEqual({
      text: "API reference",
      link: "/0.19/reference/",
    });
    expect(site.locales["0.18"].themeConfig.nav).toContainEqual({
      text: "API reference",
      link: "/0.18/reference/",
    });
  } finally {
    vi.doUnmock("../.vitepress/versions/versions-node.ts");
    vi.resetModules();
  }
});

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
    await expect(import("../.vitepress/config.ts")).rejects.toThrow("Missing modern snapshot");
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});
