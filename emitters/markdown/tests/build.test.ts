import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { buildCssApi } from "../src/build.ts";

test("builds membership links from resolved and implied relationships", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-membership-md-"));
  try {
    buildCssApi({
      css: `/** @component parent
 * @member disputed
 * @member child {@restricted}
 */ .parent {}
/** @component other */ .other {}
/** @component disputed
 * @memberOf other
 */ .disputed {}
/** @component parent.item */ .parent-item {}
/** @component child */ .child {}`,
      sourceKey: "components.css",
      outDir,
      baseHref: "/api/",
    });
    const parent = readFileSync(join(outDir, "parent.md"), "utf8");

    expect(parent).toContain("- [parent.item](/api/parent.item.md)");
    expect(parent).not.toContain("[disputed]");
    expect(readFileSync(join(outDir, "other.md"), "utf8")).not.toContain("[disputed]");
    expect(readFileSync(join(outDir, "child.md"), "utf8")).toContain(
      "Only used within [parent](/api/parent.md).",
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("single-source builds require a portable source key and reject source arrays", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-source-"));
  try {
    const css =
      '/** @component card - See {@link source("src/card.css")::component:other}. */ .card {} /** @component other */ .other {}';

    expect(() => buildCssApi({ css, outDir })).toThrow(/portable sourceKey/u);
    expect(() => buildCssApi({ css, sourceKey: "../card.css", outDir })).toThrow(
      /portable sourceKey/u,
    );
    expect(() => {
      Reflect.apply(buildCssApi, undefined, [{ css: [css, css], sourceKey: "card.css", outDir }]);
    }).toThrow(/single source string/u);

    const result = buildCssApi({ css, sourceKey: "src/card.css", outDir });
    const card = result.entries.find((entry) => entry.name === "card");

    expect(card?.source?.file).toBe("src/card.css");
    expect(card?.prose?.find((body) => body.field === "summary")?.links).toMatchObject([
      { status: "resolved", target: { name: "other", scope: { sourceKey: "src/card.css" } } },
    ]);
    expect(readFileSync(join(outDir, "card.md"), "utf8")).toContain("[other](/other.md)");

    const index = createIndex(css, { file: "src/card.css" });

    expect(buildCssApi({ index, outDir }).entries[0].source?.file).toBe("src/card.css");
    expect(() => buildCssApi({ index, css, sourceKey: "card.css", outDir })).toThrow(
      /either an index/u,
    );
    expect(() => buildCssApi({ index, outDir, resolveInterpolations: () => [] })).toThrow(
      /either an index/u,
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renders structured links using output destinations and keeps labels literal", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-links-"));
  const css = `/** @component card - 😀 See {@link component:other | <tag>{{value}}} and {@link url("https://example.com/a(b)") | Guide}.
 * @remarks - Read {@link component:other | Details}.
 * @example docs - Try {@link component:other | Example}.
 */ .card {}
/** @component other */ .other {}`;
  try {
    buildCssApi({
      css,
      sourceKey: "card.css",
      outDir,
      baseHref: "/api/",
      destinations: { other: "widgets/other" },
    });
    const page = readFileSync(join(outDir, "card.md"), "utf8");

    expect(page).toContain("](/api/widgets/other.md)");
    expect(page).toContain("[Details](/api/widgets/other.md)");
    expect(page).toContain("[Example](/api/widgets/other.md)");
    expect(page).toContain("[Guide](https://example.com/a%28b%29)");
    expect(page).not.toContain("<tag>");
    expect(page).not.toContain("{{value}}");

    const index = readFileSync(join(outDir, "index.md"), "utf8");

    expect(index).toContain("[other](/api/widgets/other.md)");
    expect(index).toContain("[Guide](https://example.com/a%28b%29)");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("resolves related pages against configured destinations and the build base href", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-related-destination-"));
  const css = `/** @component card
 * @related other - An alternate component.
 */ .card {}
/** @component other */ .other {}`;
  try {
    buildCssApi({
      css,
      sourceKey: "card.css",
      outDir,
      destinations: { other: "widgets/other" },
    });

    expect(readFileSync(join(outDir, "card.md"), "utf8")).toContain("[other](/widgets/other.md)");

    buildCssApi({
      css,
      sourceKey: "card.css",
      outDir,
      baseHref: "/api/",
      destinations: { other: "widgets/other" },
    });

    expect(readFileSync(join(outDir, "card.md"), "utf8")).toContain(
      "[other](/api/widgets/other.md)",
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("resolves inherited related pages in their provider scope", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-related-provider-"));
  const workspace = createIndex(
    `/** @component card
 * @related other - An alternate component.
 */ .card {}`,
    { file: "card.css" },
  );
  workspace.entries[0].related[0].inheritedFrom = { name: "base", providerId: "ui" };
  const provider = createIndex("/** @component other */ .other {}", { file: "other.css" });
  const providerScope = {
    complete: true,
    sources: [{ index: provider, sourceKey: "other.css" }],
    baseHref: "https://example.test/ui/",
  };
  const lookup = {
    workspace: { complete: true, sources: [{ index: workspace, sourceKey: "card.css" }] },
    providers: new Map([["ui", providerScope]]),
  };
  try {
    buildCssApi({
      project: {
        ...lookup,
        messages: [],
        lookupFor: ({ inheritedFromProvider }) =>
          inheritedFromProvider ? { workspace: providerScope } : lookup,
      },
      outDir,
      destinations: { 'provider(ui, "other.css")::component:other': "controls/other" },
    });

    expect(readFileSync(join(outDir, "card.md"), "utf8")).toContain(
      "[other](https://example.test/ui/controls/other.md)",
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("uses source-qualified destinations and doesn't guess ambiguous related links", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-related-source-"));
  const reader = createIndex(
    `/** @component reader
 * @related other - Alternate.
 */ .reader {}`,
    { file: "reader.css" },
  );
  const first = createIndex("/** @component other */ .other {}", { file: "first.css" });
  const second = createIndex("/** @component other */ .other {}", { file: "second.css" });
  const scope = {
    complete: true,
    sources: [
      { index: reader, sourceKey: "reader.css" },
      { index: first, sourceKey: "first.css" },
    ],
  };
  const project = {
    workspace: scope,
    messages: [],
    lookupFor: () => ({ workspace: scope }),
  };
  const destinations = {
    'source("first.css")::component:other': "first/other",
    'source("second.css")::component:other': "second/other",
  };
  try {
    buildCssApi({ project, outDir, destinations });

    expect(readFileSync(join(outDir, "reader.md"), "utf8")).toContain("[other](/first/other.md)");

    scope.sources.push({ index: second, sourceKey: "second.css" });
    buildCssApi({ project, outDir, destinations });
    const page = readFileSync(join(outDir, "reader.md"), "utf8");

    expect(page).toContain("- other — Alternate.");
    expect(page).not.toContain("[other](");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renders provider references with the consumer's provider prefix", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-provider-link-"));
  const workspace = createIndex(
    "/** @component card - See {@link provider(ui)::component:button | Button}. */ .card {}",
    { file: "card.css" },
  );
  const provider = createIndex("/** @component button */ .button {}", { file: "button.css" });
  const lookup = {
    workspace: { complete: true, sources: [{ index: workspace, sourceKey: "card.css" }] },
    providers: new Map([
      [
        "ui",
        {
          complete: true,
          sources: [{ index: provider, sourceKey: "button.css" }],
          baseHref: "https://example.test/consumer/",
        },
      ],
    ]),
  };
  try {
    buildCssApi({
      project: { ...lookup, messages: [], lookupFor: () => lookup },
      outDir,
      destinations: { "provider(ui)::component:button": "controls/button" },
    });

    expect(readFileSync(join(outDir, "card.md"), "utf8")).toContain(
      "[Button](https://example.test/consumer/controls/button.md)",
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renders structured links in member table descriptions", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-member-links-"));
  const css = `/** @component card
 * @modifier .card--busy - See {@link component:other | Other}.
 * @part .card__icon - Use {@link component:other | Icon guide}.
 * @part .card__badge - See {@link component:other | Other}.
 */ .card {}
.card--busy {}
.card__icon {}
.card__badge {}
/** @component other */ .other {}`;
  try {
    buildCssApi({ css, sourceKey: "card.css", outDir });
    const page = readFileSync(join(outDir, "card.md"), "utf8");

    expect(page).toContain("[Other](/other.md)");
    expect(page).toContain("[Icon guide](/other.md)");
    expect(page.split("[Other](/other.md)")).toHaveLength(3);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("Markdown builds preserve public projection and explicitly included private examples", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-private-"));
  const css = `/** @component child
 * @example docs - Visible example.
 * @example docs {@private} - Secret example.
 */ .child {}`;
  try {
    const publicBuild = buildCssApi({ css, sourceKey: "fixture.css", outDir });

    expect(readFileSync(publicBuild.pages[0], "utf8")).not.toContain("Secret example.");

    const privateBuild = buildCssApi({
      css,
      sourceKey: "fixture.css",
      outDir,
      includePrivate: true,
    });

    expect(readFileSync(privateBuild.pages[0], "utf8")).toContain("Secret example.");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("doesn't publish links to private related or member records", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-private-related-"));
  const css = `/** @component parent
 * @related secret - Secret relation.
 * @member secret
 */ .parent {}
/** @component secret {@private} */ .secret {}`;
  try {
    buildCssApi({ css, sourceKey: "fixture.css", outDir });

    expect(readFileSync(join(outDir, "parent.md"), "utf8")).not.toContain("secret");
    expect(existsSync(join(outDir, "secret.md"))).toBe(false);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("preflights duplicate Markdown output destinations before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-collision-"));

  expect(() =>
    buildCssApi({
      css: "/** @component first */ .first {}\n/** @component second */ .second {}",
      sourceKey: "fixture.css",
      outDir,
      destinations: {
        first: "shared",
        second: "shared",
      },
    }),
  ).toThrow(/output destination collision/u);
  expect(existsSync(outDir)).toBe(true);
  expect(readdirSync(outDir)).toEqual([]);
});

test("buildCssApi honors explicitly supplied members instead of inferred ones", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-members-"));
  const css = `/** @component parent
 * @member child
 */ .parent {}
/** @component child */ .child {}`;
  try {
    buildCssApi({
      css,
      sourceKey: "fixture.css",
      outDir,
      members: [{ name: "external", href: "/external.md" }],
    });
    const page = readFileSync(join(outDir, "parent.md"), "utf8");

    expect(page).toContain("[external](/external.md)");
    expect(page).not.toContain("[child]");

    buildCssApi({ css, sourceKey: "fixture.css", outDir, members: [] });

    expect(readFileSync(join(outDir, "parent.md"), "utf8")).not.toContain("## Subcomponents");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("writes nested destinations and retains renamed top-level pages", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-nested-"));
  try {
    buildCssApi({
      css: "/** @component first */ .first {}\n/** @component second */ .second {}",
      sourceKey: "fixture.css",
      outDir,
      destinations: { first: "forms/first", second: "renamed" },
    });

    expect(readFileSync(join(outDir, "forms", "first.md"), "utf8")).toContain("# first");
    expect(readFileSync(join(outDir, "renamed.md"), "utf8")).toContain("# second");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("preserves authored files and removes only previously generated stale pages", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-manifest-"));
  const css = "/** @component button */ .button {}";
  try {
    mkdirSync(join(outDir, "forms"));
    writeFileSync(join(outDir, "README.md"), "# Authored\n");
    writeFileSync(join(outDir, "forms", "guide.md"), "# Authored guide\n");
    buildCssApi({
      css,
      sourceKey: "fixture.css",
      outDir,
      destinations: { button: "forms/button" },
    });

    expect(existsSync(join(outDir, "forms", "button.md"))).toBe(true);

    buildCssApi({ css, sourceKey: "fixture.css", outDir, destinations: { button: "button" } });

    expect(existsSync(join(outDir, "forms", "button.md"))).toBe(false);
    expect(readFileSync(join(outDir, "README.md"), "utf8")).toBe("# Authored\n");
    expect(readFileSync(join(outDir, "forms", "guide.md"), "utf8")).toBe("# Authored guide\n");
    expect(readFileSync(join(outDir, "button.md"), "utf8")).toContain("# button");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test.each(["../outside.md", "index.md", String.raw`forms\escaped.md`])(
  "rejects unsafe page manifest entries before writing: %s",
  (page) => {
    const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-manifest-invalid-"));
    try {
      writeFileSync(join(outDir, "index.md"), "existing");
      writeFileSync(
        join(outDir, ".cssdoc-pages.json"),
        JSON.stringify({ version: 1, pages: [page] }),
      );

      expect(() =>
        buildCssApi({ css: "/** @component card */ .card {}", sourceKey: "card.css", outDir }),
      ).toThrow(/Invalid CSS page manifest/u);
      expect(readFileSync(join(outDir, "index.md"), "utf8")).toBe("existing");
      expect(existsSync(join(outDir, "card.md"))).toBe(false);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  },
);

test("refuses stale pages behind a symlink without deleting its target", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-manifest-link-"));
  const target = mkdtempSync(join(tmpdir(), "cssdoc-md-manifest-target-"));
  try {
    writeFileSync(join(target, "old.md"), "keep");
    symlinkSync(target, join(outDir, "forms"), "dir");
    writeFileSync(
      join(outDir, ".cssdoc-pages.json"),
      JSON.stringify({ version: 1, pages: ["forms/old.md"] }),
    );

    expect(() => buildCssApi({ css: "", sourceKey: "card.css", outDir })).toThrow(/symbolic link/u);
    expect(readFileSync(join(target, "old.md"), "utf8")).toBe("keep");
    expect(existsSync(join(outDir, "index.md"))).toBe(false);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
    rmSync(target, { recursive: true, force: true });
  }
});

test("preflights obstructed nested paths before writing any pages", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-obstructed-"));
  try {
    writeFileSync(join(outDir, "forms"), "keep");

    expect(() =>
      buildCssApi({
        css: "/** @component alpha */ .alpha {}\n/** @component button */ .button {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { button: "forms/button" },
      }),
    ).toThrow(/not a directory/u);
    expect(readdirSync(outDir)).toEqual(["forms"]);
    expect(readFileSync(join(outDir, "forms"), "utf8")).toBe("keep");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects case-insensitive collisions before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-case-"));
  try {
    expect(() =>
      buildCssApi({
        css: "/** @component index */ .index {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { index: "INDEX" },
      }),
    ).toThrow(/collision/u);
    expect(readdirSync(outDir)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects programmatic destinations outside the output directory", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-escape-"));
  try {
    expect(() =>
      buildCssApi({
        css: "/** @component button */ .button {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { button: "../escape" },
      }),
    ).toThrow(/escapes the output directory/u);
    expect(readdirSync(outDir)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects nonportable programmatic destinations before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-invalid-destination-"));
  try {
    writeFileSync(join(outDir, "index.md"), "existing");
    for (const destination of ["Button", "forms/nul", "com1", "forms/button.md", "foo//bar"]) {
      expect(() =>
        buildCssApi({
          css: "/** @component button */ .button {}",
          sourceKey: "fixture.css",
          outDir,
          destinations: { button: destination },
        }),
      ).toThrow(/Invalid output destination/u);
      expect(readFileSync(join(outDir, "index.md"), "utf8")).toBe("existing");
      expect(readdirSync(outDir)).toEqual(["index.md"]);
    }

    expect(() =>
      buildCssApi({
        css: "/** @component button */ .button {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { missing: "NUL" },
      }),
    ).toThrow(/Invalid output destination/u);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects planned file and directory collisions without changing existing output", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-planned-"));
  try {
    writeFileSync(join(outDir, "index.md"), "existing");

    expect(() =>
      buildCssApi({
        css: "/** @component first */ .first {}\n/** @component second */ .second {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { first: "forms", second: "forms.md/button" },
      }),
    ).toThrow(/collision/u);
    expect(readdirSync(outDir)).toEqual(["index.md"]);
    expect(readFileSync(join(outDir, "index.md"), "utf8")).toBe("existing");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects symlinked parents and reserved sidebar collisions before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-symlink-"));
  const target = mkdtempSync(join(tmpdir(), "cssdoc-md-target-"));
  try {
    symlinkSync(target, join(outDir, "forms"), "dir");

    expect(() =>
      buildCssApi({
        css: "/** @component button */ .button {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { button: "forms/button" },
      }),
    ).toThrow(/symbolic link/u);
    expect(() =>
      buildCssApi({ css: "", sourceKey: "fixture.css", outDir, sidebarFileName: "index.md" }),
    ).toThrow(/collision/u);
    expect(readdirSync(outDir)).toEqual(["forms"]);
    expect(readdirSync(target)).toEqual([]);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
    rmSync(target, { recursive: true, force: true });
  }
});

test("builds sorted pages from an SCSS source", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-scss-pages-"));
  try {
    const result = buildCssApi({
      css: "$color: red;\n/** @component zeta */\n.zeta { color: $color; }\n/** @component alpha */\n.alpha { color: $color; }",
      sourceKey: "fixture.scss",
      dialect: "scss",
      outDir,
      sidebarFileName: "custom-sidebar.json",
    });

    expect(result.entries.map((entry) => entry.name)).toEqual(["alpha", "zeta"]);
    expect(result.sidebarPath).toBe(join(outDir, "custom-sidebar.json"));
    expect(readFileSync(join(outDir, "zeta.md"), "utf8")).toContain("zeta");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("extracts embedded CSS and honors an explicit structure resolver", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-embedded-pages-"));
  try {
    const result = buildCssApi({
      css: `<style lang="scss">
$color: red;
/** @component panel
 * @structure
 * .panel { .widget {} }
 */
.panel { color: $color; }
</style>`,
      sourceKey: "fixture.html",
      lang: "html",
      dialect: "scss",
      outDir,
      resolveComponent: (name) =>
        name === "widget" ? { name: "Widget", href: "/custom/widget" } : undefined,
    });

    expect(result.entries.map((entry) => entry.name)).toEqual(["panel"]);
    expect(readFileSync(join(outDir, "panel.md"), "utf8")).toContain("/custom/widget");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("does not duplicate a member declared from both sides", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-members-pages-"));
  try {
    buildCssApi({
      css: `/** @component panel
 * @member tab
 */ .panel {}
/** @component tab
 * @memberOf panel
 */ .tab {}`,
      sourceKey: "fixture.css",
      outDir,
      baseHref: "/api/",
    });

    const page = readFileSync(join(outDir, "panel.md"), "utf8");

    expect(page.match(/\[tab\]\(\/api\/tab\.md\)/gu)).toHaveLength(1);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("links declared members only when their generated destination is known", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-members-destination-"));
  try {
    buildCssApi({
      css: `/** @component panel
 * @member component:tab, missing
 */ .panel {}
/** @component tab */ .tab {}`,
      sourceKey: "fixture.css",
      outDir,
      baseHref: "/api/",
      destinations: { tab: "widgets/tab" },
    });
    const page = readFileSync(join(outDir, "panel.md"), "utf8");

    expect(page).toContain("- [tab](/api/widgets/tab.md)");
    expect(page).toContain("- missing");
    expect(page).not.toContain("missing.md");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
