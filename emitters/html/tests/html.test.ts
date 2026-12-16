import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { buildHtml, renderIndex, renderPage } from "../src/index.ts";
import { renderProse } from "../src/prose.ts";
import { CSS } from "./html-fixture.ts";

test("uses configured inline aliases to project custom block links", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "refalias", syntaxKind: "inline", aliasFor: "link" }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
      },
    }),
  );
  const [entry] = parseCssDocs(
    "/** @component card\n * @priority true - See {@refalias secret | detail}.\n */ .card {}",
    { configuration },
  );

  expect(() => renderPage(entry)).toThrow("supply its active configuration");

  const html = renderPage(entry, { configuration });

  expect(html).toContain("detail");
  expect(html).not.toContain("secret");
});

test("renders custom-block states and escapes values without exposing private occurrences", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      allowMultiple: true,
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["good"] },
        inlineTags: ["private"],
      },
    }),
  );
  const [entry] = parseCssDocs(
    `/** @component card
 * @priority good - Public note.
 * @priority "<script>" - Invalid note.
 * @priority hidden {@private} - Secret note.
 */ .card {}`,
    { configuration },
  );
  const html = renderPage(entry);

  expect(html).toContain("<h2>Custom blocks</h2>");
  expect(html).toContain("<td>valid</td>");
  expect(html).toContain("<td>invalid</td>");
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("Secret note");
  expect(html).not.toContain("hidden");
});

test("renders selector contexts only from the selected projection", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.selectorContexts = [
    { target: { name: "<button>", kind: "component", sourceKey: "card.ts" }, start: 5, end: 14 },
  ];

  expect(renderPage(entry)).not.toContain("Selector contexts");
  expect(renderPage(entry, { includePrivate: true })).toContain("<li>&lt;button&gt;</li>");
});

test("resolves embedded interpolations before building HTML", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-interpolation-"));
  try {
    const result = buildHtml({
      css: "/** @component card */ const style = css`.card {} .card--${size} {}`;",
      sourceKey: "card.js",
      lang: "js",
      outDir,
      resolveInterpolations: (_source, projection) =>
        projection.interpolations.map((range) => ({ ...range, kind: "literal", value: "big" })),
    });

    expect(readFileSync(result.pages[0], "utf8")).toContain("card--big");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renders dynamic part families and their descriptions", () => {
  const css =
    "/** @component card\n * @part .card__item-* - Dynamic items.\n */ .card {} .card__item-aaaa {}";
  const start = css.indexOf("aaaa");
  const [entry] = parseCssDocs(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });
  const html = renderPage(entry);

  expect(html).toContain("<code>.card__item-*</code>");
  expect(html).toContain("Dynamic items.");
});

test("renders attribute state selectors instead of class names", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.states = [
    { name: "aria-expanded", kind: "attribute", selector: '[aria-expanded="true"]' },
    { name: "aria-busy", kind: "attribute" },
  ];
  const html = renderPage(entry);

  expect(html).toContain("<code>[aria-expanded=&quot;true&quot;]</code>");
  expect(html).toContain("<code>[aria-busy]</code>");
});

test("renders a bare deprecation notice", () => {
  const [entry] = parseCssDocs("/** @component card\n * @deprecated\n */ .card {}");

  expect(renderPage(entry)).toContain("<strong>Deprecated</strong>");
});

test("orders remark kinds and sections like Markdown, including explicit aliases", () => {
  const configuration = new CssDocConfiguration();
  configuration.setRemarksSettings({ kinds: { troubleshooting: { enabled: true } } });
  const [entry] = parseCssDocs(
    `/** @component card
 * @remarks troubleshooting - Check the connection.
 * @remarks usage - Press to continue.
 * @remarks - General guidance.
 * @remarks compat - Recent browsers.
 * @example - Example text.
 */ .card {}`,
    { configuration },
  );
  const html = renderPage(entry);
  const positions = ["Examples", "Usage", "Remarks", "Browser support", "Troubleshooting"].map(
    (title) => html.indexOf(`<h2>${title}</h2>`),
  );

  expect(positions).not.toContain(-1);
  expect(positions).toEqual([...positions].toSorted((a, b) => a - b));

  const selected = renderPage(entry, {
    sectionOrder: ["remarks:compat", "usage", "remarks:usage"],
  });

  expect(selected.indexOf("<h2>Browser support</h2>")).toBeLessThan(
    selected.indexOf("<h2>Usage</h2>"),
  );
  expect(selected.match(/<h2>Usage<\/h2>/gu)).toHaveLength(1);
  expect(selected).not.toContain("<h2>Examples</h2>");
  expect(selected).not.toContain("<h2>Troubleshooting</h2>");
});

test("buildHtml forwards sectionOrder to generated pages", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-order-"));
  try {
    buildHtml({
      css: "/** @component card\n * @remarks usage - Use it.\n * @example - Example.\n */ .card {}",
      sourceKey: "card.css",
      outDir,
      sectionOrder: ["usage"],
    });
    const page = readFileSync(join(outDir, "card.html"), "utf8");

    expect(page).toContain("<h2>Usage</h2>");
    expect(page).not.toContain("<h2>Examples</h2>");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("HTML combines structural and resolved members in the requested section order", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-subcomponents-"));
  try {
    buildHtml({
      css: `/** @component parent
 * @member child {@restricted}
 * @member disputed
 * @structure
 * .parent { .structural {} }
 * @remarks - Notes.
 */ .parent {}
/** @component child */ .child {}
/** @component structural */ .structural {}
/** @component other */ .other {}
/** @component disputed
 * @memberOf other
 */ .disputed {}
/** @component secret {@private} */ .secret {}`,
      sourceKey: "components.css",
      outDir,
      destinations: { parent: "nested/parent" },
      sectionOrder: ["subcomponents", "remarks", "structure"],
    });
    const page = readFileSync(join(outDir, "nested", "parent.html"), "utf8");

    expect(page).toContain('<a href="../child.html">child</a>');
    expect(page).toContain('<a href="../structural.html">structural</a>');
    expect(page).not.toContain('href="../disputed.html"');
    expect(page.indexOf("<h2>Subcomponents</h2>")).toBeLessThan(page.indexOf("<h2>Remarks</h2>"));
    expect(page.indexOf("<h2>Remarks</h2>")).toBeLessThan(page.indexOf("<h2>Structure</h2>"));
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("HTML structure resolves public provider components to their configured pages", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-subcomponents-provider-"));
  const workspace = createIndex(
    `/** @component card
 * @structure
 * .card { .widget {} .secret {} }
 */ .card {}`,
    { file: "card.css" },
  );
  const provider = createIndex(
    "/** @component widget */ .widget {} /** @component secret {@private} */ .secret {}",
    { file: "other.css" },
  );
  const lookup = {
    workspace: { complete: true, sources: [{ index: workspace, sourceKey: "card.css" }] },
    providers: new Map([
      [
        "ui",
        {
          complete: true,
          sources: [{ index: provider, sourceKey: "other.css" }],
          baseHref: "https://example.test/ui/",
        },
      ],
    ]),
  };
  try {
    buildHtml({
      project: { ...lookup, messages: [], lookupFor: () => lookup },
      outDir,
      destinations: { 'provider(ui, "other.css")::component:widget': "controls/widget" },
    });
    const page = readFileSync(join(outDir, "card.html"), "utf8");

    expect(page).toContain('<a href="https://example.test/ui/controls/widget.html">widget</a>');
    expect(page).not.toContain('href="https://example.test/ui/secret.html"');
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("HTML related records use safe relative links and omit private targets", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-related-"));
  try {
    buildHtml({
      css: `/** @component card
 * @related other - Read the guide.
 * @related secret - Internal.
 */ .card {}
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`,
      sourceKey: "card.css",
      outDir,
      destinations: { card: "nested/card" },
    });
    const page = readFileSync(join(outDir, "nested", "card.html"), "utf8");

    expect(page).toContain("<h2>Related</h2>");
    expect(page).toContain('<a href="../other.html">other</a>');
    expect(page).toContain("Read the guide.");
    expect(page).not.toContain("secret");
    expect(page).not.toContain("Internal.");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("HTML resolves inherited related records in their provider scope", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-related-provider-"));
  const workspace = createIndex(
    `/** @component card
 * @related other - Alternate.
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
    buildHtml({
      project: {
        ...lookup,
        messages: [],
        lookupFor: ({ inheritedFromProvider }) =>
          inheritedFromProvider ? { workspace: providerScope } : lookup,
      },
      outDir,
      destinations: { 'provider(ui, "other.css")::component:other': "controls/other" },
    });

    expect(readFileSync(join(outDir, "card.html"), "utf8")).toContain(
      '<a href="https://example.test/ui/controls/other.html">other</a>',
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("single-record rendering hides unverified inline targets", () => {
  const [entry] =
    parseCssDocs(`/** @component visible - Read {@link component:secret} or {@link component:hidden | Guide}.
 */ .visible {}`);
  const output = renderPage(entry);

  expect(output).toContain("reference");
  expect(output).toContain("Guide");
  expect(output).not.toContain("secret");
  expect(output).not.toContain("hidden");
});

test("removes stale generated HTML pages without touching authored files", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-stale-"));
  try {
    buildHtml({ css: "/** @component secret */ .secret {}", sourceKey: "card.css", outDir });
    writeFileSync(join(outDir, "authored.html"), "keep");
    buildHtml({ css: "/** @component public */ .public {}", sourceKey: "card.css", outDir });

    expect(existsSync(join(outDir, "secret.html"))).toBe(false);
    expect(readFileSync(join(outDir, "authored.html"), "utf8")).toBe("keep");
    expect(existsSync(join(outDir, "public.html"))).toBe(true);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects unsafe HTML manifests before modifying output", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-manifest-"));
  try {
    writeFileSync(join(outDir, "index.html"), "keep");
    writeFileSync(
      join(outDir, ".cssdoc-html-pages.json"),
      JSON.stringify({ version: 1, pages: ["../secret.html"] }),
    );

    expect(() => buildHtml({ css: "", sourceKey: "card.css", outDir })).toThrow(
      /Invalid CSS page manifest/u,
    );
    expect(readFileSync(join(outDir, "index.html"), "utf8")).toBe("keep");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renders public structured links in record deprecation guidance", () => {
  const index = createIndex(`/** @component card
 * @deprecated - Use {@link component:other | Other}; ask {@link component:secret | Hidden}.
 */ .card {}
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const page = renderPage(index.entries[0], { lookupFor: () => lookup });

  expect(page).toContain('Use <a href="./other.html">Other</a>; ask Hidden.');
  expect(page).not.toContain("component:secret");
});

test.each(["plain", "markdown"] as const)(
  "renders structured HTML links in %s prose with nested output paths",
  (mode) => {
    const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-links-"));
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const css = `/** @component card - 😀 See {@link component:other | <tag>}.
 * @remarks - Read {@link component:other | Details}.
 * @example docs - Try {@link component:other | Example}.
 */ .card {}
/** @component other */ .other {}`;
    try {
      buildHtml({
        css,
        sourceKey: "card.css",
        outDir,
        configuration,
        destinations: { card: "nested/card", other: "other" },
      });
      const page = readFileSync(join(outDir, "nested", "card.html"), "utf8");

      expect(page).toContain('href="../other.html"');
      expect(page).toContain(">Details</a>");
      expect(page).toContain(">Example</a>");
      expect(page).not.toContain("<tag>");
      expect(readFileSync(join(outDir, "index.html"), "utf8")).toContain('href="./other.html"');
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  },
);

test("renders structured links in HTML member descriptions", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-member-links-"));
  const css = `/** @component card
 * @modifier .card--busy - See {@link component:other | Other}.
 * @part .card__icon - Use {@link component:other | Icon guide}.
 */ .card {}
.card--busy {}
.card__icon {}
/** @component other */ .other {}`;
  try {
    buildHtml({ css, sourceKey: "card.css", outDir });
    const page = readFileSync(join(outDir, "card.html"), "utf8");

    expect(page).toContain('<a href="./other.html">Other</a>');
    expect(page).toContain('<a href="./other.html">Icon guide</a>');
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renders consumed tokens and their guidance without duplicating declarations", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-tokens-"));
  const css = `/** @component card
 * @token --card-radius - See {@link component:other | Guide}.
 * @token --card-secret - See {@link component:secret | Hidden}.
 * @token - General <img src="https://example.test/x"> guidance.
 */
.card { border-radius: var(--card-radius); padding: var(--card-owned); color: var(--card-secret); }
@property --card-owned { syntax: "<length>"; inherits: false; initial-value: 0px; }
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`;
  try {
    buildHtml({ css, sourceKey: "card.css", outDir });
    const page = readFileSync(join(outDir, "card.html"), "utf8");

    expect(page).toContain("<h2>Tokens consumed</h2>");
    expect(page).toContain("<code>--card-radius</code>");
    expect(page).toContain('<a href="./other.html">Guide</a>');
    expect(page).toContain("See Hidden.");
    expect(page).not.toContain("secret.html");
    expect(page).toContain("&#x3C;img");
    expect(page).not.toContain('<img src="https://example.test/x">');
    expect(page.split("--card-owned")).toHaveLength(2);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("keeps private token prose out of public HTML", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.tokenProse.push({ text: "Private token guidance.", private: true });

  expect(renderPage(entry)).not.toContain("Private token guidance.");
});

test("renders documentation names alongside CSS selectors", () => {
  const [entry] = parseCssDocs(`/** @component button - Button.
 * @modifier .button--busy {@as loading} - Busy.
 * @part .button__icon {@as glyph} - Icon.
 * @wrapper .frame {@as shell} - Frame.
 * @structure
 * .button { .frame {} }
 */
.button {}
.button--busy {}
.button__icon {}
.frame {}`);
  const html = renderPage(entry);

  expect(html).toContain("<code>loading</code> (<code>.button--busy</code>)");
  expect(html).toContain("<code>glyph</code> (<code>.button__icon</code>)");
  expect(html).toContain("shell (<code>.frame</code>)");
});

test("renders modifier effects alongside the modifier description", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .card--busy - Busy.
 * @affects modifier(.card--busy) -> card#pseudo-element(::before) - Adds content.
 */
.card {}
.card--busy {}`);
  const html = renderPage(entry);

  expect(html).toContain("Busy.");
  expect(html).toContain(
    "<em>Affects</em>: <code>card#pseudo-element(::before)</code> — Adds content.",
  );
});

test("renders attribute alias targets as selectors", () => {
  const [entry] = parseCssDocs(
    `/** @component card
 * @modifier [data-variant=old] {@alias [data-variant=quiet]} - Old.
 */
.card[data-variant=old] {}
.card[data-variant=quiet] {}`,
    {
      modifierConvention: { structure: "attribute", separator: "data-" },
    },
  );

  expect(renderPage(entry)).toContain("maps to <code>[data-variant=quiet]</code>");
});

test("retains modifier descriptions and links alongside relationship markers", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .card--old {@deprecated} {@replacement .card--new} - See {@link url("https://example.com") | guide}.
 * @modifier .card--alt {@alias .card--new} - Alternate style.
 */
.card {}
.card--old {}
.card--alt {}
.card--new {}`);
  const html = renderPage(entry);

  expect(html).toContain("<em>Deprecated</em> — use <code>.card--new</code>");
  expect(html).toContain('See <a href="https://example.com">guide</a>.');
  expect(html).toContain("<em>Alias</em> — maps to <code>.card--new</code>");
  expect(html).toContain("Alternate style.");
});

test("private example links project to plain legacy-example text", () => {
  const css = `/** @component visible
 * @example - See {@link component:card}.
 */ .visible {}
/** @component card {@private} */ .card {}`;
  const index = createIndex(css);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const html = renderPage(index.entries[0], { lookupFor: () => lookup });

  expect(html).toContain("See reference.");
  expect(html).not.toContain("component:card");
});

test("private-link labels stay escaped HTML text", () => {
  const css = `/** @component visible - Read {@link component:card | <tag>{{secret}}}.
 */ .visible {}
/** @component card {@private} */ .card {}`;
  const index = createIndex(css);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const html = renderPage(index.entries[0], { lookupFor: () => lookup });

  expect(html).not.toContain("{@link");
  expect(html).not.toContain("component:card");
  expect(html).toContain("&#x3C;tag>");
  expect(html).toContain("{{secret}}");
});

test("private examples never appear in HTML output", () => {
  const [entry] = parseCssDocs(`/** @component button
 * @example docs - Visible example.
 * @example docs {@private} - Private example.
 */
.button {}`);
  const html = renderPage(entry);

  expect(html).toContain("Visible example.");
  expect(html).not.toContain("Private example.");
});

test("inherited internal-base documentation appears only in explicitly private HTML", () => {
  const entries = parseCssDocs(`/** @component base {@private} - Secret summary.
 * @example - Secret example.
 */ .base {}
/** @component child
 * @extends base
 */ .child {}`);
  const child = entries.find(({ name }) => name === "child")!;

  expect(renderPage(child)).not.toContain("Secret");

  const internal = renderPage(child, { includePrivate: true });

  expect(internal).toContain("Secret summary.");
  expect(internal).toContain("Secret example.");
});

test("HTML single-source builds require a portable source key and reject arrays", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-source-"));
  try {
    const css = "/** @component card */ .card {}";

    expect(() => buildHtml({ outDir })).toThrow(/source is required/u);
    expect(() => buildHtml({ css, outDir })).toThrow(/portable sourceKey/u);
    expect(() => buildHtml({ css, sourceKey: "../card.css", outDir })).toThrow(
      /portable sourceKey/u,
    );
    expect(() => {
      Reflect.apply(buildHtml, undefined, [{ css: [css, css], sourceKey: "card.css", outDir }]);
    }).toThrow(/single source string/u);
    expect(() => buildHtml({ entries: [], css, sourceKey: "card.css", outDir })).toThrow(
      /either entries or a CSS source/u,
    );

    const result = buildHtml({ css, sourceKey: "src/card.css", outDir });

    expect(result.entries[0].source?.file).toBe("src/card.css");

    const index = createIndex(css, { file: "src/card.css" });

    expect(buildHtml({ index, outDir }).entries[0].source?.file).toBe("src/card.css");
    expect(() => buildHtml({ index, css, sourceKey: "card.css", outDir })).toThrow(
      /either an index/u,
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("HTML builds preserve public projection and explicitly included private examples", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-private-"));
  const css = `/** @component child
 * @example docs - Visible example.
 * @example docs {@private} - Secret example.
 */ .child {}`;
  try {
    const publicBuild = buildHtml({ css, sourceKey: "fixture.css", outDir });

    expect(readFileSync(publicBuild.pages[0], "utf8")).not.toContain("Secret example.");

    const privateBuild = buildHtml({ css, sourceKey: "fixture.css", outDir, includePrivate: true });

    expect(readFileSync(privateBuild.pages[0], "utf8")).toContain("Secret example.");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("HTML respects prose modes for remarks and filtered examples", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({
    mode: "plain",
    remarkKinds: { usage: "markdown" },
  });
  const [entry] = parseCssDocs(
    `/** @component button
 * @remarks usage - **Rendered**
 * @example docs - **Literal** <script>
 * @example demo - **Shown**
 */
.button {}`,
    { configuration },
  );
  const html = renderPage(entry, {
    exampleFilter: { labels: ["docs"], includeUnlabeled: false },
  });

  expect(html).toContain("<strong>Rendered</strong>");
  expect(html).toContain('class="prose-plain">**Literal** &#x3C;script>');
  expect(html).not.toContain("<strong>Literal</strong>");
  expect(html).not.toContain("**Shown**");
  expect(html).not.toContain("<script>");
});

test("targeted remarks render beside their modifier without duplication or private leakage", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Replace old variant.
 * @remarks deprecation {@for .card--old} {@private} - Private migration detail.
 */
.card {}
.card--old {}`);
  const html = renderPage(entry);

  expect(html).toContain("<em>Deprecated</em> — Replace old variant.");
  expect(html).not.toContain("Private migration detail.");
  expect(html.match(/Replace old variant\./gu)).toHaveLength(1);

  const privateHtml = renderPage(entry, { includePrivate: true });

  expect(privateHtml).toContain("Private migration detail.");
});

test.each(["markdown", "plain"] as const)(
  "targeted remarks render resolved links in %s mode",
  (mode) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const [entry] = parseCssDocs(
      `/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - See {@link url("https://example.com/guide") | Guide}.
 * @remarks deprecation {@for .card--old} {@private} - {@link url("https://example.com/private") | Private}.
 */
.card {}
.card--old {}`,
      { configuration },
    );
    const html = renderPage(entry);

    expect(html).toContain('<a href="https://example.com/guide">Guide</a>');
    expect(html).not.toContain("example.com/private");
    expect(renderPage(entry, { includePrivate: true })).toContain(
      '<a href="https://example.com/private">Private</a>',
    );
  },
);

test("repeated remarks retain each occurrence's mode", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain", remarkKinds: { usage: "markdown" } });
  const [entry] = parseCssDocs(
    `/** @component button
 * @remarks usage - **Same**
 * @remarks compat - **Same**
 * @remarks todo - Private
 */
.button {}`,
    { configuration },
  );
  const html = renderPage(entry);

  expect(html).toContain("<strong>Same</strong>");
  expect(html).toContain('class="prose-plain">**Same**');
  expect(html).not.toContain("Private");
});

test("HTML renders all public remarks after accessibility tag migration", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @remarks - General guidance.
 * @remarks a11y - See {@link url("https://example.com/a11y") | guide}.
 * @remarks todo - Private task.
 */ .card {}`);
  const html = renderPage(entry);

  expect(html).toContain("General guidance.");
  expect(html).toContain('<a href="https://example.com/a11y">guide</a>');
  expect(html).not.toContain("Private task.");
});

test("preflights duplicate HTML output destinations before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-collision-"));

  expect(() =>
    buildHtml({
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

test("writes nested HTML destinations with a working index link", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-nested-"));
  try {
    buildHtml({
      css: "/** @component button */ .button {}",
      sourceKey: "fixture.css",
      outDir,
      destinations: { button: "forms/button" },
    });
    const page = readFileSync(join(outDir, "forms", "button.html"), "utf8");

    expect(page).toContain('href="../index.html"');
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("rejects obstructed and case-colliding HTML destinations before writing", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-obstructed-"));
  try {
    writeFileSync(join(outDir, "forms"), "keep");

    expect(() =>
      buildHtml({
        css: "/** @component alpha */ .alpha {}\n/** @component button */ .button {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { button: "forms/button" },
      }),
    ).toThrow(/not a directory/u);
    expect(() =>
      buildHtml({
        css: "/** @component index */ .index {}",
        sourceKey: "fixture.css",
        outDir,
        destinations: { index: "INDEX" },
      }),
    ).toThrow(/collision/u);
    expect(readdirSync(outDir)).toEqual(["forms"]);
    expect(readFileSync(join(outDir, "forms"), "utf8")).toBe("keep");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("buildHtml selects examples without filtering the returned model", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-examples-"));
  const css = `
/** @component button
 * @example docs, demo -
 * <button>Shared</button>
 * @example a11y -
 * <button>Audit fixture</button>
 */
.button {}
`;
  const { entries, pages } = buildHtml({
    css,
    sourceKey: "fixture.css",
    outDir,
    exampleFilter: { labels: ["demo"] },
  });
  const html = readFileSync(pages[0], "utf8");

  expect(html).toContain("&#x3C;button>Shared&#x3C;/button>");
  expect(html).not.toContain("Audit fixture");
  expect(entries[0].examples).toHaveLength(2);
  expect(renderPage(entries[0], { exampleFilter: { labels: [] } })).not.toContain("<h2>Examples");
});

test("renders CommonMark prose while preventing unsafe links, images, and raw HTML", () => {
  const [entry] = parseCssDocs("/** @component button */ .button {}");
  entry.remarks = [
    "**bold** [safe](https://example.com) [relative](./docs) [mail](mailto:a@example.com)",
    "[bad](javascript:alert%281%29) [network](//evil.example) [reference][bad-ref]",
    "![safe](https://example.com/image.png) ![bad](mailto:a@example.com)",
    "",
    "[bad-ref]: data:text/html,alert",
    "",
    '<script>alert("x")</script>',
  ].join("\n");
  entry.parts.push({ name: "label", description: "*Label* [bad](javascript:alert%281%29)" });
  const html = renderPage(entry);

  expect(html).toContain("<strong>bold</strong>");
  expect(html).toContain('<a href="https://example.com">safe</a>');
  expect(html).toContain('<a href="./docs">relative</a>');
  expect(html).toContain('<a href="mailto:a@example.com">mail</a>');
  expect(html).toContain('<img src="https://example.com/image.png" alt="safe">');
  expect(html).toContain("<em>Label</em>");
  expect(html).not.toContain('href="javascript:');
  expect(html).not.toContain('href="//evil.example');
  expect(html).not.toContain('href="data:text/html');
  expect(html).not.toContain('src="mailto:');
  expect(html).not.toContain("<script>");
  expect(html).toContain("&#x3C;script>");
});

test("sanitizes decoded control characters and image-reference URLs", () => {
  const html = renderProse(
    "[control](jav&#x09;ascript:alert) [mail][shared] ![image][shared]\n\n[shared]: mailto:a@example.com",
  );

  expect(html).not.toContain("javascript:");
  expect(html).not.toContain('src="mailto:');
  expect(html).toContain('<a href="mailto:a@example.com">mail</a>');
});

test("renders GFM tables and strikethrough while keeping raw HTML and URLs safe", () => {
  const html = renderProse(
    "| Status | Note |\n| --- | --- |\n| ~~old~~ | <img src=x onerror=alert(1)> |\n\n<javascript:alert(1)>",
  );

  expect(html).toContain("<table>");
  expect(html).toContain("<del>old</del>");
  expect(html).not.toContain("<img");
  expect(html).not.toContain('href="javascript:');
});

test("sanitizes HAST without turning authored HTML into active elements", () => {
  const html = renderProse(
    "<img src=x onerror=alert(1)> <svg onload=alert(1)>\n\n```css\n.card { color: red }\n```",
  );

  expect(html).not.toContain("<img");
  expect(html).not.toContain("<svg");
  expect(html).toContain("&#x3C;img");
  expect(html).toContain('class="language-css"');
  expect(html).toContain(".card { color: red }");
});

test("escaped inline openers lose one backslash outside protected code", () => {
  const text = [
    String.raw`\{@link one} \\\{@link three} \\{@link even} ` +
      "`" +
      String.raw`\{@link inline}` +
      "`",
    "",
    String.raw`    \{@link indented}`,
    "",
    "```",
    String.raw`\{@link fenced}`,
    "```",
  ].join("\n");
  const markdown = renderProse(text);

  expect(markdown).toContain(String.raw`{@link one} \\{@link three}`);
  expect(markdown).toContain(String.raw`\{@link even}`);
  expect(markdown).toContain(String.raw`\{@link inline}`);
  expect(markdown).toContain(String.raw`\{@link indented}`);
  expect(markdown).toContain(String.raw`\{@link fenced}`);

  const plain = renderProse(text, false, "plain");

  expect(plain).toContain(String.raw`{@link one} \\{@link three}`);
  expect(plain).toContain(String.raw`\\{@link even}`);
  expect(plain).toContain(String.raw`{@link inline}`);
  expect(plain).toContain(String.raw`    {@link indented}`);
  expect(plain).toContain(String.raw`\{@link fenced}`);
});

test("renders declaration, state, and member facets with missing and supplied descriptions", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @remarks a11y - Provide a label.
 * @remarks see - Card guide
 */ .card {}`);
  entry.modifiers.push(
    { name: "old", prop: "old", deprecated: { canonical: "new" } },
    { name: "legacy", prop: "legacy", deprecated: { note: "Use new styles" } },
    { name: "alt", prop: "alt", alias: { canonical: "new" } },
    { name: "other", prop: "other", alias: { note: "Same as new" } },
  );
  entry.releaseStage = "preview";
  entry.deprecated = "Migrate to new card.";
  entry.since = "1.0";
  entry.group = "Surfaces";
  entry.shadowParts.push({ name: "label", description: "Label" }, { name: "icon" });
  entry.pseudoElements.push({ name: "before", description: "Decoration" }, { name: "after" });
  entry.states.push(
    { name: "loading", kind: "custom", description: "Loading" },
    { name: "disabled", kind: "pseudo-class" },
    { name: "is-open", kind: "class" },
  );
  entry.slots.push({ name: "", description: "Default content" }, { name: "actions" });
  entry.cssPropertiesDeclared.push(
    { name: "--card-color", syntax: "<color>", initialValue: "red", description: "Color" },
    { name: "--card-gap" },
  );
  entry.functions.push(
    { name: "--scale", parameters: ["--size"], result: "<length>", description: "Scale" },
    { name: "--reset", parameters: [] },
  );
  entry.animations.push({ name: "fade", description: "Fade in" }, { name: "pulse" });
  entry.layers.push({ name: "components", description: "Components" }, { name: "utilities" });
  entry.conditions.push(
    { type: "container", containerName: "card", query: "(width > 20px)", description: "Wide" },
    { type: "media", query: "(hover: hover)" },
  );
  entry.scopes.push({ prelude: "(.card)", description: "Scoped card rules" });
  const html = renderPage(entry, { indexHref: "https://example.com/index" });
  for (const expected of [
    "::part(label)",
    '<span class="badge">preview</span>',
    "Migrate to new card.",
    "Use new styles",
    "Same as new",
    "::before",
    ":state(loading)",
    ":disabled",
    ".is-open",
    "(default)",
    "--card-color",
    "--scale",
    "fade",
    "components",
    "card (width &gt; 20px)",
    "(.card)",
    "Scoped card rules",
    "Provide a label.",
    "Card guide",
    'href="https://example.com/index"',
  ]) {
    expect(html).toContain(expected);
  }
});

test("renderPage renders each @variant block under its own labelled heading", () => {
  const [progress] = parseCssDocs(
    [
      "/**",
      " * @component progress - An upload progress control.",
      " * @structure",
      " * @variant wrapped {",
      " *   label { progress {} }",
      " * }",
      " * @variant labelled {",
      " *   label {}",
      " *   progress {}",
      " * }",
      " */",
      ".progress {}",
    ].join("\n"),
  );
  const html = renderPage(progress);

  expect(html).toContain("<h4>Variant: wrapped</h4>");
  expect(html).toContain("<h4>Variant: labelled</h4>");
});

test("renderPage lists a nested @variant group's alternatives under a '(choose one)' item", () => {
  const [row] = parseCssDocs(
    [
      "/**",
      " * @component action-row - A single action, or a small group of them.",
      " * @structure",
      " * .action-row {",
      " *   @variant single {",
      " *     .action:optional {}",
      " *   }",
      " *   @variant group {",
      " *     .action-group:optional {}",
      " *   }",
      " * }",
      " */",
      ".action-row {}",
    ].join("\n"),
  );
  const html = renderPage(row);

  expect(html).toContain("(choose one)");
  expect(html).toContain(">single<");
  expect(html).toContain(">group<");
  expect(html).toContain("<code>.action</code>");
  expect(html).toContain("<code>.action-group</code>");
});

test("renderPage escapes HTML-unsafe prose", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component x - A <b> & "y" tag &amp; <i>"z"</i>.\n */\n.x { color: red; }`,
  );
  const html = renderPage(entry);

  expect(html).toContain('A &#x3C;b> &#x26; "y" tag &#x26; &#x3C;i>"z"&#x3C;/i>.');
  expect(html).not.toContain("A <b> &");
});

test("HTML navigation links reject unsafe destinations", () => {
  const [entry] = parseCssDocs(CSS);
  for (const href of [
    "javascript:alert(1)",
    "data:text/html,test",
    "ftp://example.test/",
    "//example.test/path",
    "java\nscript:alert(1)",
    String.raw`\\example.test`,
  ]) {
    expect(renderPage(entry, { indexHref: href })).toContain("<p>← Index</p>");
  }
  for (const href of [
    "../index.html",
    "#index",
    "https://example.test/",
    "mailto:docs@example.test",
  ]) {
    expect(renderPage(entry, { indexHref: href })).toContain(`<a href="${href}">← Index</a>`);
  }
  const index = renderIndex([{ ...entry, name: "javascript:alert(1)" }]);

  expect(index).not.toContain('href="javascript:');
  expect(index).toContain("javascript:alert(1)");
});

test("buildHtml writes a page per record and an index linking to them", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-"));
  const result = buildHtml({ css: CSS, sourceKey: "fixture.css", outDir });

  expect(result.pages).toHaveLength(1);

  const index = readFileSync(result.indexPath, "utf8");

  expect(index).toContain(`href="button.html"`);

  const page = readFileSync(result.pages[0], "utf8");

  expect(page).toContain(`<a href="index.html">← Index</a>`);
});

test("buildHtml omits internal records by default and includes them on request", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-html-visibility-"));
  const css = `
/** @component public-card */
.public-card {}

/** @component author-note {@private} */
.author-note {}
`;
  const result = buildHtml({ css, sourceKey: "fixture.css", outDir });

  expect(result.entries.map((entry) => entry.name)).toEqual(["public-card"]);
  expect(result.pages).toHaveLength(1);
  expect(readFileSync(result.indexPath, "utf8")).not.toContain("author-note");

  const internal = buildHtml({ css, sourceKey: "fixture.css", outDir, includeInternal: true });

  expect(internal.entries.map((entry) => entry.name)).toEqual(["author-note", "public-card"]);
  expect(readFileSync(join(outDir, "author-note.html"), "utf8")).toContain("internal");
});

test("renderIndex uses a custom title", () => {
  expect(renderIndex(parseCssDocs(CSS), { title: "My CSS" })).toContain("<h1>My CSS</h1>");
});
