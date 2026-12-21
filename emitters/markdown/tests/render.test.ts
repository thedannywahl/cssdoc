import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer } from "vitepress";
import { compileTemplate } from "vue/compiler-sfc";

import { renderEntry, renderIndex } from "../src/render.ts";

test("renders decorator metadata only when requested and nonempty", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.decorators = ["readonly", "sealed"];

  expect(renderEntry(entry)).not.toContain("**Decorators:**");
  expect(renderEntry(entry, { includeDecorators: true })).toContain(
    "**Decorators:** `@readonly` `@sealed`",
  );

  entry.decorators = [];

  expect(renderEntry(entry, { includeDecorators: true })).not.toContain("**Decorators:**");
});

test.each(["refalias", "related", "as"])("uses the supplied inline vocabulary for @%s", (alias) => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: alias, syntaxKind: "inline", aliasFor: "link" }),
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
    `/** @component card\n * @priority true - See {@${alias} secret | detail}.\n */ .card {}`,
    { configuration },
  );

  expect(() => renderEntry(entry)).toThrow("supply its active configuration");

  const markdown = renderEntry(entry, { configuration });

  expect(markdown).toContain("detail");
  expect(markdown).not.toContain("secret");
});

test("renders typed custom blocks safely and omits private occurrences", async () => {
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
        value: { kind: "string" },
        inlineTags: ["private"],
      },
    }),
  );
  const [entry] = parseCssDocs(
    `/** @component card
 * @priority "<script>{{danger}}</script>" - Public.
 * @priority hidden {@private} - Secret.
 */ .card {}`,
    { configuration },
  );
  const markdown = renderEntry(entry);

  expect(markdown).toContain("## Custom blocks");
  expect(markdown).toContain("valid");
  expect(markdown).not.toContain("hidden");
  expect(markdown).not.toContain("Secret");
  expect(renderEntry(entry, { sectionOrder: [] })).not.toContain("Custom blocks");

  const renderer = await createMarkdownRenderer(process.cwd());
  const html = renderer.render(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("_toDisplayString");
  expect(html).not.toContain("<script>");
});

test("renders an absent optional custom-block value as an empty table cell", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
        optional: true,
      },
    }),
  );
  const [entry] = parseCssDocs("/** @component card\n * @priority\n */ .card {}", {
    configuration,
  });

  expect(renderEntry(entry)).toContain("| &#64;priority | valid | — |");
});

test("renders projected selector contexts separately from authored related records", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.selectorContexts = [
    { target: { name: "button", kind: "component", sourceKey: "card.ts" }, start: 5, end: 14 },
  ];

  expect(renderEntry(entry)).not.toContain("button");
  expect(renderEntry(entry, { includePrivate: true })).toContain(
    "## Selector contexts\n\n- button",
  );
});

test("renders dynamic part families and their descriptions", () => {
  const css =
    "/** @component card\n * @part .card__item-* - Dynamic items.\n */ .card {} .card__item-aaaa {}";
  const start = css.indexOf("aaaa");
  const [entry] = parseCssDocs(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(renderEntry(entry)).toContain("| `.card__item-*` | Dynamic items. |");
});

test("resolved restricted membership renders a parent notice", () => {
  const [item] = parseCssDocs("/** @component item */ .item {}");
  item.membership = {
    status: "resolved",
    parent: { name: "parent", kind: "component" },
    restricted: true,
    implied: false,
    reciprocal: false,
    missingReciprocity: false,
    conflict: false,
    restrictionMismatch: false,
  };
  const markdown = renderEntry(item, {
    includePrivate: true,
    resolveComponent: (name) =>
      name === "parent" ? { name: "parent", href: "./parent.md" } : undefined,
  });

  expect(markdown).toContain("Only used within [parent](./parent.md).");
});

test("Vue-safe code spans protect state selectors, class names, and tokens", async () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.className = '[data-value="{{classValue}}"]';
  entry.states = [{ name: "aria-label", kind: "attribute", selector: '[aria-label="{{state}}"]' }];
  entry.cssPropertiesConsumed = [{ name: "--{{token}}" }];
  const renderer = await createMarkdownRenderer(process.cwd());
  for (const resolveToken of [undefined, () => ({ value: "red" })]) {
    const html = renderer.render(renderEntry(entry, { resolveToken }));
    const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

    expect(compiled.errors).toEqual([]);
    expect(compiled.code).not.toContain("_toDisplayString");
    expect(html).toContain('<code v-pre="">');
    expect(html).toContain("{{state}}");
    expect(html).toContain("{{token}}");
    expect(html).toContain("{{classValue}}");
  }
});

test("single-record rendering hides unverified inline targets", () => {
  const [entry] =
    parseCssDocs(`/** @component visible - Read {@link component:secret} or {@link component:hidden | Guide}.
 */ .visible {}`);
  const output = renderEntry(entry);

  expect(output).toContain("reference");
  expect(output).toContain("Guide");
  expect(output).not.toContain("secret");
  expect(output).not.toContain("hidden");
});

test("renders registered initial values instead of legacy defaults", () => {
  const [entry] = parseCssDocs(`/** @component card - Card. */ .card {}
@property --color { syntax: "<color>"; inherits: false; initial-value: red; }`);
  const page = renderEntry(entry);

  expect(page).toContain("| Property | Type | Initial value | Description |");
  expect(page).toContain("`red`");
});

test("table code containing Vue interpolation remains literal", async () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.cssPropertiesDeclared.push({ name: "--test", syntax: "{{danger}} | <tag>" });
  const renderer = await createMarkdownRenderer(process.cwd());
  const html = renderer.render(renderEntry(entry));
  const compiled = compileTemplate({ source: html, filename: "fixture.vue", id: "fixture" });

  expect(compiled.errors).toEqual([]);
  expect(html).toContain('<code v-pre="">');
  expect(compiled.code).toContain("{{danger}}");
  expect(compiled.code).not.toContain("_ctx.danger");
});

test("escapes authored group headings on the index page", () => {
  const entries = parseCssDocs(`/** @component card
 * @group {{ group }} <script>
 */
.card {}`);
  const page = renderIndex(entries);

  expect(page).toContain("## &#123;&#123; group }} &lt;script>");
  expect(page).not.toContain("{{ group }}");
  expect(page).not.toContain("<script>");
});

test("renders documentation names with their CSS selectors", () => {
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
  const page = renderEntry(entry);

  expect(page).toContain("`loading` (`.button--busy`)");
  expect(page).toContain("`glyph` (`.button__icon`)");
  expect(page).toContain("shell (.frame)");
});

test("renders legacy-looking modifier descriptions as prose, not alias relationships", () => {
  const [entry] = parseCssDocs(`/** @component button - Button.
 * @modifier .button--alt - @alias {@link url("https://example.com") | guide} is prose.
 */
.button {}
.button--alt {}`);
  const page = renderEntry(entry);

  expect(page).toContain("@alias [guide](https://example.com) is prose.");
  expect(page).not.toContain("_Alias_");
  expect(page).not.toContain("maps to");
});

test("renders a bare deprecation notice", () => {
  const [entry] = parseCssDocs("/** @component card\n * @deprecated\n */ .card {}");

  expect(renderEntry(entry)).toContain("> Deprecated");
});

test("renders member, declaration, and modifier facets with optional details", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @remarks compat - Modern browsers
 * @remarks a11y - Add a label.
 * @remarks see - Card guide
 */ .card {}`);
  entry.since = "1.0";
  entry.group = "Surfaces";
  entry.deprecated = "Use panel.";
  entry.releaseStage = "preview";
  entry.modifiers.push(
    { name: "busy", prop: "busy", interaction: true },
    { name: "old", prop: "old", deprecated: { canonical: "new" } },
    { name: "legacy", prop: "legacy", deprecated: { note: "Retired" } },
    { name: "alt", prop: "alt", alias: { canonical: "new" } },
    { name: "other", prop: "other", description: "@alias Same as new" },
  );
  entry.parts.push({ name: "content" });
  entry.shadowParts.push({ name: "label", description: "Label" });
  entry.pseudoElements.push({ name: "before" });
  entry.states.push(
    { kind: "custom", name: "loading" },
    { kind: "attribute", name: "expanded", selector: "[aria-expanded=true]" },
    { kind: "class", name: "open" },
  );
  entry.slots.push({ name: "" });
  entry.cssPropertiesDeclared.push({ name: "--gap" });
  entry.functions.push({ name: "--size", parameters: [] });
  entry.animations.push({ name: "fade" });
  entry.layers.push({ name: "components" });
  entry.conditions.push({ type: "container", containerName: "card", query: "(width > 20px)" });
  entry.scopes.push({ prelude: "(.card)", description: "Card content." });
  const page = renderEntry(entry, {
    includePrivate: true,
    classNames: { stage: { preview: "release-preview" } },
  });
  for (const text of [
    "Use panel.",
    '<span class="release-preview">preview</span>',
    "**Since:** 1.0",
    "**Group:** Surfaces",
    "_Interaction_",
    "use `.new`.",
    "Retired",
    "maps to `.new`.",
    "@alias Same as new",
    "`::part(label)`",
    "`::before`",
    "`:state(loading)`",
    "`[aria-expanded=true]`",
    "_(default)_",
    "`--gap`",
    "`--size`",
    "`fade`",
    "`components`",
    "card (width > 20px)",
    "(.card)",
    "Card content.",
    "Modern browsers",
    "Add a label.",
    "Card guide",
  ]) {
    expect(page).toContain(text);
  }
});

test("renders modifier effects without authored descriptions", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.modifiers.push(
    {
      name: "active",
      prop: "active",
      affects: [{ target: "card" }],
    },
    {
      name: "alias",
      prop: "alias",
      alias: {},
    },
  );
  const page = renderEntry(entry);

  expect(page).toContain("_Affects_: `card`");
  expect(page).toContain("_Alias_");
});

test("renders resolved and unresolved record references with cardinality and nested variants", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.structure = [
    {
      selector: ".card",
      children: [
        { selector: "@badge:optional", children: [] },
        { selector: "@component panel:many restricted", children: [] },
        { selector: ".item", colocated: "#shell", children: [] },
        {
          selector: "",
          children: [],
          variants: [
            { nodes: [{ selector: "slot", children: [] }] },
            { name: "Other", nodes: [{ selector: ".fallback", children: [] }] },
          ],
        },
      ],
    },
  ];
  const page = renderEntry(entry, {
    includePrivate: true,
    structureView: "text",
    resolveComponent: (name) => (name === "badge" ? { name: "Badge", href: "/badge" } : undefined),
  });

  expect(page).toContain("Badge (component, 0..1)");
  expect(page).toContain("panel (component, 0..n)");
  expect(page).toContain(".item + #shell (component)");
  expect(page).toContain("(choose one)");
  expect(page).toContain("Variant 1");
  expect(page).toContain("‹content›");
  expect(page).toContain("[Badge](/badge)");
});
