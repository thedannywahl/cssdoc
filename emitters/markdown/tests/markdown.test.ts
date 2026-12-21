import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { CssDocConfiguration, parseCssDocs } from "@cssdoc/core";
import {
  CssDocConfiguration as LiteConfiguration,
  CssDocTagDefinition as LiteTagDefinition,
} from "@cssdoc/core/lite";
import { projectCss } from "@cssdoc/embedded";
import { createIndex } from "@cssdoc/index";
import { Window } from "happy-dom";
import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer } from "vitepress";
import { compileTemplate } from "vue/compiler-sfc";

import {
  CssDocConfiguration as SourceConfiguration,
  CssDocTagDefinition,
} from "../../../packages/core/src/configuration.ts";
import { parseDocComment as parseFullDocComment } from "../../../packages/core/src/full-grammar.ts";
import { parsePlainDocComment as parseLiteDocComment } from "../../../packages/core/src/grammar.ts";
import { phaseTwoEmbeddedSource } from "../../../packages/embedded/tests/phase-two-fixture.ts";
import { tokenizeComment } from "../../../syntaxes/cssdoc/codemirror/src/index.ts";
import { renderPage } from "../../html/src/index.ts";
import { buildCssApi, buildSidebar, parseSidebar, renderEntry, renderIndex } from "../src/index.ts";
import { escProse } from "../src/render.ts";

const CSS = `
/**
 * @component button - The primary action control.
 * @modifier -color-secondary — A lower-emphasis action.
 */
.button { background: var(--color-bg); }
.button.-color-secondary { background: var(--color-bg-secondary); }

/**
 * @utility spacing - Margin helpers.
 */
.m-sm { margin: var(--spacing-sm); }
`;

test("identifies family-covered modifiers without replacing concrete descriptions", () => {
  const [entry] = parseCssDocs(
    `/** @utility layout - Layout.
 * @selector .--display-flex
 * @global
 * @modifier --display-* - Display variants.
 * @modifier --display-flex - Flex layout.
 */ .--display-flex {} .--display-block {} .--position-fixed {}`,
    { modifierConvention: "rscss" },
  );
  const output = renderEntry(entry);

  expect(output).toContain("| `.--display-block` | Family: `.--display-*` |");
  expect(output).toContain("| `.--display-flex` | Flex layout. |");
  expect(output).toContain("| `.--position-fixed` | — |");
});

test("identifies attribute modifier families with the original selector", () => {
  const css = `/** @component card
 * @modifier [data-variant="*"] - Visual variants.
 */ .card {}
.card[data-variant=dynamic] {}
.card[data-variant=large] {}`;
  const start = css.indexOf("dynamic");
  const [entry] = parseCssDocs(css, {
    modifierConvention: { structure: "attribute", separator: "data-" },
    interpolations: [{ start, end: start + "dynamic".length, kind: "dynamic" }],
  });

  expect(renderEntry(entry)).toContain('Family: `[data-variant="*"]`');
});

test("does not expose a private modifier family in public output", () => {
  const [entry] = parseCssDocs(
    `/** @utility layout
 * @selector .--display-flex
 * @global
 * @modifier --display-* {@private} - Private family.
 */ .--display-flex {} .--display-block {}`,
    { modifierConvention: "rscss" },
  );
  const output = renderEntry(entry);

  expect(output).not.toContain("Private family.");
  expect(output).not.toContain("Family: `.--display-*`");
});

test("keeps modifier family coverage within the owning part", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.parts = [
    {
      name: "card__body",
      modifiers: [
        { name: "card__body--size-small", prop: "size" },
        { name: "card__body--size-*", prop: "size", pattern: true, description: "Sizes." },
      ],
    },
    {
      name: "card__footer",
      modifiers: [{ name: "card__body--size-large", prop: "size" }],
    },
  ];
  const output = renderEntry(entry);

  expect(output).toContain(
    "| `.card__body--size-small` (part: `card__body`) | Family: `.card__body--size-*` |",
  );
  expect(output).toContain("| `.card__body--size-large` (part: `card__footer`) | — |");
});

test("renders part pseudo selectors and aliases without exposing private prose", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before {@as decoration} - Public decoration.
 * @pseudo body::after {@private} - Secret decoration.
 */ .card {}
.card__body::before, .card__body::after {}`);
  const output = renderEntry(entry);

  expect(output).toContain("`.card__body::before` (part: `body`; as `decoration`)");
  expect(output).toContain("Public decoration.");
  expect(output).toContain("`.card__body::after` (part: `body`)");
  expect(output).not.toContain("Secret decoration.");
});

test("renders part states with their owners and keeps private state prose out", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:disabled - Body disabled.
 * @cssstate .card__footer:disabled {@private} - Secret state.
 */ .card:disabled {}
.card__body:disabled, .card__footer:disabled {}`);
  const output = renderEntry(entry);

  expect(output).toContain("`:disabled`");
  expect(output).toContain("`.card__body:disabled` (part: `body`)");
  expect(output).toContain("Body disabled.");
  expect(output).toContain("`.card__footer:disabled` (part: `card__footer`)");
  expect(output).not.toContain("Secret state.");
});

test("renders part modifiers with ownership, status, and public prose", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier .card__body--compact {@as condensed} {@interaction} - Compact body.
 * @modifier .card__body--secret {@private} - Secret modifier.
 */ .card {}
.card__body {}
.card__body--compact {}
.card__body--secret {}`);
  const output = renderEntry(entry);

  expect(output).toContain("`condensed` (`.card__body--compact`) (part: `body`)");
  expect(output).toContain("Interaction");
  expect(output).toContain("Compact body.");
  expect(output).toContain("`.card__body--secret` (part: `body`)");
  expect(output).not.toContain("Secret modifier.");
});

test("renders public structured links in record deprecation guidance", () => {
  const index = createIndex(`/** @component card
 * @deprecated - Use {@link component:other | Other}; ask {@link component:secret | Hidden}.
 */ .card {}
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const page = renderEntry(index.entries[0], { lookupFor: () => lookup });

  expect(page).toContain("Use [Other](./other.md); ask Hidden.");
  expect(page).not.toContain("component:secret");
});

test("renders related and token prose links in lists and token tables", () => {
  const index = createIndex(`/** @component card
 * @related other - Read {@link component:other | Related guide}.
 * @token --card-color - Read {@link component:other | Token guide}.
 * @token - Read {@link component:other | General guide}.
 */ .card { color: var(--card-color); }
/** @component other */ .other {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  for (const resolveToken of [undefined, () => ({ syntax: "<color>" })]) {
    const page = renderEntry(index.entries[0], { lookupFor: () => lookup, resolveToken });

    expect(page).toContain("[Related guide](./other.md)");
    expect(page).toContain("[Token guide](./other.md)");
    expect(page).toContain("[General guide](./other.md)");
  }
});

test("renders annotation line breaks without interpreting authored HTML", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @annotation 1 - First <tag>
 * Second line.
 */ .card {}`);
  const page = renderEntry(entry);

  expect(page).toContain("First &lt;tag><br>Second line.");
  expect(page).not.toContain("&lt;br>");
  expect(renderEntry(entry, { includeAnnotations: false })).not.toContain("## Annotations");
});

test("safe Markdown preserves web and email autolinks without allowing HTML or unsafe links", async () => {
  const text =
    "<https://example.com/guide> <person@example.com> <javascript:alert> <img src=x> {{danger}}";
  const markdown = escProse(text);
  const renderer = await createMarkdownRenderer(process.cwd());
  const html = renderer.render(markdown);
  const { document } = new Window();
  document.body.innerHTML = html;

  expect([...document.querySelectorAll("a")].map((link) => link.getAttribute("href"))).toEqual([
    "https://example.com/guide",
    "mailto:person@example.com",
  ]);
  expect(document.querySelector("img")).toBeNull();
  expect(html).toContain("&#123;&#123;danger}}");
  expect(escProse("<https://example.com/{{danger}}>")).not.toContain("{{danger}}");
  expect(
    compileTemplate({ source: html, filename: "autolink.vue", id: "autolink" }).errors,
  ).toEqual([]);
});

test("parseSidebar preserves valid nested nodes and theme metadata", () => {
  const sidebar = [
    {
      text: "API",
      collapsed: false,
      activeMatch: "/api/",
      items: [{ text: "Button", link: "/api/button", badge: "New" }],
    },
  ];

  expect(parseSidebar(sidebar)).toBe(sidebar);
});

test.each([
  { text: "API" },
  [{ text: "API", items: [{ text: 9 }] }],
  [{ text: "API", link: 9 }],
  [{ text: "API", collapsed: "false" }],
  [{ text: "API", items: {} }],
])("parseSidebar rejects malformed nodes: %j", (value) => {
  expect(() => parseSidebar(value)).toThrow(TypeError);
});

test("private example links project to plain legacy-example text", () => {
  const css = `/** @component visible */ .visible {}
/** @component card {@private} */ .card {}`;
  const index = createIndex(css);
  index.entries[0].examples.push({ text: "See {@link component:card}." });
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const markdown = renderEntry(index.entries[0], { lookupFor: () => lookup });

  expect(markdown).toContain("See reference.");
  expect(markdown).not.toContain("component:card");
});

test.each(["plain", "markdown", "auto"] as const)(
  "private-link labels stay literal through VitePress and Vue in %s mode",
  async (mode) => {
    const css = `/** @component visible - Read {@link component:card | <tag>{{secret}}}.
 * @example - \`{@link component:card | code-only}\`
 */ .visible {}
/** @component card {@private} */ .card {}`;
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const index = createIndex(css, { configuration });
    const lookup = { workspace: { complete: true, sources: [{ index }] } };
    const options = { lookupFor: () => lookup };
    const renderer = await createMarkdownRenderer(process.cwd());
    const page = renderEntry(index.entries[0], options);
    const inputs = [page, renderIndex(index.entries, options)];
    const rendered = await Promise.all(inputs.map((markdown) => renderer.renderAsync(markdown)));
    for (const [position, markdown] of inputs.entries()) {
      expect(markdown).toContain("&#60;tag&#62;");
      expect(markdown).toContain("&#123;");

      const html = rendered[position];
      const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

      expect(compiled.errors).toEqual([]);
      expect(compiled.code).not.toContain("_ctx.secret");
      expect(html).toContain("&#60;tag&#62;");
      expect(html).not.toContain("&amp;#60;");
      expect(html).not.toContain("&#38;&#35;60");
      expect(html).not.toContain("<tag>");
      expect(html).not.toContain('href="component:card');
    }
    const pageHtml = rendered[0];

    expect(pageHtml.includes("<code>{@link component:card | code-only}</code>")).toBe(
      mode !== "plain",
    );
  },
);

test.each(["plain", "markdown", "auto"] as const)(
  "record-header summaries respect %s mode in Markdown and HTML",
  async (mode) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const [entry] = parseCssDocs(
      "/** @component card - **Bold** <tag> {{value}}\n */\n.card { color: red; }",
      { configuration },
    );
    const markdown = renderEntry(entry);
    const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
    const standalone = renderPage(entry);

    expect(compileTemplate({ source: html, filename: "entry.vue", id: "entry" }).errors).toEqual(
      [],
    );
    expect(html.includes("<strong>Bold</strong>")).toBe(mode !== "plain");
    expect(standalone.includes("<strong>Bold</strong>")).toBe(mode !== "plain");
    expect(html).not.toContain("<tag>");
    expect(standalone).not.toContain("<tag>");
  },
);

test("public record-header summaries don't expose private link targets", () => {
  const index = createIndex(`/** @component visible - Read {@link component:secret | Hidden}.
 */ .visible {}
/** @component secret {@private} - Secret.
 */ .secret {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  for (const output of [
    renderEntry(index.entries[0], { lookupFor: () => lookup }),
    renderPage(index.entries[0], { lookupFor: () => lookup }),
  ]) {
    expect(output).toContain("Hidden");
    expect(output).not.toContain("component:secret");
    expect(output).not.toContain("{@link");
  }
});

test("resolved link labels remain literal in VitePress and Vue", async () => {
  const index = createIndex(`/** @component visible - See {@link component:card | <tag>{{secret}}}.
 */ .visible {}
/** @component card */ .card {}`);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const markdown = renderEntry(index.entries[0], { lookupFor: () => lookup });
  const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("_ctx.secret");
  expect(html).toContain('href="./card.html"');
  expect(html).not.toContain("<tag>");
});

test.each(["plain", "markdown", "auto"] as const)(
  "embedded parser and actual renderers agree in %s mode",
  async (mode) => {
    const configuration = new SourceConfiguration();
    configuration.addTagDefinition(
      new CssDocTagDefinition({ tagName: "scope", syntaxKind: "block" }),
    );
    configuration.setProseSettings({ mode });
    const liteConfiguration = new LiteConfiguration();
    liteConfiguration.addTagDefinition(
      new LiteTagDefinition({ tagName: "scope", syntaxKind: "block" }),
    );
    liteConfiguration.setProseSettings({ mode });
    const css = projectCss(phaseTwoEmbeddedSource, { host: "html" });
    const start = css.indexOf("/**");
    const comment = css.slice(start, css.indexOf("*/", start) + 2);
    const full = parseFullDocComment(comment, configuration);
    const lite = parseLiteDocComment(comment, configuration);

    expect(full.blocks).toEqual(lite.blocks);
    expect(full.prose.map((body) => body.span)).toEqual(lite.prose.map((body) => body.span));
    expect(lite.prose.every((body) => body.mode === "plain")).toBe(true);
    expect(full.prose[0].mode).toBe(mode === "plain" ? "plain" : "markdown");
    expect(lite.examples).toEqual(full.examples);
    expect(lite.exampleLabels).toEqual(full.exampleLabels);
    expect(lite.privateExamples).toEqual(full.privateExamples);
    expect(lite.exampleSpans).toEqual(full.exampleSpans);

    const exampleSpan = full.exampleSpans![0];

    expect(phaseTwoEmbeddedSource.slice(start + exampleSpan.start, start + exampleSpan.end)).toBe(
      "```css\r\n * @remarks - still example code\r\n * {@link hidden}",
    );
    expect(
      phaseTwoEmbeddedSource.slice(start + full.blocks[4].start, start + full.blocks[4].end),
    ).toBe("@scope (.card) - 😀 Documents scope.");
    expect(
      tokenizeComment(comment, liteConfiguration).map((token) =>
        phaseTwoEmbeddedSource.slice(start + token.from, start + token.to),
      ),
    ).toContain("@scope");

    const index = createIndex(css, { configuration: liteConfiguration });
    const lookup = { workspace: { complete: true, sources: [{ index }] } };
    const options = { lookupFor: () => lookup };
    const { document } = new Window();
    document.write(renderPage(index.entries[0], options));

    expect(document.querySelector("table")).not.toBeNull();
    expect(document.querySelector("img, tag, script, a[href^='javascript:']")).toBeNull();
    expect(document.body.textContent).toContain("<tag>{{secret}}");
    expect(document.body.textContent).not.toContain("still example code");

    const markdown = renderEntry(index.entries[0], options);
    const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
    const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

    expect(html).toContain("<table");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<tag>");
    expect(html).not.toContain('href="javascript:');
    expect(html).not.toContain("still example code");
    expect(compiled.errors).toEqual([]);
    expect(compiled.code).not.toContain("_ctx.danger");
    expect(compiled.code).not.toContain("_ctx.secret");
  },
);

test("private examples never appear in Markdown output", () => {
  const [entry] = parseCssDocs(`/** @component button
 * @example docs - Visible example.
 * @example docs {@private} - Private example.
 */
.button {}`);
  const markdown = renderEntry(entry);

  expect(markdown).toContain("Visible example.");
  expect(markdown).not.toContain("Private example.");
});

test("inherited internal-base documentation stays out of public Markdown", () => {
  const entries = parseCssDocs(`/** @component base {@private} - Secret summary.
 * @example - Secret example.
 */ .base {}
/** @component child
 * @extends base
 */ .child {}`);
  const child = entries.find(({ name }) => name === "child")!;

  expect(renderEntry(child)).not.toContain("Secret");

  const internal = renderEntry(child, { includePrivate: true });

  expect(internal).toContain("Secret summary.");
  expect(internal).toContain("Secret example.");
});

test("renderEntry renders a title, summary, and a modifiers table", () => {
  const [button] = parseCssDocs(CSS);
  const md = renderEntry(button);

  expect(md).toContain("# button");
  expect(md).toContain("`.button`");
  expect(md).toContain("The primary action control.");
  expect(md).toContain("## Modifiers");
  expect(md).toContain("`.-color-secondary`");
});

test("renderEntry uses the resolveToken hook for the Tokens consumed table", () => {
  const [button] = parseCssDocs(CSS);
  const md = renderEntry(button, {
    resolveToken: (name) =>
      name === "--color-bg" ? { syntax: "<color>", value: "#fff" } : undefined,
  });

  expect(md).toContain("## Tokens consumed");
  expect(md).toContain("| Token | Type | Value |");
  expect(md).toContain("`--color-bg`");
  expect(md).toContain("`<color>`");
  expect(md).toContain("`#fff`");
});

const RICH_CSS = `
/**
 * @component card - A surface container.
 * @annotation 1 - Focus ring stays visible.
 * @ref 1
 * @token — Theme defaults apply to this component.
 * @token --color-bg — The surface background.
 * @token --color-fg-indirect — Set on the element by script.
 * @remarks usage - Include the sheet, then apply the class.
 * @remarks compat - Uses \`@scope\`; needs a recent browser.
 * @remarks compat - Anchor positioning is progressively enhanced.
 * @related button — The action inside a card.
 */
.card { background: var(--color-bg); color: var(--color-fg); }
`;

test("renders an Annotations section with legend rows and refs", () => {
  const [card] = parseCssDocs(RICH_CSS);
  const md = renderEntry(card, { includeAnnotations: true });

  expect(md).toContain("## Annotations");
  expect(md).toContain("| Ref | Annotation |");
  expect(md).toContain("`1`");
  expect(md).toContain("Focus ring stays visible.");
  expect(md).toContain("**Refs:** `1`");
});

test("can omit the Annotations section", () => {
  const [card] = parseCssDocs(RICH_CSS);

  expect(renderEntry(card, { includeAnnotations: false })).not.toContain("## Annotations");
});

test("Tokens consumed renders general @token prose and excludes unconsumed names", () => {
  const [card] = parseCssDocs(RICH_CSS);
  const md = renderEntry(card, {
    resolveToken: (name) =>
      name === "--color-bg" ? { syntax: "<color>", value: "#fff" } : undefined,
  });

  expect(md).toContain("| Token | Type | Value | Description |");
  expect(md).toContain("Theme defaults apply to this component.");
  expect(md).toContain("The surface background.");
  expect(md).not.toContain("`--color-fg-indirect`");
});

test("without resolveToken, consumed tokens render as bullets with their @token description", () => {
  const [card] = parseCssDocs(RICH_CSS);
  const md = renderEntry(card);

  expect(md).toContain("- `--color-bg` — The surface background.");
});

test("renders Usage (with importSnippet), Browser support, and Related sections", () => {
  const [card] = parseCssDocs(RICH_CSS);
  const md = renderEntry(card, {
    importSnippet: () => `@import "cards.css";`,
    baseHref: "./",
  });

  expect(md).toContain("## Usage");
  expect(md).toContain("Include the sheet, then apply the class.");
  expect(md).toContain('```css\n@import "cards.css";\n```');
  expect(md).toContain("## Browser support");
  expect(md).toContain("Uses `@scope`; needs a recent browser.");
  expect(md).toContain("Anchor positioning is progressively enhanced.");
  expect(md).toContain("## Related");
  expect(md).toContain("- `button` — The action inside a card.");
  expect(md).not.toContain("./button.md");
});

test("resolveSource adds a Source link to the meta line", () => {
  const [card] = parseCssDocs(RICH_CSS, { fileName: "cards.css" });
  const md = renderEntry(card, {
    resolveSource: (entry) =>
      entry.source?.file !== undefined && entry.source.line !== undefined
        ? {
            href: `https://example.com/${entry.source.file}#L${entry.source.line}`,
            label: `${entry.source.file}:${entry.source.line}`,
          }
        : undefined,
  });

  expect(md).toContain("**Source:** [cards.css:2](https://example.com/cards.css#L2)");
});

test("sectionOrder reorders the rendered sections", () => {
  const [card] = parseCssDocs(RICH_CSS);
  const md = renderEntry(card, { sectionOrder: ["related", "usage"] });

  // Only the listed sections render, in the given order.
  expect(md.indexOf("## Related")).toBeGreaterThan(-1);
  expect(md.indexOf("## Related")).toBeLessThan(md.indexOf("## Usage"));
  // A section dropped from the order does not render.
  expect(md).not.toContain("## Browser support");
});

test("remark kinds render as selectable sections, with custom kinds after built-ins", () => {
  const configuration = new CssDocConfiguration();
  configuration.setRemarksSettings({
    kinds: { troubleshooting: { enabled: true } },
  });
  const [entry] = parseCssDocs(
    `/** @component button
 * @remarks troubleshooting - Check the connection.
 * @remarks usage - Press to continue.
 * @remarks - General guidance.
 * @related other - Related record.
 */
.button {}`,
    { configuration },
  );
  const markdown = renderEntry(entry);

  expect(markdown.indexOf("## Usage")).toBeLessThan(markdown.indexOf("## Troubleshooting"));
  expect(markdown.indexOf("## Troubleshooting")).toBeLessThan(markdown.indexOf("## Related"));
  expect(markdown).toContain("## Remarks");
  expect(markdown).toContain("General guidance.");

  const usageOnly = renderEntry(entry, { sectionOrder: ["remarks:usage"] });

  expect(usageOnly).toContain("## Usage");
  expect(usageOnly).not.toContain("## Troubleshooting");
  expect(usageOnly).not.toContain("## Remarks");
});

test("unknown remark kinds stay out of rendered pages", () => {
  const [entry] = parseCssDocs(`/** @component button
 * @remarks troubleshooting - Check the connection.
 */
.button {}`);
  const markdown = renderEntry(entry);

  expect(markdown).not.toContain("Check the connection.");
  expect(markdown).not.toContain("## Troubleshooting");
});

test("@structure renders slot content, cardinality, and a linked Subcomponents section", () => {
  const [alert] = parseCssDocs(
    [
      "/**",
      " * @component alert - An alert.",
      " * @slot — The message.",
      " * @structure",
      " * .alert {",
      " *   slot {}",
      " *   .close-button:optional {}",
      " * }",
      " */",
      ".alert {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const md = renderEntry(alert, {
    resolveComponent: (c) =>
      c === "close-button" ? { name: "close-button", href: "./close-button.md" } : undefined,
  });

  expect(md).toContain("‹content›"); // the `slot` node reads as the content region
  // The sibling resolves to its component name, tagged + carrying the `:optional` cardinality.
  expect(md).toContain("close-button (component, 0..1)");
  expect(md).toContain("## Subcomponents");
  expect(md).toContain("- [close-button](./close-button.md)"); // derived + cross-linked
});

test("structure renders named slots with quoted and unquoted names", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.structure = [
    { selector: 'slot[name="header"]', children: [] },
    { selector: "slot[name=body]", children: [] },
  ];
  const md = renderEntry(entry);

  expect(md).toContain("‹content: header›");
  expect(md).toContain("‹content: body›");
});

test("@structure bounded `:max-<n>`/`:one-or-more:max-<n>` cardinality renders as a range token", () => {
  const [group] = parseCssDocs(
    [
      "/**",
      " * @component button-group - A row of buttons.",
      " * @structure",
      " * .button-group {",
      " *   @component button:one-or-more:max-2 {}",
      " * }",
      " */",
      ".button-group {}",
    ].join("\n"),
  );
  const md = renderEntry(group, {
    resolveComponent: (c) => (c === "button" ? { name: "button", href: "./button.md" } : undefined),
  });

  expect(md).toContain("button (component, 1..2)");
});

test("@structure a nested @variant group renders as a grouped sub-list and still populates Subcomponents", () => {
  const [row] = parseCssDocs(
    [
      "/**",
      " * @component action-row - A single action, or a small group of them.",
      " * @slot — The row's content.",
      " * @structure",
      " * .action-row {",
      " *   slot {}",
      " *   @variant single {",
      " *     @component button:optional {}",
      " *   }",
      " *   @variant group {",
      " *     .button-group:optional {",
      " *       @component button:one-or-more:max-2 {}",
      " *     }",
      " *   }",
      " * }",
      " */",
      ".action-row {}",
    ].join("\n"),
  );
  const md = renderEntry(row, {
    structureView: "text",
    resolveComponent: (c) => (c === "button" ? { name: "button", href: "./button.md" } : undefined),
  });

  expect(md).toContain("(choose one)");
  expect(md).toContain("single");
  expect(md).toContain("group");
  expect(md).toContain("button (component, 0..1)");
  expect(md).toContain("button (component, 1..2)");
  expect(md).toContain("## Subcomponents");
  expect(md).toContain("- [button](./button.md)");
});

test("@structure @component refs carry cardinality and resolve links", () => {
  const [layout] = parseCssDocs(
    [
      "/**",
      " * @component drawer-layout - A drawer layout.",
      " * @structure",
      " * .drawer-layout {",
      " *   @component close-button:optional {}",
      " * }",
      " */",
      ".drawer-layout {}",
    ].join("\n"),
  );
  const md = renderEntry(layout, {
    resolveComponent: (c) =>
      c === "close-button" ? { name: "close-button", href: "./close-button.md" } : undefined,
  });

  expect(md).toContain("close-button (component, 0..1)");
  expect(md).toContain("## Subcomponents");
  expect(md).toContain("- [close-button](./close-button.md)");
});

test("structure component references exclude other record kinds", () => {
  const [entry] = parseCssDocs("/** @component layout */ .layout {}");
  entry.structure = [
    { selector: "@button:optional", children: [] },
    { selector: "@component input:optional", children: [] },
    { selector: "@utility spacing:optional", children: [] },
  ];
  const md = renderEntry(entry, { structureView: "text" });

  expect(md).toContain("button (component, 0..1)");
  expect(md).toContain("input (component, 0..1)");
  expect(md).toContain("@utility spacing:optional");
});

test("@structure @member refs carry cardinality and resolve links", () => {
  const [layout] = parseCssDocs(
    [
      "/**",
      " * @component drawer-layout - A drawer layout.",
      " * @structure",
      " * .drawer-layout {",
      " *   @member tray:optional {}",
      " * }",
      " */",
      ".drawer-layout {}",
    ].join("\n"),
  );
  const md = renderEntry(layout, {
    resolveComponent: (c) =>
      c === "drawer-layout.tray"
        ? { name: "drawer-layout.tray", href: "./drawer-layout.tray.md" }
        : undefined,
  });

  expect(md).toContain("drawer-layout.tray (component, 0..1)");
  expect(md).toContain("## Subcomponents");
  expect(md).toContain("- [drawer-layout.tray](./drawer-layout.tray.md)");
});

test("@memberOf feeds the parent's Subcomponents section even without @structure nesting", () => {
  const [table] = parseCssDocs(`/**\n * @component table - A data table.\n */\n.table {}`);
  const md = renderEntry(table, {
    members: [{ name: "table-cell", href: "./table-cell.md" }],
  });

  expect(md).toContain("## Subcomponents");
  expect(md).toContain("- [table-cell](./table-cell.md)");
});

test("@structure comma-separated selector list resolves every alternative in the text tree and Subcomponents", () => {
  const [table] = parseCssDocs(
    [
      "/**",
      " * @component table - A data table.",
      " * @structure",
      " * .table {",
      " *   .table-col-header, .table-row-header:one-or-more {}",
      " * }",
      " */",
      ".table {}",
    ].join("\n"),
  );
  const md = renderEntry(table, {
    resolveComponent: (c) =>
      c === "table-col-header"
        ? { name: "table-col-header", href: "./table-col-header.md" }
        : c === "table-row-header"
          ? { name: "table-row-header", href: "./table-row-header.md" }
          : undefined,
  });

  // Both alternatives are named, joined by " | ", carrying the shared cardinality.
  expect(md).toContain("table-col-header | table-row-header (component, 1..n)");
  expect(md).toContain("## Subcomponents");
  expect(md).toContain("- [table-col-header](./table-col-header.md)");
  expect(md).toContain("- [table-row-header](./table-row-header.md)");
});

test(":is() co-location renders `+ componentName (component)` in text tree and adds to Subcomponents", () => {
  const [shell] = parseCssDocs(
    [
      "/**",
      " * @component shell - A shell.",
      " * @structure",
      " * .shell {",
      " *   .tabs-list:optional:is(.pfx-card) {}",
      " * }",
      " */",
      ".shell {}",
    ].join("\n"),
  );
  const md = renderEntry(shell, {
    structureView: "text",
    resolveComponent: (c) => (c === "pfx-card" ? { name: "card", href: "./card.md" } : undefined),
  });

  expect(md).toContain(".tabs-list + card (component, 0..1)");
  expect(md).toContain("## Subcomponents");
  expect(md).toContain("- [card](./card.md)");
});

test(":is() co-location with unresolved class renders bare class name in text tree", () => {
  const [shell] = parseCssDocs(
    [
      "/**",
      " * @component shell - A shell.",
      " * @structure",
      " * .shell {",
      " *   .tabs-list:optional:is(.pfx-card) {}",
      " * }",
      " */",
      ".shell {}",
    ].join("\n"),
  );
  // Without a resolver, co-located selector appears verbatim.
  const md = renderEntry(shell, { structureView: "text" });

  expect(md).toContain(".tabs-list + .pfx-card");
});

test("structureView selects which Structure representation(s) render (default both)", () => {
  const [alert] = parseCssDocs(
    [
      "/**",
      " * @component alert",
      " * @structure",
      " * .alert {",
      " *   slot {}",
      " * }",
      " */",
      ".alert {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const has = (md: string) => ({
    text: md.includes("```text"),
    diagram: md.includes("```mermaid"),
  });

  expect(has(renderEntry(alert, {}))).toEqual({ text: true, diagram: true }); // default = both
  expect(has(renderEntry(alert, { structureView: "text" }))).toEqual({
    text: true,
    diagram: false,
  });
  expect(has(renderEntry(alert, { structureView: "diagram" }))).toEqual({
    text: false,
    diagram: true,
  });
});

test("@structure @variant blocks render one combined diagram with a labelled subgraph by default", () => {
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
  const md = renderEntry(progress, {});

  expect(md).toContain("```mermaid");
  expect(md).toContain(`subgraph`);
  expect(md).toContain(`"wrapped"`);
  expect(md).toContain(`"labelled"`);
  expect(md).not.toContain("### Variant:");
});

test('structureVariantView: "sections" renders one labelled subsection per @variant', () => {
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
  const md = renderEntry(progress, { structureVariantView: "sections" });

  expect(md).toContain("### Variant: wrapped");
  expect(md).toContain("### Variant: labelled");

  // Each variant gets its own tree + diagram (default structureView is "both").
  const textBlocks = md.split("```text").length - 1;
  const mermaidBlocks = md.split("```mermaid").length - 1;

  expect(textBlocks).toBe(2);
  expect(mermaidBlocks).toBe(2);

  const textOnly = renderEntry(progress, {
    structureVariantView: "sections",
    structureView: "text",
  });

  expect(textOnly).toContain("```text");
  expect(textOnly).not.toContain("```mermaid");

  const diagramOnly = renderEntry(progress, {
    structureVariantView: "sections",
    structureView: "diagram",
  });

  expect(diagramOnly).toContain("```mermaid");
  expect(diagramOnly).not.toContain("```text");
});

test("@structure @variant: Subcomponents scans across all variants", () => {
  const [shell] = parseCssDocs(
    [
      "/**",
      " * @component shell - A shell.",
      " * @structure",
      " * @variant a {",
      " *   .tabs-list:is(.pfx-card) {}",
      " * }",
      " * @variant b {",
      " *   .other:is(.pfx-badge) {}",
      " * }",
      " */",
      ".shell {}",
    ].join("\n"),
  );
  const md = renderEntry(shell, {
    resolveComponent: (c) =>
      c === "pfx-card"
        ? { name: "card", href: "./card.md" }
        : c === "pfx-badge"
          ? { name: "badge", href: "./badge.md" }
          : undefined,
  });

  expect(md).toContain("## Subcomponents");
  expect(md).toContain("- [card](./card.md)");
  expect(md).toContain("- [badge](./badge.md)");
});

test("@example: fenced code and prose retain their Markdown interpretation", () => {
  const fenced = parseCssDocs(
    [
      "/**",
      " * @component alert - An alert.",
      " * @example -",
      " * Prose before.",
      " * ```html",
      ' * <div class="alert"></div>',
      " * ```",
      " */",
      ".alert {}",
    ].join("\n"),
  )[0];
  const md = renderEntry(fenced);

  expect(md).toContain("## Examples");
  expect(md).toContain("Prose before."); // prose survives, outside any fence
  expect(md).toContain("```html");
  expect(md).not.toContain("```html\nProse before."); // not the old whole-example wrap

  const bare = parseCssDocs(
    ["/**", " * @component b - B.", " * @example -", ' * <b class="b"></b>', " */", ".b {}"].join(
      "\n",
    ),
  )[0];

  expect(renderEntry(bare)).toContain('&lt;b class="b">&lt;/b>');
});

test("renders a Pseudo-elements section from derived + @pseudo pseudo-elements", () => {
  const [alert] = parseCssDocs(
    [
      "/**",
      " * @component alert - An alert.",
      " * @pseudo ::before — The status bar.",
      " */",
      ".alert {}",
      ".alert::before {}",
      ".alert::after {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const md = renderEntry(alert);

  expect(md).toContain("## Pseudo-elements");
  expect(md).toContain("`::before`");
  expect(md).toContain("The status bar.");
  expect(md).toContain("`::after`");
});

test("@structure text tree shows an optional-ancestor wrapper's cardinality and @wrapper prose", () => {
  const [badge] = parseCssDocs(
    [
      "/**",
      " * @component badge - A badge.",
      " * @slot — The target being badged.",
      " * @wrapper .badge-wrapper — Optional; anchors the badge over a target.",
      " * @structure",
      " * .badge-wrapper:opt {",
      " *   slot {}",
      " *   .badge {}",
      " * }",
      " */",
      ".badge {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const md = renderEntry(badge, { structureView: "text" });

  expect(md).toContain(".badge-wrapper (0..1) — Optional; anchors the badge over a target.");
});

test("buildCssApi cross-links a provider component composed in a consumer @structure", () => {
  const providerEntries = parseCssDocs(
    "/**\n * @component widget - A vendor widget.\n */\n.widget {}",
    { modifierConvention: "rscss" },
  );
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-prov-md-"));
  buildCssApi({
    css: [
      "/**",
      " * @component panel - A panel.",
      " * @structure",
      " * .panel { .widget {} }",
      " */",
      ".panel {}",
    ].join("\n"),
    sourceKey: "fixture.css",
    outDir,
    baseHref: "/api/",
    providers: {
      entries: providerEntries,
      href: (c) => (c === "widget" ? "https://vendor.dev/widget.md" : undefined),
    },
  });
  const panel = readFileSync(join(outDir, "panel.md"), "utf8");

  // The composed provider component resolves to its own page (Subcomponents + structure cross-link).
  expect(panel).toContain("## Subcomponents");
  expect(panel).toContain("[widget](https://vendor.dev/widget.md)");
});

test("buildCssApi cross-links @memberOf into the parent's Subcomponents section", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-memberof-md-"));
  buildCssApi({
    css: [
      "/**",
      " * @component table - A data table.",
      " */",
      ".table {}",
      "/**",
      " * @component table-cell - A table cell.",
      " * @memberOf table",
      " */",
      ".table-cell {}",
    ].join("\n"),
    sourceKey: "fixture.css",
    outDir,
    baseHref: "/api/",
  });
  const table = readFileSync(join(outDir, "table.md"), "utf8");

  expect(table).toContain("## Subcomponents");
  expect(table).toContain("- [table-cell](/api/table-cell.md)");
});

test("buildCssApi cross-links @member lists into the parent's Subcomponents section without child reciprocals", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-members-md-"));
  buildCssApi({
    css: [
      "/**",
      " * @component tabs - Tabs.",
      " * @member tab, panel",
      " */",
      ".tabs {}",
      "/**",
      " * @component tab - A tab.",
      " */",
      ".tab {}",
      "/**",
      " * @component panel - A panel.",
      " */",
      ".panel {}",
    ].join("\n"),
    sourceKey: "fixture.css",
    outDir,
    baseHref: "/api/",
  });
  const tabs = readFileSync(join(outDir, "tabs.md"), "utf8");

  expect(tabs).toContain("## Subcomponents");
  expect(tabs).toContain("- [tab](/api/tab.md)");
  expect(tabs).toContain("- [panel](/api/panel.md)");
});

test("buildCssApi writes per-record pages, an index, and a compatible sidebar", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-"));
  const result = buildCssApi({ css: CSS, sourceKey: "fixture.css", outDir, baseHref: "/api/css/" });

  expect(result.entries.map((e) => e.name)).toEqual(["button", "spacing"]);
  expect(result.pages).toHaveLength(2);

  const index = readFileSync(result.indexPath, "utf8");

  expect(index).toContain("## Components");
  expect(index).toContain("[button](/api/css/button.md)");
  expect(index).toContain("## Utilities");

  const sidebar: unknown = JSON.parse(readFileSync(result.sidebarPath, "utf8"));
  if (!Array.isArray(sidebar)) throw new TypeError("Expected a sidebar array");
  const items: unknown[] = sidebar;
  const [overview] = items;

  expect(overview).toEqual({ text: "Overview", link: "/api/css/" });
  expect(sidebar).toContainEqual({
    text: "Components",
    collapsed: false,
    items: [{ text: "button", link: "/api/css/button.md" }],
  });
});

test("buildCssApi omits internal records by default and includes them on request", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-md-visibility-"));
  const css = `
/** @component public-card */
.public-card {}

/** @component author-note {@private} */
.author-note {}
`;
  const result = buildCssApi({ css, sourceKey: "fixture.css", outDir });

  expect(result.entries.map((entry) => entry.name)).toEqual(["public-card"]);
  expect(result.pages.map((path) => path.split("/").at(-1))).toEqual(["public-card.md"]);
  expect(readFileSync(result.indexPath, "utf8")).not.toContain("author-note");

  const internal = buildCssApi({ css, sourceKey: "fixture.css", outDir, includeInternal: true });

  expect(internal.entries.map((entry) => entry.name)).toEqual(["author-note", "public-card"]);
  expect(readFileSync(join(outDir, "author-note.md"), "utf8")).toContain("`internal`");
});

test("buildSidebar groups records by kind and lists Overview first", () => {
  const entries = parseCssDocs(CSS);
  const sidebar = buildSidebar(entries, "/api/css/");

  expect(sidebar.map((s) => s.text)).toEqual(["Overview", "Components", "Utilities"]);
});

// Two mixed-kind records (a utility and a component) share `@group Plugins`; `button` stays ungrouped.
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

/**
 * @component overlay - Layer control.
 * @group Plugins
 */
.overlay {}
`;

// `parseCssDocs` returns records in source order (`button`, `stacking`, `overlay`); `groupEntries`
// name-sorts internally, so passing this unsorted directly still yields deterministic, sorted output.
test("buildSidebar puts @group records in a named group after the kind groups", () => {
  const entries = parseCssDocs(GROUP_CSS);
  const sidebar = buildSidebar(entries, "/api/css/");

  // Components holds only ungrouped `button`; Utilities is empty (its record moved) and is dropped.
  expect(sidebar.map((s) => s.text)).toEqual(["Overview", "Components", "Plugins"]);

  const plugins = sidebar.find((s) => s.text === "Plugins");

  // Mixed kinds (a component and a utility) under one group, name-sorted despite unsorted input.
  expect(plugins?.items?.map((i) => i.text)).toEqual(["overlay", "stacking"]);
});

test("buildSidebar honors an explicit groups order", () => {
  const entries = parseCssDocs(GROUP_CSS);
  const sidebar = buildSidebar(entries, "/api/css/", ["Plugins", "Plugins", "Missing"]);

  expect(sidebar.map((s) => s.text)).toEqual(["Overview", "Plugins", "Components"]);
});

test("renderIndex groups records by @group and drops empty kind groups", () => {
  const entries = parseCssDocs(GROUP_CSS);
  const md = renderIndex(entries, { baseHref: "/api/css/" });

  expect(md).toContain("## Plugins");
  expect(md).toContain("[overlay](/api/css/overlay.md)");
  expect(md).toContain("[stacking](/api/css/stacking.md)");
  expect(md).not.toContain("## Utilities");
});

const STATUS_CSS = `
/**
 * @component legacy-box - Old container.
 * @stage experimental
 * @deprecated - Use \`.card\` instead.
 * @modifier -variant-old {@deprecated} {@replacement -color-secondary}
 * @modifier -size-small {@alias -size-sm}
 */
.legacy-box { display: block; }
.legacy-box.-variant-old {}
.legacy-box.-color-secondary {}
.legacy-box.-size-sm {}
.legacy-box.-size-small {}
`;

test("classNames is opt-in: deprecation and stage markers stay pure markdown by default", () => {
  const [box] = parseCssDocs(STATUS_CSS, { modifierConvention: "rscss" });
  const md = renderEntry(box);

  expect(md).toContain("> [!WARNING]");
  expect(md).toContain("_Deprecated_");
  expect(md).toContain("`experimental`");
  expect(md).not.toContain("<span class=");
});

test("classNames wraps just the marker word, leaving the prose outside the span", () => {
  const [box] = parseCssDocs(STATUS_CSS, { modifierConvention: "rscss" });
  const md = renderEntry(box, {
    classNames: {
      deprecated: "-vendor-pill -color-warning",
      stage: { experimental: "-vendor-pill -color-alert" },
    },
  });

  // Record-level banner: only "Deprecated" is a pill; the reason stays plain prose after it.
  expect(md).toContain('> <span class="-vendor-pill -color-warning">Deprecated</span> — Use ');
  // The deprecated modifier cell: same — the pill wraps the word, the note follows outside.
  expect(md).toContain('<span class="-vendor-pill -color-warning">Deprecated</span> — use ');
  // The stage marker becomes a bare-word pill (no code-span backticks) so it styles like a tag.
  expect(md).toContain('<span class="-vendor-pill -color-alert">experimental</span>');
  expect(md).not.toContain("`experimental`");
});

test("classNames.stage only applies to the record's own stage", () => {
  const [box] = parseCssDocs(STATUS_CSS, { modifierConvention: "rscss" });
  // The record is @stage experimental; a class registered for a different stage is not applied.
  const md = renderEntry(box, { classNames: { stage: { beta: "-vendor-pill" } } });

  expect(md).toContain(" · `experimental`");
  expect(md).not.toContain("<span class=");
});

test("targeted remarks render beside their modifier without duplication or private leakage", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Replace old variant.
 * @remarks deprecation {@for .card--old} {@private} - Private migration detail.
 */
.card {}
.card--old {}`);
  const md = renderEntry(entry);

  expect(md).toContain("_Deprecated_ — Replace old variant.");
  expect(md).not.toContain("Private migration detail.");
  expect(md.match(/Replace old variant\./gu)).toHaveLength(1);

  const privateMd = renderEntry(entry, { includePrivate: true });

  expect(privateMd).toContain("Private migration detail.");
});

test("targeted part modifier remarks render beside their owner", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier body.card__body--old {@deprecated}
 * @remarks deprecation {@for body.card__body--old} - Body guidance.
 */ .card {}
.card__body {}
.card__body--old {}`);
  const md = renderEntry(entry);
  const row = md.split("\n").find((line) => line.includes("card__body--old"));

  expect(row).toContain("Body guidance.");
  expect(md.match(/Body guidance\./gu)).toHaveLength(1);
});

test("preserves qualified part modifier relationship targets", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as content} - Body.
 * @modifier content.card__body--old {@deprecated} {@replacement content.card__body--new}
 */ .card {}
.card__body {}
.card__body--old {}
.card__body--new {}`);

  expect(renderEntry(entry)).toContain("`content.card__body--new`");
  expect(renderEntry(entry)).not.toContain("`.content.card__body--new`");
});

test("targeted remarks respect plain prose mode in modifier rows", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain" });
  const [entry] = parseCssDocs(
    `/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - **Literal** guidance.
 */
.card {}
.card--old {}`,
    { configuration },
  );
  const md = renderEntry(entry);

  expect(md).toContain("&#42;&#42;Literal&#42;&#42; guidance&#46;");
  expect(md).not.toContain("**Literal** guidance.");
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
    const md = renderEntry(entry);

    expect(md).toContain("[Guide](https://example.com/guide)");
    expect(md).not.toContain("example.com/private");
    expect(renderEntry(entry, { includePrivate: true })).toContain(
      "[Private](https://example.com/private)",
    );
  },
);

test("an @interaction-flagged modifier renders an Interaction marker in the Modifiers table", () => {
  const [circle] = parseCssDocs(
    `/**\n * @component progress-circle\n` +
      ` * @modifier -should-animate {@interaction} — Toggled while the ring grows.\n */\n` +
      `.progress-circle {}\n.progress-circle.-should-animate {}`,
    { modifierConvention: "rscss" },
  );
  const md = renderEntry(circle);

  expect(md).toContain("_Interaction_");
  expect(md).toContain("Toggled while the ring grows.");
});

test("an @alias-flagged modifier renders an Alias marker in the Modifiers table", () => {
  const [box] = parseCssDocs(STATUS_CSS, { modifierConvention: "rscss" });
  const md = renderEntry(box);

  expect(md).toContain("_Alias_");
  expect(md).toContain("maps to `.-size-sm`.");
});

test("an @affects block renders its full target reference in the Modifiers table", () => {
  const [table] = parseCssDocs(
    `/**\n * @component table\n` +
      ` * @affects modifier(.-layout-stacked) -> table-cell#pseudo-element(::before) — Adds a label via ::before.\n */\n` +
      `.table {}\n.table.-layout-stacked {}`,
    { modifierConvention: "rscss" },
  );
  const index = createIndex(`/** @component table-cell */ .table-cell {}`);
  const md = renderEntry(table, {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index }] } }),
    resolveComponent: (c) =>
      c === "table-cell" ? { name: "table-cell", href: "./table-cell.md" } : undefined,
  });

  expect(md).toContain("_Affects_");
  expect(md).toContain("`table-cell#pseudo-element(::before)` — Adds a label via ::before.");
});

test("modifier effects do not hide the modifier description or interaction marker", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .card--busy {@interaction} - Busy.
 * @affects modifier(.card--busy) -> card - Changes the card.
 */
.card {}
.card--busy {}`);
  const md = renderEntry(entry);

  expect(md).toContain("_Interaction_ — Busy.");
  expect(md).toContain("_Affects_: `card` — Changes the card.");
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

  expect(renderEntry(entry)).toContain("maps to `[data-variant=quiet]`.");
});
