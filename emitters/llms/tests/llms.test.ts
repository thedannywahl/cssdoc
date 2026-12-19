import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { renderLlms, writeLlms } from "../src/index.ts";

test("identifies family-covered modifiers without replacing concrete descriptions", () => {
  const entries = parseCssDocs(
    `/** @utility layout - Layout.
 * @selector .--display-flex
 * @global
 * @modifier --display-* - Display variants.
 * @modifier --display-flex - Flex layout.
 */ .--display-flex {} .--display-block {} .--position-fixed {}`,
    { modifierConvention: "rscss" },
  );
  const output = renderLlms(entries);

  expect(output).toContain("`--display-block` (family: `--display-*`)");
  expect(output).toContain("`--display-flex` (Flex layout.)");
  expect(output).toContain("`--position-fixed`");
  expect(output).not.toContain("`--position-fixed` (family:");
});

test("includes part pseudo selectors and aliases without exposing private prose", () => {
  const entries = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before {@as decoration} - Public decoration.
 * @pseudo body::after {@private} - Secret decoration.
 */ .card {}
.card__body::before, .card__body::after {}`);
  const output = renderLlms(entries);

  expect(output).toContain("`.card__body::before` (part: `body`; as `decoration`)");
  expect(output).toContain("Public decoration.");
  expect(output).toContain("`.card__body::after` (part: `body`)");
  expect(output).not.toContain("Secret decoration.");
});

test("includes part states with their owners and keeps private state prose out", () => {
  const entries = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:disabled - Body disabled.
 * @cssstate .card__footer:disabled {@private} - Secret state.
 */ .card:disabled {}
.card__body:disabled, .card__footer:disabled {}`);
  const output = renderLlms(entries);

  expect(output).toContain("`:disabled`");
  expect(output).toContain("`.card__body:disabled` (part: `body`) (Body disabled.)");
  expect(output).toContain("`.card__footer:disabled` (part: `card__footer`)");
  expect(output).not.toContain("Secret state.");
});

test("includes part modifiers with ownership and public prose", () => {
  const entries = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier .card__body--compact {@as condensed} {@interaction} - Compact body.
 * @modifier .card__body--secret {@private} - Secret modifier.
 */ .card {}
.card__body {}
.card__body--compact {}
.card__body--secret {}`);
  const output = renderLlms(entries);

  expect(output).toContain("`condensed` (`.card__body--compact`) (part: `body`)");
  expect(output).toContain("Compact body.");
  expect(output).toContain("interaction");
  expect(output).toContain("`.card__body--secret` (part: `body`)");
  expect(output).not.toContain("Secret modifier.");
});

test("includes public typed and declared-untyped custom blocks in the digest", () => {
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
      },
    }),
  );
  configuration.addTagDefinition(new CssDocTagDefinition({ tagName: "note", syntaxKind: "block" }));
  const entries = parseCssDocs(
    `/** @component card
 * @priority true - Public explanation.
 * @note - More context.
 */ .card {}`,
    { configuration },
  );
  const output = renderLlms(entries, { configuration });

  expect(output).toContain("Custom blocks:");
  expect(output).toContain("(valid) true");
  expect(output).toContain("Public explanation.");
  expect(output).toContain("(untyped)");
  expect(output).toContain("More context&#46;");
});

test("includes public selector contexts and omits private or unresolved targets", () => {
  const [owner, visible, hidden] = parseCssDocs(
    `/** @component card */ .card {}
/** @component button */ .button {}
/** @component secret {@private} */ .secret {}`,
    { fileName: "components.css" },
  );
  owner.selectorContexts = ["button", "secret", "missing"].map((name) => ({
    target: { name, kind: "component", sourceKey: "components.css" },
    start: 5,
    end: 14,
  }));
  const output = renderLlms([owner, visible, hidden]);

  expect(output).toContain("Selector contexts: button");
  expect(output).not.toContain("secret");
  expect(output).not.toContain("missing");
});

test("resolves embedded interpolations before writing the digest", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-llms-interpolation-"));
  try {
    const result = writeLlms({
      css: "/** @component card */ const style = css`.card {} .card--${size} {}`;",
      sourceKey: "card.js",
      lang: "js",
      outFile: join(outDir, "llms.txt"),
      resolveInterpolations: (_source, projection) =>
        projection.interpolations.map((range) => ({ ...range, kind: "literal", value: "big" })),
    });

    expect(readFileSync(result.outFile, "utf8")).toContain("card--big");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("renders dynamic part families and their descriptions", () => {
  const css =
    "/** @component card\n * @part .card__item-* - Dynamic items.\n */ .card {} .card__item-aaaa {}";
  const start = css.indexOf("aaaa");
  const entries = parseCssDocs(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(renderLlms(entries)).toContain("`.card__item-*` (Dynamic items.)");
});

test("renders a bare deprecation notice", () => {
  const entries = parseCssDocs("/** @component card\n * @deprecated\n */ .card {}");

  expect(renderLlms(entries)).toContain("\nDeprecated\n");
});

const CSS = `
/**
 * @component button - The primary action control.
 * @annotation 1 - Focus ring remains visible.
 * @ref 1
 * @modifier -color-secondary — A lower-emphasis action.
 * @modifier -variant-old {@deprecated} {@replacement -color-secondary}
 * @modifier -size-small {@alias -size-sm}
 * @part .icon — A leading glyph.
 * @cssstate loading — Awaiting a response.
 */
.button { color: red; }
.button.-color-secondary { color: blue; }
.button.-variant-old { color: gray; }
.button.-size-sm { font-size: 0.875rem; }
.button.-size-small { font-size: 0.875rem; }
@scope (.button) { :scope > .icon { width: 1em; } }
.button:state(loading) { opacity: 0.5; }
@property --button-radius { syntax: "<length>"; inherits: false; }

/**
 * @utility spacing - Margin helpers.
 */
.m-sm { margin: 0.5rem; }
`;

test("renders public structured links in record deprecation guidance", () => {
  const index = createIndex(`/** @component card
 * @deprecated - Use {@link component:other | Other}; ask {@link component:secret | Hidden}.
 */ .card {}
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`);
  const output = renderLlms(index.entries);

  expect(output).toContain("Use [Other](./other.md); ask Hidden.");
  expect(output).not.toContain("component:secret");
});

test("renders public summary links with configured digest destinations", () => {
  const index = createIndex(
    `/** @component card - 😀 See {@link component:other | Other} and {@link component:secret | Hidden}.
 */ .card {}
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`,
    { file: "card.css" },
  );
  const lookup = { workspace: { complete: true, sources: [{ index, sourceKey: "card.css" }] } };
  const out = renderLlms(index.entries, {
    lookupFor: () => lookup,
    baseHref: "/docs/",
    destinations: { other: "widgets/other" },
  });

  expect(out).toContain("😀 See [Other](/docs/widgets/other.md) and Hidden.");
  expect(out).not.toContain("component:secret");
});

test("renders structured links in digest member descriptions", () => {
  const index = createIndex(`/** @component card
 * @modifier .card--busy - See {@link component:other | Other}.
 * @part .card__icon - Use {@link component:other | Icon guide}.
 */ .card {}
.card--busy {}
.card__icon {}
/** @component other */ .other {}`);
  const digest = renderLlms(index.entries);

  expect(digest).toContain("[Other](./other.md)");
  expect(digest).toContain("[Icon guide](./other.md)");
});

test("includes declared custom-property descriptions and their links", () => {
  const entries = parseCssDocs(`/** @component card
 * @property --card-size {@syntax "<length>"} - See {@link component:other | sizing}.
 */ .card {}
@property --card-size { syntax: "<length>"; inherits: false; initial-value: 0px; }
/** @component other */ .other {}`);
  const output = renderLlms(entries);

  expect(output).toContain("`--card-size` &lt;length> (See [sizing](./other.md).)");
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
  const digest = renderLlms([entry]);

  expect(digest).toContain("deprecated → `.card--new`");
  expect(digest).toContain("See [guide](https://example.com).");
  expect(digest).toContain("alias → `.card--new`");
  expect(digest).toContain("Alternate style.");
});

test("renders BEM modifier names without inventing a prefix", () => {
  const digest = renderLlms(
    parseCssDocs(`/** @component card */
.card {}
.card--large {}`),
  );

  expect(digest).toContain("`card--large`");
  expect(digest).not.toContain("`-card--large`");
});

test("includes consumed tokens and guidance without duplicating declarations", () => {
  const entries = parseCssDocs(`/** @component card
 * @token --card-radius - See {@link component:other | Guide}.
 * @token --card-secret - See {@link component:secret | Hidden}.
 * @token - General <img src="https://example.test/x"> guidance.
 */
.card { border-radius: var(--card-radius); padding: var(--card-owned); color: var(--card-secret); }
@property --card-owned { syntax: "<length>"; inherits: false; initial-value: 0px; }
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`);
  const digest = renderLlms(entries);

  expect(digest).toContain("Tokens consumed: `--card-radius` (See [Guide](./other.md).)");
  expect(digest).toContain("`--card-secret` (See Hidden.)");
  expect(digest).not.toContain("secret.md");
  expect(digest).toContain("Tokens: General &lt;img");
  expect(digest).not.toContain('<img src="https://example.test/x">');
  expect(digest.split("--card-owned")).toHaveLength(2);
});

test("keeps private token prose out of the public digest", () => {
  const [entry] = parseCssDocs("/** @component card */ .card {}");
  entry.tokenProse.push({ text: "Private token guidance.", private: true });

  expect(renderLlms([entry])).not.toContain("Private token guidance.");
});

test("renders accessibility remarks with links and omits private guidance", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @remarks a11y - See {@link url("https://example.com/a11y") | guide}.
 * @remarks a11y {@private} - Private guidance.
 */ .card {}`);
  const digest = renderLlms([entry]);

  expect(digest).toContain("Accessibility: See [guide](https://example.com/a11y).");
  expect(digest).not.toContain("Private guidance.");
});

test("includes documentation names and CSS selectors in the digest", () => {
  const [entry] = parseCssDocs(`/** @component button - Button.
 * @modifier .button--busy {@as loading} - Busy.
 * @part .button__icon {@as glyph} - Icon.
 */
.button {}
.button--busy {}
.button__icon {}`);
  const out = renderLlms([entry]);

  expect(out).toContain("`loading` (`.button--busy`) (Busy.)");
  expect(out).toContain("`glyph` (`.button__icon`) (Icon.)");
});

test("includes modifier effect targets and prose in the digest", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .card--busy - Busy.
 * @affects modifier(.card--busy) -> card#pseudo-element(::before) - Adds content.
 */
.card {}
.card--busy {}`);

  expect(renderLlms([entry])).toContain(
    "Busy.; affects `card#pseudo-element(::before)` — Adds content.",
  );
});

test("renders a compact per-component digest with a title and blockquote", () => {
  const out = renderLlms(parseCssDocs(CSS, { modifierConvention: "rscss" }), {
    title: "My CSS",
    intro: "Class-based styles.",
  });

  expect(out.startsWith("# My CSS\n")).toBe(true);
  expect(out).toContain("> Class-based styles.");
  expect(out).toContain("## button — `.button`");
  expect(out).toContain("The primary action control.");
});

test("collapses Unicode whitespace in summaries without changing literal modifier prefixes", () => {
  const entries = parseCssDocs(CSS, { modifierConvention: "rscss" });
  entries[0].summary = "First\u00A0 \nsecond";

  expect(renderLlms(entries)).toContain("First second");
  expect(renderLlms(entries)).toContain("`-color-secondary`");
});

test("sanitizes authored Markdown links and escapes markup outside code", () => {
  const [entry] = parseCssDocs("/** @component button */ .button {}");
  entry.summary =
    '[unsafe](javascript:alert(1)) [safe](https://example.com) <https://example.com> <user@example.com> <javascript:alert(1)> <img src="https://example.com/p"> {{value}} `<tag>`';
  const out = renderLlms([entry], { title: "<title> {{name}}" });

  expect(out).not.toContain("](javascript:");
  expect(out).toContain("&lt;javascript:alert(1)>");
  expect(out).toContain("[safe](https://example.com)");
  expect(out).toContain("<https://example.com>");
  expect(out).toContain("<user@example.com>");
  expect(out).toContain("&lt;img");
  expect(out).toContain("&#123;&#123;value}}");
  expect(out).toContain("`<tag>`");
  expect(out).toContain("# &lt;title> &#123;&#123;name}}");
});

test("summarizes each facet on one line and marks the utility kind", () => {
  const out = renderLlms(parseCssDocs(CSS, { modifierConvention: "rscss" }));

  expect(out).toContain(
    "- Modifiers: `-color-secondary` (A lower-emphasis action.), `-size-sm`, `-size-small` (alias → `-size-sm`), `-variant-old` (deprecated → `-color-secondary`)",
  );
  expect(out).toContain("- Annotations: `1` (Focus ring remains visible.)");
  expect(out).toContain("- Refs: `1`");
  expect(out).toContain("- Parts: `.icon` (A leading glyph.)");
  expect(out).toContain("- States: `:state(loading)`");
  expect(out).toContain("- Custom properties: `--button-radius` &lt;length>");
  expect(out).toContain("## spacing (utility) — `.m-sm`");
});

test("projects private links in llms output", () => {
  const css = `/** @component visible - See {@link component:card}.
 */ .visible {}
/** @component card {@private} */ .card {}`;
  const index = createIndex(css);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const digest = renderLlms(index.entries, { lookupFor: () => lookup });

  expect(digest).toContain("See reference.");
  expect(digest).not.toContain("component:card");
});

test("private-link labels stay plain and escaped in llms Markdown", () => {
  const css = `/** @component visible - Read {@link component:card | <tag>{{secret}}}.
 */ .visible {}
/** @component card {@private} */ .card {}`;
  const index = createIndex(css);
  const lookup = { workspace: { complete: true, sources: [{ index }] } };
  const digest = renderLlms(index.entries, { lookupFor: () => lookup });

  expect(digest).not.toContain("{@link");
  expect(digest).not.toContain("component:card");
  expect(digest).toContain("&#60;tag&#62;");
  expect(digest).toContain("&#123;");
});

test("omits internal records by default and includes them on request", () => {
  const entries = parseCssDocs(`
/** @component public-card */
.public-card {}

/** @component author-note {@private} */
.author-note {}
`);

  expect(renderLlms(entries)).not.toContain("author-note");
  expect(renderLlms(entries, { includeInternal: true })).toContain("## author-note [internal]");
});

test("summarizes less common component facets and modifier guidance", () => {
  const [entry] = parseCssDocs(
    "/** @component card\n * @remarks a11y - Provide a label.\n */ .card {}",
  );
  entry.parts.push({ name: "content" });
  entry.shadowParts.push({ name: "label", description: "Label text" }, { name: "icon" });
  entry.pseudoElements.push({ name: "before", description: "Decoration" }, { name: "after" });
  entry.states.push(
    { name: "disabled", kind: "pseudo-class" },
    { name: "is-open", kind: "class" },
    { name: "aria-expanded", kind: "attribute", selector: '[aria-expanded="true"]' },
    { name: "aria-busy", kind: "attribute" },
  );
  entry.slots.push({ name: "" }, { name: "actions" });
  entry.functions.push({ name: "--scale", parameters: ["--size"] });
  entry.cssPropertiesDeclared.push({ name: "--card-color" });
  entry.layers.push({ name: "components" });
  entry.modifiers.push(
    { name: "old", prop: "old", deprecated: { note: "Use the new variant" } },
    { name: "alternate", prop: "alternate", alias: { note: "Equivalent" } },
  );
  entry.deprecated = "Replace this component.";
  const digest = renderLlms([entry]);

  expect(digest).toContain("- Shadow parts: `::part(label)` (Label text), `::part(icon)`");
  expect(digest).toContain("- Parts: `.content`");
  expect(digest).toContain("- Custom properties: `--card-color`");
  expect(digest).toContain("- Pseudo-elements: `::before` (Decoration), `::after`");
  expect(digest).toContain(
    '- States: `:disabled`, `.is-open`, `[aria-expanded="true"]`, `[aria-busy]`',
  );
  expect(digest).toContain("- Slots: `(default)`, `actions`");
  expect(digest).toContain("- Functions: `--scale(--size)`");
  expect(digest).toContain("- Layers: `components`");
  expect(digest).toContain("`old` (deprecated Use the new variant)");
  expect(digest).toContain("`alternate` (alias Equivalent)");
  expect(digest).toContain("Deprecated: Replace this component.");
  expect(digest).toContain("- Accessibility: Provide a label.");
});

test("targeted remarks render beside their modifier without private leakage", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Replace old variant.
 * @remarks deprecation {@for .card--old} {@private} - Private migration detail.
 */
.card {}
.card--old {}`);
  const digest = renderLlms([entry]);

  expect(digest).toContain("deprecated Replace old variant.");
  expect(digest).not.toContain("Private migration detail.");

  const privateDigest = renderLlms([entry], { includePrivate: true });

  expect(privateDigest).toContain("Private migration detail.");
});

test("targeted part modifier remarks render beside their owner", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier body.card__body--old {@deprecated}
 * @remarks deprecation {@for body.card__body--old} - Body guidance.
 */ .card {}
.card__body {}
.card__body--old {}`);
  const digest = renderLlms([entry]);

  expect(digest).toContain("deprecated Body guidance.");
  expect(digest.match(/Body guidance\./gu)).toHaveLength(1);
});

test("preserves qualified part modifier relationship targets", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @part .card__body {@as content} - Body.
 * @modifier content.card__body--old {@deprecated} {@replacement content.card__body--new}
 */ .card {}
.card__body {}
.card__body--old {}
.card__body--new {}`);

  expect(renderLlms([entry])).toContain("content.card__body--new");
  expect(renderLlms([entry])).not.toContain(".content.card__body--new");
});

test("targeted remarks retain links when the same prose occurs elsewhere", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - See {@link url("https://example.com/guide") | Guide}.
 * @remarks usage - See {@link url("https://example.com/guide") | Guide}.
 * @remarks deprecation {@for .card--old} {@private} - {@link url("https://example.com/private") | Private}.
 */
.card {}
.card--old {}`);
  const digest = renderLlms([entry]);

  expect(digest).toContain("[Guide](https://example.com/guide)");
  expect(digest).not.toContain("example.com/private");
  expect(renderLlms([entry], { includePrivate: true })).toContain(
    "[Private](https://example.com/private)",
  );
});

test("writes a digest to a nested output path from embedded CSS", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-llms-"));
  try {
    const outFile = join(directory, "nested", "llms.txt");
    const result = writeLlms({
      css: "<style>/** @component card */ .card {}</style>",
      sourceKey: "component.html",
      lang: "html",
      outFile,
      title: "Components",
    });

    expect(result.outFile).toBe(outFile);
    expect(readFileSync(outFile, "utf8")).toContain("## card");
    expect(readFileSync(outFile, "utf8")).toContain("# Components");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("requires a single identified source for llms output", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-llms-source-"));
  const outFile = join(directory, "llms.txt");
  try {
    const css = "/** @component card */ .card {}";

    expect(() => writeLlms({ css, outFile })).toThrow(/sourceKey/u);
    expect(() => writeLlms({ css, sourceKey: "../card.css", outFile })).toThrow(/sourceKey/u);
    expect(() =>
      // @ts-expect-error Arrays are rejected for single-source builds.
      writeLlms({ css: [css], sourceKey: "card.css", outFile }),
    ).toThrow(/single source/u);
    expect(() => writeLlms({ entries: [], css, sourceKey: "card.css", outFile })).toThrow(
      /either entries/u,
    );
    expect(() => writeLlms({ outFile })).toThrow(/required/u);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
