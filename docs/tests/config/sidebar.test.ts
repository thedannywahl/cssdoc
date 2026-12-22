import { globSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, test } from "vite-plus/test";
import type { DefaultTheme } from "vitepress";

import { createSidebars, withPackageSidebar } from "../../.vitepress/config/sidebar.js";

type Item = DefaultTheme.SidebarItem;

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
  {
    text: "@cssdoc/html",
    link: "/api/packages/@cssdoc/html/",
    items: [
      {
        text: "Functions",
        items: [{ text: "buildHtml", link: "/api/packages/@cssdoc/html/functions/buildHtml.md" }],
      },
    ],
  },
  {
    text: "@cssdoc/regex",
    link: "/api/packages/@cssdoc/regex/",
    items: [
      {
        text: "Variables",
        items: [{ text: "ALPHA", link: "/api/packages/@cssdoc/regex/variables/ALPHA.md" }],
      },
    ],
  },
  {
    text: "@cssdoc/codemirror",
    link: "/api/packages/@cssdoc/codemirror/",
    items: [{ text: "Functions", items: [{ text: "cssdocHighlight", link: "/highlight.md" }] }],
  },
  { text: "@cssdoc/new-package", link: "/api/packages/@cssdoc/new-package/" },
];

const find = (items: Item[], text: string): Item | undefined => {
  for (const item of items) {
    if (item.text === text) return item;
    const child = find(item.items ?? [], text);
    if (child) return child;
  }
  return undefined;
};

// Match VitePress's multi-sidebar route selection, including its stable slash-count ordering.
const sidebarFor = (routes: Record<string, Item[]>, path: string): Item[] => {
  const key = Object.keys(routes)
    .sort((a, b) => b.split("/").length - a.split("/").length)
    .find((prefix) => path.startsWith(prefix));
  return key ? routes[key] : [];
};

function typedocEntryPoints(docs: string): string[] {
  const config: unknown = JSON.parse(readFileSync(resolve(docs, "typedoc.json"), "utf8"));
  if (
    typeof config !== "object" ||
    config === null ||
    !("entryPoints" in config) ||
    !Array.isArray(config.entryPoints) ||
    !config.entryPoints.every((entry: unknown) => typeof entry === "string")
  ) {
    throw new TypeError("typedoc.json needs string entryPoints");
  }
  return config.entryPoints;
}

function packageExports(root: string, manifest: string): { name: string; exports: object } {
  const pkg: unknown = JSON.parse(readFileSync(resolve(root, manifest), "utf8"));
  if (typeof pkg !== "object" || pkg === null || !("name" in pkg) || typeof pkg.name !== "string") {
    throw new TypeError(`${manifest} needs a package name`);
  }
  const exports =
    "exports" in pkg && typeof pkg.exports === "object" && pkg.exports !== null ? pkg.exports : {};
  return { name: pkg.name, exports };
}

describe("createSidebars guide navigation", () => {
  test("groups guides by task and keeps API and reference reachable", () => {
    const sidebar = sidebarFor(createSidebars(generated), "/guide/setup/config.html");

    expect(sidebar.map(({ text }) => text).filter(Boolean)).toEqual([
      "Overview",
      "Write CSS docs",
      "Publish and export",
      "Set up your project",
    ]);
    expect(
      find(find(sidebar, "Write CSS docs")?.items ?? [], "Describe variants and states")?.link,
    ).toBe("/guide/write/variants-and-states");
    expect(
      find(find(sidebar, "Publish and export")?.items ?? [], "Publish alongside TypeDoc")?.link,
    ).toBe("/guide/publish/publish-with-typedoc");
    expect(find(sidebar, "Configure cssdoc")).toMatchObject({ link: "/guide/setup/config" });
    expect(find(sidebar, "Migrate to 1.0")).toMatchObject({ link: "/guide/migrating-to-1" });
    expect(find(sidebar, "API")).toMatchObject({ link: "/api/" });
    expect(find(sidebar, "Reference")).toMatchObject({ link: "/reference/" });
  });
});

describe("TypeDoc sidebar links", () => {
  test("documents every public JavaScript subpath under its package name", () => {
    const docs = fileURLToPath(new URL("../../", import.meta.url));
    const root = resolve(docs, "..");
    const entryPoints = typedocEntryPoints(docs);
    const manifests = globSync(
      [
        "packages/*/package.json",
        "emitters/*/package.json",
        "generators/*/package.json",
        "plugins/*/package.json",
        "syntaxes/*/*/package.json",
        "servers/language-server/package.json",
      ],
      { cwd: root },
    );
    for (const manifest of manifests) {
      const pkg = packageExports(root, manifest);
      for (const [subpath, target] of Object.entries(pkg.exports)) {
        if (subpath === "." || typeof target !== "string" || !target.endsWith(".mjs")) continue;
        const source = resolve(root, manifest, "..", "src", `${subpath.slice(2)}.ts`);

        expect(entryPoints.map((entry) => resolve(docs, entry))).toContain(source);
        expect(readFileSync(source, "utf8")).toContain(`@module \\${pkg.name}/${subpath.slice(2)}`);
      }
    }
  });

  test("are rooted at the version, so the versioned base isn't applied twice", () => {
    const docs = fileURLToPath(new URL("../../", import.meta.url));
    const config: unknown = JSON.parse(readFileSync(resolve(docs, "typedoc.json"), "utf8"));
    if (
      config === null ||
      typeof config !== "object" ||
      !("docsRoot" in config) ||
      typeof config.docsRoot !== "string" ||
      !("out" in config) ||
      typeof config.out !== "string"
    ) {
      throw new TypeError("typedoc.json needs docsRoot and out");
    }
    // typedoc-vitepress-theme prefixes each link with the output path relative to docsRoot.
    const prefix = relative(resolve(docs, config.docsRoot), resolve(docs, config.out));

    expect(prefix.split("\\").join("/")).toBe("api/packages");
  });
});

describe("createSidebars reference navigation", () => {
  test("shows the same grouped navigation on all reference pages", () => {
    const routes = createSidebars(generated);
    const reference = sidebarFor(routes, "/reference/index.html");

    expect(reference.map(({ text }) => text).filter(Boolean)).toEqual([
      "Authoring",
      "Project behavior",
      "Specification",
    ]);
    expect(find(reference, "Guides")).toMatchObject({ link: "/guide/" });
    expect(find(reference, "API")).toMatchObject({ link: "/api/" });
    expect(find(reference, "Reference")).toMatchObject({ link: "/reference/" });
    expect(find(reference, "Language server")).toMatchObject({
      link: "/reference/project/language-server",
    });
    expect(find(reference, "Authoring")?.items?.map(({ text }) => text)).toEqual([
      "Doc-comment tags",
      "Selectors and structure",
      "Prose and examples",
      "References and links",
      "Inheritance and membership",
      "Properties and tokens",
    ]);
    expect(find(reference, "Project behavior")?.items?.map(({ text }) => text)).toEqual([
      "Configuration",
      "Parsing settings",
      "Lint settings",
      "Render settings",
      "Sources and providers",
      "Command line",
      "Migration and recovery",
      "Outputs",
      "Integrations",
      "Syntax highlighting",
      "Lint rules and diagnostics",
      "Language server",
      "Embedded CSS support",
    ]);
    expect(find(reference, "Specification")?.items).toEqual([
      { text: "Configuration format", link: "/reference/specification/config-format" },
      { text: "Model format", link: "/reference/specification/model-format" },
      { text: "Formal grammar", link: "/reference/specification/grammar" },
      { text: "Regex patterns", link: "/reference/specification/patterns" },
    ]);

    for (const group of reference.filter(({ text }) => text)) {
      for (const item of group.items ?? []) {
        if (item.link === undefined) throw new Error("Reference item is missing its link");

        expect(sidebarFor(routes, `${item.link}.html`)).toBe(reference);
      }
    }
  });
});

describe("createSidebars package navigation", () => {
  test("lists the package catalog with the API pages", () => {
    const routes = createSidebars(generated);
    const overview = sidebarFor(routes, "/api/index.html");

    expect(sidebarFor(routes, "/api/packages/index.html")).toBe(overview);
    expect(find(overview, "API")?.link).toBe("/api/");
    expect(find(overview, "Reference")?.link).toBe("/reference/");
  });

  test.each([
    ["/guide/setup/config.html", "Guides", "/guide/"],
    ["/api/packages/@cssdoc/core/", "API", "/api/"],
    ["/reference/authoring/doc-comment-tags.html", "Reference", "/reference/"],
  ])("%s keeps area links and expanded top-level sections", (path, active, landing) => {
    const sidebar = sidebarFor(createSidebars(generated), path);

    expect(sidebar.filter((item) => !item.text).flatMap((item) => item.items ?? [])).toEqual([
      { text: "Guides", link: "/guide/" },
      { text: "API", link: "/api/" },
      { text: "Reference", link: "/reference/" },
    ]);

    const areaIndex = sidebar.findIndex((item) =>
      item.items?.some((child) => child.text === active),
    );
    const area = find(sidebar, active);
    const groups = sidebar.filter((item) => item.text);

    expect(area?.link).toBe(landing);
    expect(groups.length).toBeGreaterThan(0);
    expect(sidebar[areaIndex + 1]).toBe(groups[0]);
    expect(
      groups.every(
        (group) => group.collapsed === false && group.items !== undefined && group.items.length > 0,
      ),
    ).toBe(true);
  });
});

/** Finds the named sidebar item and asserts that its category remains visible. */
function expectSidebarCategory(sidebar: ReturnType<typeof sidebarFor>, category: string): void {
  const item = find(sidebar, category);

  expect(item?.items).toBeDefined();
  expect(item?.items?.every((entry) => entry.link)).toBe(true);
}

describe("active package navigation", () => {
  test("keeps the catalog and guide links in the overview", () => {
    const routes = withPackageSidebar(
      createSidebars(generated),
      generated,
      "/api/packages/@cssdoc/core/",
    );
    const overview = sidebarFor(routes, "/api/index.html");

    expect(find(overview, "Model and providers")?.items).toEqual([
      { text: "@cssdoc/core", link: "/api/packages/@cssdoc/core/" },
      { text: "@cssdoc/regex", link: "/api/packages/@cssdoc/regex/" },
    ]);
    expect(find(overview, "@cssdoc/core")?.items).toBeUndefined();
    expect(find(overview, "Syntax highlighting guide")).toBeUndefined();
    expect(find(sidebarFor(routes, "/guide/"), "Set up syntax highlighting")?.link).toBe(
      "/guide/setup/syntax-highlighting",
    );
    expect(find(overview, "Syntax highlighting")?.items?.[0]?.link).toBe(
      "/api/packages/@cssdoc/codemirror/",
    );
    expect(find(overview, "Other")?.items).toEqual([
      { text: "@cssdoc/new-package", link: "/api/packages/@cssdoc/new-package/" },
    ]);
  });

  test("shows core symbols only for the active package and keeps categories collapsible", () => {
    const routes = withPackageSidebar(
      createSidebars(generated),
      generated,
      "/api/packages/@cssdoc/core/",
    );
    const core = sidebarFor(routes, "/api/packages/@cssdoc/core/functions/parseCssDocs.html");

    expect(find(core, "@cssdoc/core")?.link).toBe("/api/packages/@cssdoc/core/");
    expect(find(core, "@cssdoc/core")?.collapsed).toBe(false);
    expect(find(core, "Functions")?.collapsed).toBe(true);

    expectSidebarCategory(core, "Functions");

    expect(find(core, "parseCssDocs")?.link).toBe(
      "/api/packages/@cssdoc/core/functions/parseCssDocs.md",
    );
    expect(sidebarFor(routes, "/api/packages/@cssdoc/core/")).toBe(core);
    expect(sidebarFor(routes, "/api/packages/@cssdoc/core/index.html")).toBe(core);
    expect(find(core, "buildHtml")).toBeUndefined();
  });

  test("shows regex symbols without core symbols", () => {
    const regex = sidebarFor(
      withPackageSidebar(createSidebars(generated), generated, "/api/packages/@cssdoc/regex/"),
      "/api/packages/@cssdoc/regex/variables/ALPHA.html",
    );

    expect(find(regex, "@cssdoc/regex")?.link).toBe("/api/packages/@cssdoc/regex/");
    expect(find(regex, "ALPHA")?.link).toBe("/api/packages/@cssdoc/regex/variables/ALPHA.md");
    expect(find(regex, "parseCssDocs")).toBeUndefined();
  });

  test("shows syntax highlighting symbols for their active package", () => {
    expect(
      find(
        sidebarFor(
          withPackageSidebar(
            createSidebars(generated),
            generated,
            "/api/packages/@cssdoc/codemirror/",
          ),
          "/api/packages/@cssdoc/codemirror/functions/highlight.html",
        ),
        "cssdocHighlight",
      )?.link,
    ).toBe("/highlight.md");
  });
});

describe("package subpaths and empty navigation", () => {
  test("selects subpath navigation without leaking its parent package's symbols", () => {
    const nested: Item[] = [
      {
        text: "Packages",
        items: [
          ...generated,
          {
            text: "@cssdoc/core/lite",
            link: "/api/packages/@cssdoc/core/lite/",
            items: [
              {
                text: "Functions",
                items: [
                  {
                    text: "parseLite",
                    link: "/api/packages/@cssdoc/core/lite/functions/parseLite.md",
                  },
                ],
              },
            ],
          },
        ],
      },
    ];
    const routes = withPackageSidebar(
      createSidebars(nested),
      nested,
      "/api/packages/@cssdoc/core/lite/functions/parseLite.html",
    );
    const lite = sidebarFor(routes, "/api/packages/@cssdoc/core/lite/functions/parseLite.html");

    expect(find(lite, "@cssdoc/core/lite")?.collapsed).toBe(false);
    expect(find(lite, "parseLite")).toBeDefined();
    expect(find(lite, "parseCssDocs")).toBeUndefined();
    expect(find(lite, "@cssdoc/core")?.items).toBeUndefined();
  });

  test("works without generated TypeDoc data and does not mutate it", () => {
    const before = structuredClone(generated);

    expect(find(sidebarFor(createSidebars([]), "/api/index.html"), "API")?.link).toBe("/api/");

    createSidebars(generated);

    expect(generated).toEqual(before);
  });

  test("ignores empty generated groups without a link or children", () => {
    const sidebar = createSidebars([{ text: "empty" }])["/api/"];

    expect(find(sidebar, "empty")).toBeUndefined();
  });
});
