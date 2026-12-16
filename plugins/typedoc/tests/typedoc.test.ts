import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { parseCssDocs } from "@cssdoc/core";
import type { BuildCssApiOptions } from "@cssdoc/markdown";
import { Application } from "typedoc";
import { expect, test } from "vite-plus/test";

import { TYPEDOC_SIDEBAR_FILE, emitCssApi, load, mergeCssSidebar } from "../src/index.ts";

const CSS = `
/**
 * @component button - The primary action control.
 */
.button { color: red; }
`;
const tsconfig = fileURLToPath(new URL("../../../docs/tsconfig.typedoc.json", import.meta.url));

test("emitCssApi renders dynamic part families from embedded CSS", () => {
  const css =
    "/** @component card\n * @part .card__item-* - Dynamic items.\n */\nconst style = css`.card {} .card__item-${name} {}`;";
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-parts-"));
  try {
    emitCssApi({ outputDirectory: out, css, sourceKey: "card.js", lang: "js" });

    expect(readFileSync(join(out, "css", "card.md"), "utf8")).toContain(
      "| `.card__item-*` | Dynamic items. |",
    );
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("emitCssApi forwards the embedded interpolation resolver", () => {
  const css = "/** @component card */ const style = css`.card {} .card--${size} {}`;";
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-interpolation-"));
  try {
    const result = emitCssApi({
      outputDirectory: out,
      css,
      sourceKey: "card.js",
      lang: "js",
      resolveInterpolations: (_source, projection) =>
        projection.interpolations.map((range) => ({ ...range, kind: "literal", value: "big" })),
    });

    expect(result.entries[0].modifiers.map(({ name }) => name)).toEqual(["card--big"]);
    expect(readFileSync(join(out, "css", "card.md"), "utf8")).toContain("card--big");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("emitCssApi forwards the JavaScript template scanner", () => {
  const css = "/** @component card */ const style = css`.card {}`;";
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-scanner-"));
  const start = css.indexOf("`") + 1;
  const end = css.lastIndexOf("`");
  let calls = 0;
  try {
    const result = emitCssApi({
      outputDirectory: out,
      css,
      sourceKey: "card.js",
      lang: "js",
      scanJavaScript: () => {
        calls++;
        return {
          regions: [{ start, end, host: "js", dialect: "css" }],
          masks: [],
          comments: [{ start: 0, end: css.indexOf("*/") + 2 }],
        };
      },
    });

    expect(calls).toBeGreaterThan(0);
    expect(result.entries.map(({ name }) => name)).toEqual(["card"]);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("emitCssApi forwards host template metadata", () => {
  const css = "/** @component card */ const Card = css`.card {}`;";
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-metadata-"));
  try {
    const result = emitCssApi({
      outputDirectory: out,
      css,
      sourceKey: "card.js",
      lang: "js",
      applyTemplateMetadata: (_source, _projection, entries) =>
        entries.map((entry) => ({
          ...entry,
          source: {
            ...entry.source,
            binding: { name: "Card", kind: "component", exportedNames: [] },
          },
        })),
    });

    expect(result.entries[0].source?.binding?.name).toBe("Card");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("TypeDoc validates the registered modifier precedence option", async () => {
  const app = await Application.bootstrap({ plugin: [], tsconfig });
  load(app);

  expect(app.options.getValue("cssdocGlobalPrecedence")).toBe("base");

  app.options.setValue("cssdocGlobalPrecedence", "global");

  expect(app.options.getValue("cssdocGlobalPrecedence")).toBe("global");
  expect(() => app.options.setValue("cssdocGlobalPrecedence", "invalid")).toThrow(
    "cssdocGlobalPrecedence",
  );
});

test("emitCssApi rejects legacy path arrays", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-source-"));
  try {
    expect(() => {
      Reflect.apply(emitCssApi, undefined, [{ outputDirectory: out, css: ["components.css"] }]);
    }).toThrow(/single source string/u);

    writeFileSync(join(out, "cssdoc.json"), '{"configVersion": 1}');
    writeFileSync(join(out, "components.css"), CSS);
    const project = loadProject(CssDocConfigFile.loadFile(join(out, "cssdoc.json")));
    const { index } = project.workspace.sources[0];

    expect(emitCssApi({ outputDirectory: out, index }).entries[0].source?.file).toBe(
      "components.css",
    );
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("emitCssApi rejects malformed nested sidebar nodes without overwriting the sidebar", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-invalid-sidebar-"));
  try {
    const cssPath = join(out, "components.css");
    const sidebarPath = join(out, TYPEDOC_SIDEBAR_FILE);
    const original = JSON.stringify([{ text: "Modules", items: [{ text: 9 }] }]);
    writeFileSync(cssPath, CSS);
    writeFileSync(sidebarPath, original);

    expect(() =>
      emitCssApi({
        outputDirectory: out,
        css: readFileSync(cssPath, "utf8"),
        sourceKey: "fixture.css",
      }),
    ).toThrow("Invalid sidebar");
    expect(readFileSync(sidebarPath, "utf8")).toBe(original);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("emitCssApi forwards a resolved project and source-qualified destinations", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-project-"));
  try {
    const configPath = join(out, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(join(out, "first.css"), "/** @component shared - First. */ .shared {}");
    writeFileSync(join(out, "second.css"), "/** @component shared - Second. */ .shared {}");
    writeFileSync(join(out, TYPEDOC_SIDEBAR_FILE), "[]");
    const configFile = CssDocConfigFile.loadFile(configPath);
    const project = loadProject(configFile);
    const result = emitCssApi({
      outputDirectory: out,
      project,
      configFile,
      destinations: {
        'source("first.css")::component:shared': "first/shared",
        'source("second.css")::component:shared': "second/shared",
      },
    });

    expect(result.entries).toHaveLength(2);
    expect(readFileSync(join(out, "css", "first", "shared.md"), "utf8")).toContain("First.");
    expect(readFileSync(join(out, "css", "second", "shared.md"), "utf8")).toContain("Second.");

    const sidebar = JSON.stringify(cssSidebarItems(join(out, TYPEDOC_SIDEBAR_FILE)));

    expect(sidebar).toContain("css/first/shared.md");
    expect(sidebar).toContain("css/second/shared.md");
    expect(() =>
      emitCssApi({ outputDirectory: out, project, css: "", sourceKey: "fixture.css" }),
    ).toThrow(/either a project/u);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

function cssSidebarItems(path: string): unknown[] {
  const sidebar: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(sidebar)) throw new TypeError("Expected a sidebar array");
  const entries: unknown[] = sidebar;
  const css = entries.find(
    (entry): entry is { text: unknown } =>
      typeof entry === "object" && entry !== null && "text" in entry && entry.text === "CSS",
  );
  if (!css || !("items" in css) || !Array.isArray(css.items)) {
    throw new Error("Expected CSS sidebar items");
  }
  return css.items;
}

test("emitCssApi forwards the configured Markdown example filter and honors an explicit override", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-examples-"));
  const cssPath = join(out, "button.css");
  const configPath = join(out, "cssdoc.json");
  writeFileSync(
    cssPath,
    `
/** @component button
 * @example docs, demo -
 * <button>Shared</button>
 * @example a11y -
 * <button>Audit fixture</button>
 * @example -
 * <button>Unlabeled</button>
 */
.button {}
`,
  );
  writeFileSync(
    configPath,
    JSON.stringify({
      configVersion: 1,
      render: { exampleFilters: { markdown: { labels: ["docs"] } } },
    }),
  );
  const options = {
    outputDirectory: out,
    css: readFileSync(cssPath, "utf8"),
    sourceKey: "fixture.css",
    configFile: CssDocConfigFile.loadFile(configPath),
  };
  const [page] = emitCssApi(options).pages;
  const markdown = readFileSync(page, "utf8");

  expect(markdown).toContain("&lt;button>Shared&lt;/button>");
  expect(markdown).toContain("&lt;button>Unlabeled&lt;/button>");
  expect(markdown).not.toContain("Audit fixture");
  expect(markdown).not.toContain("labels=[");

  writeFileSync(
    configPath,
    JSON.stringify({
      configVersion: 1,
      render: { exampleFilters: { markdown: "all" } },
    }),
  );
  emitCssApi({
    ...options,
    configFile: CssDocConfigFile.loadFile(configPath),
  });

  expect(readFileSync(page, "utf8")).toContain("Audit fixture");

  emitCssApi({ ...options, exampleFilter: null });

  expect(readFileSync(page, "utf8")).toContain("Audit fixture");

  emitCssApi({ ...options, exampleFilter: { labels: [], includeUnlabeled: false } });

  expect(readFileSync(page, "utf8")).not.toContain("## Examples");
});

test("mergeCssSidebar appends a CSS section and replaces a prior one with the same label", () => {
  const existing = [{ text: "Modules", items: [{ text: "core", link: "/api/core.md" }] }];
  const cssItems = [{ text: "Overview", link: "/api/css/" }];
  const merged = mergeCssSidebar(existing, "CSS", cssItems);

  expect(merged).toEqual([
    { text: "Modules", items: [{ text: "core", link: "/api/core.md" }] },
    { text: "CSS", collapsed: false, items: cssItems },
  ]);

  // Re-merging replaces the prior CSS section rather than duplicating it.
  const remerged = mergeCssSidebar(merged, "CSS", [{ text: "Overview", link: "/x/" }]);

  expect(remerged.filter((i) => i.text === "CSS")).toHaveLength(1);
});

test("emitCssApi renders CSS pages and merges them into an existing typedoc-sidebar.json", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-td-"));
  const cssPath = join(out, "components.css");
  writeFileSync(cssPath, CSS);
  // A stub of what typedoc-plugin-markdown / typedoc-vitepress-theme write.
  writeFileSync(
    join(out, TYPEDOC_SIDEBAR_FILE),
    JSON.stringify([{ text: "Modules", items: [] }], null, 2),
  );

  const result = emitCssApi({
    outputDirectory: out,
    css: readFileSync(cssPath, "utf8"),
    sourceKey: "fixture.css",
    baseHref: "/api/css/",
  });

  expect(result.sidebarMerged).toBe(true);
  expect(existsSync(join(out, "css", "button.md"))).toBe(true);
  expect(existsSync(join(out, "css", "index.md"))).toBe(true);

  const cssItems = cssSidebarItems(join(out, TYPEDOC_SIDEBAR_FILE));

  expect(cssItems[0]).toEqual({ text: "Overview", link: "/api/css/" });
});

test("emitCssApi still emits pages when no typedoc-sidebar.json is present", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-td-"));
  const cssPath = join(out, "c.css");
  writeFileSync(cssPath, CSS);
  const result = emitCssApi({
    outputDirectory: out,
    css: readFileSync(cssPath, "utf8"),
    sourceKey: "fixture.css",
  });

  expect(result.sidebarMerged).toBe(false);
  expect(existsSync(join(out, "css", "button.md"))).toBe(true);
});

test("emitCssApi forwards Markdown rendering and host options", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-forward-"));
  try {
    const source = join(out, "component.html");
    writeFileSync(
      source,
      `<style>
/** @component card - Card.
 * @sealed
 * @annotation 1 - Internal guidance.
 * @ref 1
 * @structure
 * .card { .label {} .widget {} }
 */
.card { color: var(--color-bg); }
.card .label {}
/** @component secret {@private} - Secret. */
.secret {}
</style>`,
    );
    writeFileSync(join(out, TYPEDOC_SIDEBAR_FILE), "[]");
    const result = emitCssApi({
      outputDirectory: out,
      css: readFileSync(source, "utf8"),
      sourceKey: "fixture.html",
      lang: "html",
      title: "Component catalog",
      intro: "Catalog introduction.",
      includePrivate: true,
      includeInternal: true,
      includeAnnotations: true,
      includeDecorators: true,
      importSnippet: () => "import card;",
      resolveSource: () => ({ label: "source", href: "https://example.test/card" }),
      resolveToken: (name) =>
        name === "--color-bg" ? { syntax: "<color>", value: "#fff" } : undefined,
      structureView: "text",
      providers: {
        entries: parseCssDocs("/** @component widget - A widget. */ .widget {}"),
        href: (name) => (name === "widget" ? "https://example.test/widget.md" : undefined),
      },
      destinations: { "component:card": "forms/card" },
    });
    const page = readFileSync(result.pages[0], "utf8");
    const index = readFileSync(result.indexPath, "utf8");

    expect(result.pages[0]).toBe(join(out, "css", "forms", "card.md"));
    expect(result.entries.map(({ name }) => name)).toContain("secret");
    expect(page).toContain("sealed");
    expect(page).toContain("## Annotations");
    expect(page).toContain("Internal guidance.");
    expect(page).toContain("[widget](https://example.test/widget.md)");
    expect(page).toContain("import card;");
    expect(page).toContain("https://example.test/card");
    expect(page).toContain("#fff");
    expect(page).toContain("```text");
    expect(page).not.toContain("```mermaid");
    expect(index).toContain("Component catalog");
    expect(index).toContain("Catalog introduction.");
    expect(JSON.stringify(cssSidebarItems(join(out, TYPEDOC_SIDEBAR_FILE)))).toContain(
      "css/forms/card.md",
    );
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

const sharedForwardingCases: Array<{
  name: string;
  options: Partial<BuildCssApiOptions>;
  includes: string;
  excludes?: string[];
  index?: boolean;
}> = [
  { name: "heading", options: { headingPrefix: "Styled" }, includes: "# Styled tabs" },
  {
    name: "sections",
    options: { sectionOrder: ["structure"] },
    includes: "## Structure",
    excludes: ["## Modifiers"],
  },
  {
    name: "structure",
    options: { structureView: "text" },
    includes: "```text",
    excludes: ["```mermaid"],
  },
  {
    name: "status",
    options: { classNames: { deprecated: "deprecated-marker" } },
    includes: '<span class="deprecated-marker">',
  },
  {
    name: "source",
    options: {
      resolveSource: () => ({ label: "Source code", href: "https://example.test/tabs" }),
    },
    includes: "[Source code](https://example.test/tabs)",
  },
  {
    name: "usage",
    options: { importSnippet: () => "import tabs;" },
    includes: "import tabs;",
  },
  {
    name: "examples",
    options: { exampleFilter: { labels: [], includeUnlabeled: false } },
    includes: "## Modifiers",
    excludes: ["## Examples"],
  },
  {
    name: "title",
    options: { title: "Style catalog" },
    includes: "# Style catalog",
    index: true,
  },
  {
    name: "intro",
    options: { intro: "Catalog introduction." },
    includes: "Catalog introduction.",
    index: true,
  },
];

test.each(sharedForwardingCases)("emitCssApi forwards $name for a shared scenario", (fixture) => {
  const configPath = fileURLToPath(
    new URL("../../../examples/tabs-bem/cssdoc.json", import.meta.url),
  );
  const configFile = CssDocConfigFile.loadFile(configPath);
  const project = loadProject(configFile);

  expect(project.messages).toEqual([]);
  expect(project.workspace.sources).toHaveLength(1);

  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-shared-"));
  try {
    const result = emitCssApi({
      ...fixture.options,
      outputDirectory: out,
      project,
      configFile,
    });
    const path = fixture.index ? result.indexPath : result.pages.at(0);
    if (path === undefined) throw new Error("Missing TypeDoc page.");
    const markdown = readFileSync(path, "utf8");

    expect(markdown).toContain(fixture.includes);

    for (const excluded of fixture.excludes ?? []) {
      expect(markdown).not.toContain(excluded);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("emitCssApi forwards includeInternal from explicit options and config", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-visibility-"));
  const cssPath = join(out, "visibility.css");
  const configPath = join(out, "cssdoc.json");
  writeFileSync(
    cssPath,
    `/** @component public-card */\n.public-card {}\n` +
      `/** @component author-note {@private} */\n.author-note {}`,
  );
  writeFileSync(
    configPath,
    JSON.stringify({ configVersion: 1, render: { includeInternal: true } }),
  );
  const options = {
    outputDirectory: out,
    css: readFileSync(cssPath, "utf8"),
    sourceKey: "fixture.css",
  };

  emitCssApi(options);

  expect(existsSync(join(out, "css", "author-note.md"))).toBe(false);

  emitCssApi({ ...options, configFile: CssDocConfigFile.loadFile(configPath) });

  expect(existsSync(join(out, "css", "author-note.md"))).toBe(true);

  emitCssApi({
    ...options,
    includeInternal: false,
    configFile: CssDocConfigFile.loadFile(configPath),
  });

  expect(existsSync(join(out, "css", "author-note.md"))).toBe(false);
});

const DEPRECATED_CSS = `
/**
 * @component box - A layout box.
 * @stage preview
 * @modifier -variant-old {@deprecated} {@replacement -variant-new} - Use the new variant.
 */
.box.-variant-new {}
.box.-variant-old {}
`;

test("emitCssApi forwards classNames for deprecation and custom release-stage markers", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-td-"));
  const cssPath = join(out, "box.css");
  writeFileSync(cssPath, DEPRECATED_CSS);

  emitCssApi({
    outputDirectory: out,
    css: readFileSync(cssPath, "utf8"),
    sourceKey: "fixture.css",
    classNames: {
      deprecated: "vendor-pill -color-warning",
      stage: { preview: "vendor-pill -color-info" },
    },
  });

  const page = readFileSync(join(out, "css", "box.md"), "utf8");

  expect(page).toContain(
    '<span class="vendor-pill -color-warning">Deprecated</span> Use the new variant.',
  );
  expect(page).toContain('<span class="vendor-pill -color-info">preview</span>');
});

const GROUP_CSS = `
/**
 * @component button - Primary action.
 */
.button {}

/**
 * @utility stacking - Depth utilities.
 * @group Plugins
 */
.stacking {}
`;

test("emitCssApi forwards groups so the CSS sidebar orders custom groups", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-td-"));
  const cssPath = join(out, "g.css");
  writeFileSync(cssPath, GROUP_CSS);
  writeFileSync(
    join(out, TYPEDOC_SIDEBAR_FILE),
    JSON.stringify([{ text: "Modules", items: [] }], null, 2),
  );

  emitCssApi({
    outputDirectory: out,
    css: readFileSync(cssPath, "utf8"),
    sourceKey: "fixture.css",
    baseHref: "/api/css/",
    groups: ["Plugins"],
  });

  const cssItems = cssSidebarItems(join(out, TYPEDOC_SIDEBAR_FILE));

  // Without forwarding, `groups` would no-op and Plugins would sort after Components (default order).
  expect(
    cssItems.map((item) => {
      if (typeof item !== "object" || item === null || !("text" in item)) {
        throw new Error("Expected a labeled sidebar item");
      }
      return item.text;
    }),
  ).toEqual(["Overview", "Plugins", "Components"]);
});

const VARIANT_CSS = `
/**
 * @component progress - An upload progress control.
 * @structure
 * @variant wrapped {
 *   label { progress {} }
 * }
 * @variant labelled {
 *   label {}
 *   progress {}
 * }
 */
.progress {}
`;

test("emitCssApi forwards structureVariantView so @variant blocks render as labelled sections", () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-td-"));
  const cssPath = join(out, "progress.css");
  writeFileSync(cssPath, VARIANT_CSS);

  emitCssApi({
    outputDirectory: out,
    css: readFileSync(cssPath, "utf8"),
    sourceKey: "fixture.css",
    structureVariantView: "sections",
  });

  const page = readFileSync(join(out, "css", "progress.md"), "utf8");

  // Without forwarding, `structureVariantView` would no-op and default to the combined-diagram view.
  expect(page).toContain("### Variant: wrapped");
  expect(page).toContain("### Variant: labelled");
});
