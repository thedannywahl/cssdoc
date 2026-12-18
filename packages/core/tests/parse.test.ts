import { parse as parsePostcss } from "postcss";
import { expect, test } from "vite-plus/test";

import { parsePlainDocComment as parseDocComment, parseStructure } from "../src/grammar.ts";
import {
  CssDocConfiguration,
  CssDocTagDefinition,
  parseCssDocs,
  structureCustomMediaRefs,
  toJson,
  toMermaid,
  toMermaidVariants,
} from "../src/index.ts";
import { ModifierMatcher } from "../src/modifier.ts";
import { splitAstPartArg as splitPartArg } from "../src/part-identity.ts";

test("parses the first doc comment after a BOM without shifting its source location", () => {
  const entries = parseCssDocs("\uFEFF/** @component card - Card. */\n.card {}");

  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatchObject({
    name: "card",
    summary: "Card. ",
    source: { line: 1, column: 2 },
  });
});

// A fixture mirroring the real generated output: authored @component doc comments delimit records; the
// modifiers / parts / tokens / deprecations are all things the parser must derive from the CSS itself.
const FIXTURE = `
/* Component styles */

/**
 * @component button - The primary action control.
 * @modifier -color-secondary — A lower-emphasis action.
 */
.button {
  background: var(--color-background-interactive-action-primary-base);
}
.button.-color-secondary {
  background: var(--color-background-interactive-action-secondary-base);
}
.button.-size-sm { font-size: 0.75rem; }
.button.-size-small { font-size: 0.75rem; }

/**
 * @component badge - A small count or status dot.
 */
.badge-wrapper { position: relative; }
.badge { background: var(--component-badge-color-primary); }
.badge.-color-danger { background: var(--color-background-danger); }
/* @deprecated → use .-color-danger */
.badge.-variant-error { background: var(--color-background-danger); }

/**
 * @component menu
 */
.menu { min-width: 10rem; }
@scope (.menu) {
  :scope > .item { padding: 0.5rem; }
  :scope > .separator { height: 1px; }
}

/**
 * @component progress-circle
 */
@property --value { syntax: "<number>"; inherits: true; initial-value: 0; }
.progress-circle { --value: 0; }
`;

test("splits records on @component and extracts the base class + summary + demo", () => {
  const model = parseCssDocs(FIXTURE);
  const names = model.map((e) => e.name);

  expect(names).toEqual(["button", "badge", "menu", "progress-circle"]);

  const button = model.find((e) => e.name === "button")!;

  expect(button.className).toBe(".button");
  expect(button.summary).toBe("The primary action control.");
});

test("modifiers are AST-extracted, prop/value split, and annotated with @modifier prose (rscss)", () => {
  const button = parseCssDocs(FIXTURE, { modifierConvention: "rscss" }).find(
    (e) => e.name === "button",
  )!;
  const secondary = button.modifiers.find((m) => m.name === "-color-secondary")!;

  expect(secondary.prop).toBe("color");
  expect(secondary.value).toBe("secondary");
  expect(secondary.description).toBe("A lower-emphasis action.");
  // Both the short and long size spellings surface (withSizeAliases twins).
  expect(button.modifiers.map((m) => m.name)).toEqual(
    expect.arrayContaining(["-color-secondary", "-size-sm", "-size-small"]),
  );
});

test("deprecated-alias comment links the alias modifier to its canonical (rscss)", () => {
  const badge = parseCssDocs(FIXTURE, { modifierConvention: "rscss" }).find(
    (e) => e.name === "badge",
  )!;

  // The base class is the one ending in the record name, not the first bare sibling (.badge-wrapper).
  expect(badge.className).toBe(".badge");

  const alias = badge.modifiers.find((m) => m.name === "-variant-error")!;

  expect(alias.deprecated?.canonical).toBe("-color-danger");
});

test("base class resolves under a masked `${p}` prefix, over a wrapper-first bare rule", () => {
  // As the projection emits it: `${p}` is masked to `aaaa`, so the name abuts the prefix with no `-`
  // (`.aaaabadge`). The base class must still be `.aaaabadge`, not the first bare rule `.aaaabadge-wrapper`.
  const src = [
    "/**",
    " * @component badge - A badge.",
    " */",
    ".aaaabadge-wrapper { position: relative; }",
    ".aaaabadge { background: red; }",
  ].join("\n");
  const [badge] = parseCssDocs(src, { modifierConvention: "rscss" });

  expect(badge.className).toBe(".aaaabadge");
});

test("base class inference accepts an upper-case-led prefix / PascalCase class, not just lowercase", () => {
  // Inference used to require a lowercase-first bare class, so an upper-case namespace (`.PFX-badge`) or
  // a PascalCase class (`.Card`) was skipped and it fell back to the bare `@name` — silently producing a
  // className that no longer matched the CSS (and a wrong prefix for modifier derivation).
  const prefixed = [
    "/**",
    " * @component badge - A badge.",
    " * @modifier -color-danger — Danger.",
    " */",
    ".PFX-badge { background: gray; }",
    ".PFX-badge.-color-danger { background: red; }",
  ].join("\n");
  const [badge] = parseCssDocs(prefixed, { modifierConvention: "rscss" });

  expect(badge.className).toBe(".PFX-badge");
  // The `PFX-` prefix boundary is honoured, so the chained class is still the `-color-danger` modifier.
  expect(badge.modifiers.map((m) => m.name)).toContain("-color-danger");

  // A single PascalCase class resolves to itself (previously mis-inferred to `.card`).
  const pascal = ["/**", " * @component card - A card.", " */", ".Card { display: block; }"].join(
    "\n",
  );
  const [card] = parseCssDocs(pascal);

  expect(card.className).toBe(".Card");
});

test("@selector sets className to any CSS selector", () => {
  const attr = parseCssDocs(
    [
      "/**",
      " * @component x-banner - A dismissible banner.",
      ' * @selector [data-slot="action"][aria-disabled="true"]',
      " */",
    ].join("\n"),
  );

  expect(attr[0].className).toBe('[data-slot="action"][aria-disabled="true"]');

  const id = parseCssDocs(
    ["/**", " * @component root - Root.", " * @selector #app", " */"].join("\n"),
  );

  expect(id[0].className).toBe("#app");

  const host = parseCssDocs(
    ["/**", " * @component my-button - A button.", " * @selector :host", " */"].join("\n"),
  );

  expect(host[0].className).toBe(":host");
});

test("@selector retains whitespace within functional selectors", () => {
  const [entry] = parseCssDocs(`/** @component card - A card.
 * @selector .card:is(.a, .b)
 */
.card:is(.a, .b) {}`);

  expect(entry.className).toBe(".card:is(.a, .b)");
});

test("@selector ignores whitespace inside attributes when resolving scope ownership", () => {
  const [entry] = parseCssDocs(
    `/** @component card - A card.
 * @selector .card.is-ready[data-label="a b"]
 */
@scope (.card) { &.-open {} }`,
    { modifierConvention: "rscss" },
  );

  expect(entry.modifiers.map((item) => item.name)).toContain("-open");
});

test("@class is ignored unless registered as a custom tag", () => {
  const css = `/**\n * @component badge\n * @selector #chosen\n * @class .ignored\n */\n.badge { color: red; }`;
  const [entry] = parseCssDocs(css);

  expect(entry.className).toBe("#chosen");
  expect(entry.customBlocks).toBeUndefined();

  const inferred = `/**\n * @component badge\n * @class .ignored\n */\n.badge { color: red; }`;

  expect(parseCssDocs(inferred)[0].className).toBe(".badge");

  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "@class", syntaxKind: "block" }),
  );
  const [custom] = parseCssDocs(css, { configuration });

  expect(custom.className).toBe("#chosen");
  expect(custom.customBlocks).toEqual({ class: [".ignored"] });
});

test("@part derives name from selector type and stores selector on the part when non-class", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component x-banner - A dismissible banner.",
      ' * @part [data-slot="action"] — The action area.',
      " * @part #dismiss — The dismiss button.",
      " * @part :host — The shadow host.",
      " * @part .content — The message body.",
      " */",
      ".x-banner {}",
      '.x-banner [data-slot="action"] {}',
      ".x-banner #dismiss {}",
      ":host {}",
      ".x-banner .content {}",
    ].join("\n"),
  );

  // Attribute selector: derived name is the first attribute key; selector stored on part.
  const attrPart = entry.parts.find((p) => p.name === "data-slot");

  expect(attrPart).toBeDefined();
  expect(attrPart!.selector).toBe('[data-slot="action"]');

  // ID selector: name strips #; selector stored.
  const idPart = entry.parts.find((p) => p.name === "dismiss");

  expect(idPart?.selector).toBe("#dismiss");

  // :host: name is "host"; selector stored.
  const hostPart = entry.parts.find((p) => p.name === "host");

  expect(hostPart?.selector).toBe(":host");

  // Class selector: name strips dot; no selector stored (falls back to .content).
  const classPart = entry.parts.find((p) => p.name === "content");

  expect(classPart?.selector).toBeUndefined();
});

test("@part with descendant chain: full selector stored, alias or final-compound names the part", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component x-banner",
      ' * @part [class$="-section"] > ._inner > .label {@as poll-label} — The poll label.',
      ' * @part [class$="-section"] > ._inner — No alias; name from final compound.',
      " */",
      ".x-banner {}",
      '[class$="-section"] > ._inner > .label {}',
      '[class$="-section"] > ._inner {}',
    ].join("\n"),
  );

  // Alias form: full chain stored as selector, alias is the name.
  const aliased = entry.parts.find((p) => p.name === "poll-label");

  expect(aliased).toBeDefined();
  expect(aliased!.selector).toBe('[class$="-section"] > ._inner > .label');
  expect(aliased!.description).toBe("The poll label.");

  // No-alias form: name derived from final compound (._inner → _inner).
  const noAlias = entry.parts.find((p) => p.name === "_inner");

  expect(noAlias).toBeDefined();
  expect(noAlias!.selector).toBe('[class$="-section"] > ._inner');

  // No spurious part named "class" from the attribute key of the chain's first segment.
  expect(entry.parts.find((p) => p.name === "class")).toBeUndefined();
});

test.each([">", "~", "+"])(
  "part selectors distinguish %s combinators from aliases",
  (combinator) => {
    const selector = `.parent ${combinator} button`;

    expect(splitPartArg(selector)).toEqual({ selector, name: "button", description: undefined });
    expect(splitPartArg(`${selector} {@as alias_2-x} — Description`)).toEqual({
      selector,
      name: "alias_2-x",
      description: "Description",
    });
  },
);

test("inScope scan only derives parts from the final compound of a descendant chain", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component menu - A menu.",
      " */",
      ".menu {}",
      "@scope (.menu) {",
      "  :scope > .group > .item { padding: 0.5rem; }",
      "}",
    ].join("\n"),
  );

  // .item is the final compound — it is a part.
  expect(entry.parts.map((p) => p.name)).toContain("item");
  // .group is an intermediate scoping ancestor — it must NOT become a spurious part.
  expect(entry.parts.map((p) => p.name)).not.toContain("group");
});

test("@modifier derives key from selector: attribute stores inner content, ID/host strip prefix", () => {
  // @modifier handles the same selector forms as @part for authoring consistency. The stored key
  // matches what the AST extractor produces for each convention (inner content for attribute).
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component x-banner",
      ' * @modifier [data-size="compact"] — Compressed layout.',
      " * @modifier #dismiss — Dismiss-button active state.",
      " * @modifier :host — Host-level modifier.",
      " * @modifier .content — A class modifier.",
      " * @modifier -without-action — Flag: no action slot.",
      " */",
      ".x-banner {}",
      '[data-size="compact"] {}',
      "#dismiss {}",
      ":host {}",
      ".content {}",
      ".-without-action {}",
    ].join("\n"),
  );

  // Attribute: key is inner content (no brackets), matching the AST convention.
  const attr = entry.modifiers.find((m) => m.name === 'data-size="compact"')!;

  expect(attr).toBeDefined();
  expect(attr.description).toBe("Compressed layout.");

  // ID: name strips #.
  const id = entry.modifiers.find((m) => m.name === "dismiss")!;

  expect(id.description).toBe("Dismiss-button active state.");

  // :host: name is "host".
  const host = entry.modifiers.find((m) => m.name === "host")!;

  expect(host.description).toBe("Host-level modifier.");

  // Class: name strips dot; no selector stored.
  const cls = entry.modifiers.find((m) => m.name === "content")!;

  expect(cls.description).toBe("A class modifier.");
  expect(cls.selector).toBeUndefined();

  // Bare name: unchanged, no selector stored.
  const bare = entry.modifiers.find((m) => m.name === "-without-action")!;

  expect(bare.description).toBe("Flag: no action slot.");
  expect(bare.selector).toBeUndefined();
});

test("@modifier with alias stores alias as key and original selector on the modifier", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component x-banner",
      ' * @modifier [data-size="compact"] {@as compact} — Alias for the attribute modifier.',
      " */",
      '[data-size="compact"] {}',
    ].join("\n"),
  );
  const mod = entry.modifiers.find((m) => m.name === "compact")!;

  expect(mod).toBeDefined();
  expect(mod.description).toBe("Alias for the attribute modifier.");
  expect(mod.selector).toBe('[data-size="compact"]');
});

test("@wrapper with non-class selector matches @structure node by derived name", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component x-banner",
      " * @wrapper #dismiss — The dismiss button wrapper.",
      " * @structure",
      " * :host {}",
      " * #dismiss:optional {}",
      " */",
      ":host {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const dismissNode = entry.structure?.find((n) => n.selector === "#dismiss");

  expect(dismissNode?.description).toBe("The dismiss button wrapper.");
});

test("@wrapper with alias matches @structure node via wrapperSelectors", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component x-banner",
      " * @wrapper #dismiss {@as close-area} — Aliased dismiss wrapper.",
      " * @structure",
      " * :host {}",
      " * #dismiss:optional {}",
      " */",
      ":host {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const dismissNode = entry.structure?.find((n) => n.selector === "#dismiss");

  expect(dismissNode?.description).toBe("Aliased dismiss wrapper.");
});

test("@structure parses @scope at-rules as scope-boundary StructureNodes", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component menu - A menu.",
      " * @structure",
      " * @scope (.menu) {",
      " *   :scope > .item {}",
      " * }",
      " */",
      ".menu {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );

  expect(entry.structure).toHaveLength(1);

  const scopeNode = entry.structure![0];

  expect(scopeNode.scope).toBe("(.menu)");
  expect(scopeNode.selector).toBe("");
  expect(scopeNode.children).toHaveLength(1);
  expect(scopeNode.children[0].selector).toBe(":scope > .item");
});

test("@structure @variant blocks split into structureVariants, with structure holding the first for back-compat", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component progress - An upload progress control.",
      " * @structure",
      " * @variant wrapped {",
      " *   label {",
      " *     progress {}",
      " *   }",
      " * }",
      " * @variant labelled {",
      " *   label {}",
      " *   progress {}",
      " * }",
      " */",
      ".progress {}",
    ].join("\n"),
  );

  expect(entry.structureVariants).toHaveLength(2);
  expect(entry.structureVariants![0].name).toBe("wrapped");
  expect(entry.structureVariants![0].nodes[0].selector).toBe("label");
  expect(entry.structureVariants![0].nodes[0].children[0].selector).toBe("progress");
  expect(entry.structureVariants![1].name).toBe("labelled");
  expect(entry.structureVariants![1].nodes).toHaveLength(2);

  // Back-compat: `structure` is the first variant's nodes only.
  expect(entry.structure).toBe(entry.structureVariants![0].nodes);
});

test("@structure without @variant leaves structureVariants undefined", () => {
  const [entry] = parseCssDocs(
    ["/**", " * @component tabs - Tabs.", " * @structure", " * .tabs {}", " */", ".tabs {}"].join(
      "\n",
    ),
  );

  expect(entry.structureVariants).toBeUndefined();
  expect(entry.structure).toHaveLength(1);
});

test("@structure @variant: an unlabeled @variant block is a variant with no name", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component progress - An upload progress control.",
      " * @structure",
      " * @variant {",
      " *   .modern {}",
      " * }",
      " * @variant labelled {",
      " *   .legacy {}",
      " * }",
      " */",
      ".progress {}",
    ].join("\n"),
  );

  expect(entry.structureVariants).toHaveLength(2);
  expect(entry.structureVariants![0].name).toBeUndefined();
  expect(entry.structureVariants![0].nodes[0].selector).toBe(".modern");
  expect(entry.structureVariants![1].name).toBe("labelled");
});

test("toMermaidVariants renders each variant as a labelled subgraph, falling back to positional names", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component progress - An upload progress control.",
      " * @structure",
      " * @variant {",
      " *   .modern {}",
      " * }",
      " * @variant labelled {",
      " *   .legacy {}",
      " * }",
      " */",
      ".progress {}",
    ].join("\n"),
  );

  const mermaid = toMermaidVariants(entry.structureVariants!);

  expect(mermaid.startsWith("flowchart TD")).toBe(true);
  expect(mermaid).toContain(`subgraph sg0 ["Variant 1"]`);
  expect(mermaid).toContain(`"labelled"]`);
  expect(mermaid).toContain(`".modern"]:::cssdoc-root`);
  expect(mermaid).toContain(`".legacy"]:::cssdoc-root`);
});

test("@example preserves escaped backticks in authored CSS", () => {
  const src = [
    "/**",
    " * @component alert - An alert.",
    " * @example -",
    " * Prose before.",
    " * \\`\\`\\`html",
    ' * <div class="alert"></div>',
    " * \\`\\`\\`",
    " */",
    ".alert {}",
  ].join("\n");
  const [alert] = parseCssDocs(src, { modifierConvention: "rscss" });

  expect(alert.examples[0].text).toContain("\\`\\`\\`html");
  expect(alert.examples[0].text).toContain("\\`");
  expect(alert.examples[0].text.startsWith("Prose before.")).toBe(true);
});

test("native pseudo-elements derive from selectors (allow-list), @pseudo adds prose, ::part stays a shadow part", () => {
  const [alert] = parseCssDocs(
    [
      "/**",
      " * @component alert - An alert.",
      " * @pseudo ::before — The status bar.",
      " */",
      ".alert {}",
      ".alert::before {}",
      ".alert::after {}",
      ".alert::-webkit-scrollbar {}", // vendor: not in the allow-list → ignored
      ".alert::part(thumb) {}", // a shadow part, not a native pseudo-element
    ].join("\n"),
    { modifierConvention: "rscss" },
  );

  expect(alert.pseudoElements.map((p) => p.name)).toEqual(["after", "before"]); // sorted; vendor excluded
  expect(alert.pseudoElements.find((p) => p.name === "before")?.description).toBe(
    "The status bar.",
  );
  expect(alert.shadowParts.map((p) => p.name)).toEqual(["thumb"]); // ::part() is still a shadow part
});

test("@structure optional-ancestor wrapper: root cardinality + @wrapper prose, in the model and mermaid", () => {
  const [badge] = parseCssDocs(
    [
      "/**",
      " * @component badge - A small status dot.",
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
  const [root] = badge.structure!;

  expect(root.selector).toBe(".badge-wrapper");
  expect(root.cardinality).toBe("optional");
  expect(root.description).toBe("Optional; anchors the badge over a target."); // @wrapper prose
  // Mermaid: a root has no incoming edge, so its cardinality rides the label, and the @wrapper prose
  // trails it (matching the text tree).
  expect(toMermaid(badge.structure!, { self: "badge" })).toContain(
    ".badge-wrapper (0..1) — Optional; anchors the badge over a target.",
  );
});

const CONVENTION_FIXTURE = `
/**
 * @component card - A surface.
 */
.card { display: block; }
.card--featured { box-shadow: 0 0 1px; }
.card.is-loading { opacity: 0.5; }
.card.featured { border: 1px solid; }
.card[data-variant="ghost"] { background: none; }
.card[data-loading] { opacity: 0.5; }
@scope (.card) {
  :scope .title { font-weight: 700; }
}
`;

test("the default convention is BEM (suffix --), and parts never overlap modifiers", () => {
  const card = parseCssDocs(CONVENTION_FIXTURE).find((e) => e.name === "card")!;
  const featured = card.modifiers.find((m) => m.name === "card--featured")!;

  expect(featured.prop).toBe("featured");
  expect(featured.value).toBeUndefined();
  // Only the BEM modifier is extracted; the chained/attribute ones are not, under the default.
  expect(card.modifiers.map((m) => m.name)).toEqual(["card--featured"]);
  expect(card.parts.map((p) => p.name)).toEqual(["title"]);
});

test("scoped parts come from classes in the final selector compound, not attribute values", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n` +
      `@scope (.card) {\n` +
      `  :scope .ancestor > [data-label=".not-a-part"].la\\62 el {}\n` +
      `  :scope > .face:not(.excluded) {}\n` +
      `  :scope > .item\\.label {}\n` +
      `}`,
  );

  expect(card.parts.map((part) => part.name).sort()).toEqual(["face", "item.label", "label"]);
  expect(card.parts.find((part) => part.name === "item.label")?.selector).toBe(
    String.raw`.item\.label`,
  );
});

test("escaped scoped modifier classes are not mistaken for parts", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n@scope (.card) { .card\\2d \\2d active {} }`,
  );

  expect(card.parts.map((part) => part.name)).not.toContain("card--active");
  expect(card.modifiers.map((modifier) => modifier.name)).toContain("card--active");
  expect(
    new ModifierMatcher({ structure: "suffix", separator: "--" }).modifiersIn(
      String.raw`.other\2d \2d active`,
      "card",
    ),
  ).toEqual([]);
});

test("bare/OOCSS convention: any chained class is a modifier, distinct from descendant parts", () => {
  const card = parseCssDocs(CONVENTION_FIXTURE, { modifierConvention: "bare" }).find(
    (e) => e.name === "card",
  )!;

  expect(card.modifiers.map((m) => m.name).sort()).toEqual(["featured", "is-loading"]);
  expect(card.parts.map((p) => p.name)).toEqual(["title"]);
});

test("`&` inside @scope is recognized as the base class, purely from the AST (chained)", () => {
  const [card] = parseCssDocs(
    `/**\n * @component card\n */\n.card {}\n@scope (.card) { &.-color-danger {} }`,
    { modifierConvention: "rscss" },
  );

  // No authored @modifier doc backs this — it's recognized from `&.-color-danger` alone, the same way
  // `:scope .-color-danger` already is.
  expect(card.modifiers.map((m) => m.name)).toEqual(["-color-danger"]);
});

test("`&` inside @scope is recognized as the base class for attribute/state selectors too", () => {
  const [card] = parseCssDocs(
    `/**\n * @component card\n */\n.card {}\n` +
      `@scope (.card) { &[data-variant="ghost"] {} &.is-open {} }`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );

  expect(card.modifiers.map((m) => m.name)).toEqual(['data-variant="ghost"']);

  const [withState] = parseCssDocs(
    `/**\n * @component card\n */\n.card {}\n@scope (.card) { &.is-open {} }`,
    { modifierConvention: { structure: "chained", separator: "", statePrefixes: ["is-"] } },
  );

  expect(withState.states.map((s) => s.name)).toContain("is-open");
});

test("nested selector lists and attribute commas keep the scope root for child modifiers", () => {
  const [card] = parseCssDocs(
    `/** @component card - Card. */
.card {}
@scope (.card) {
  &:is(:not(.compact, .large), [data-mode="a,b"]), &.wide {
    &.-size-small {}
  }
}`,
    { modifierConvention: "rscss" },
  );

  expect(card.modifiers.map((modifier) => modifier.name)).toContain("-size-small");
});

test("`&` is NOT recognized for BEM suffix concatenation (`&--mod` isn't valid CSS)", () => {
  // Unlike `.card--mod`, `&--mod` doesn't parse as "the base class with a --mod suffix" — `&` can only
  // be followed by a proper simple selector (class/id/attribute/pseudo), not a bare identifier tail. We
  // deliberately don't try to recognize it: this selector contributes no modifier under BEM.
  const [card] = parseCssDocs(`/**\n * @component card\n */\n.card {}\n&--mod {}`);

  expect(card.modifiers.map((m) => m.name)).not.toContain("card--mod");
});

test("`&` inside a PARENT's @scope is NOT attributed to a child member record", () => {
  // A member record's own file/doc-comment can carry a rule block that reaches UP into a parent's
  // @scope to restyle the member (e.g. `modal.body`'s file styling `.body` from inside
  // `@scope (.pfx-modal)`) — a real-world pattern. `&` there means the PARENT's base
  // (`.pfx-modal`), not this record's own base (`.body`), so it must not be picked up as this record's
  // modifier — even though it's a direct child of @scope, same as the positive case above.
  const [body] = parseCssDocs(
    `/**\n * @component modal.body\n * @memberOf modal\n * @selector .body\n */\n` +
      `@scope (.pfx-modal) {\n  :scope {\n    &.-density-compact > .body {}\n  }\n}`,
    { modifierConvention: "rscss" },
  );

  expect(body.modifiers.map((m) => m.name)).not.toContain("-density-compact");
});

test("`&` stops meaning the scope root once a combinator introduces a new compound (nested part)", () => {
  // Real-world tooltip pattern: `@scope (.pfx-tooltip) { :scope { > .tip { &.-placement-bottom {} } } }`.
  // The outer `@scope` DOES match this record's own base, but `&.-placement-bottom` is nested inside
  // `> .tip` — a combinator that moves `&`'s meaning to the `.tip` part, not the tooltip's own base —
  // so it must not be picked up as a tooltip modifier.
  const [tooltip] = parseCssDocs(
    `/**\n * @component tooltip\n * @selector .pfx-tooltip\n */\n` +
      `@scope (.pfx-tooltip) {\n  :scope {\n    > .tip {\n      &.-placement-bottom {}\n    }\n  }\n}`,
    { modifierConvention: "rscss" },
  );

  expect(tooltip.modifiers.map((m) => m.name)).not.toContain("-placement-bottom");
});

test("`&` stops meaning the scope root inside a bare nested class selector, not just after a combinator", () => {
  // Real-world range-input pattern: `.pfx-range-input-value { & {} &.-size-sm {} }`, nested
  // directly inside `@scope (.pfx-range-input)` — no `&`/`:scope` prefix (and so no combinator either)
  // on the `.pfx-range-input-value` rule itself, just a bare class selector. `&`/`:scope` inside IT
  // mean that nested part, not the outer `range-input` scope root.
  const [rangeInput] = parseCssDocs(
    `/**\n * @component range-input\n * @selector .pfx-range-input\n */\n` +
      `@scope (.pfx-range-input) {\n  & {}\n  .pfx-range-input-value {\n    & {}\n    &.-size-sm {}\n  }\n}`,
    { modifierConvention: "rscss" },
  );

  expect(rangeInput.modifiers.map((m) => m.name)).not.toContain("-size-sm");
});

test("`&` is not attributed when an `@selector` descendant compound truncates to the parent's own base", () => {
  // Real-world `list.item` pattern: `@selector .pfx-list > li` truncates to `.pfx-list` (the
  // `@selector` grammar only captures the leading token) — identical to the PARENT `list` record's own
  // base. Without tracking this, `&.-size-sm > li` (list's own modifier, reaching into its `.item`
  // member) would look exactly like `list.item`'s own base matching its own `@scope`.
  const [listItem] = parseCssDocs(
    `/**\n * @component list.item\n * @memberOf list\n * @selector .pfx-list > li\n */\n` +
      `@scope (.pfx-list) {\n  :scope {\n    > li {}\n    &.-size-sm > li {}\n  }\n}`,
    { modifierConvention: "rscss" },
  );

  expect(listItem.className).toBe(".pfx-list");
  expect(listItem.modifiers.map((m) => m.name)).not.toContain("-size-sm");
});

test("`&` still resolves at scope depth when the base is an authored compound built on the prelude", () => {
  // Real-world `transition` utility pattern: its `@selector` is the compound
  // `.pfx-transition.-transition-fade-entering`, built ON TOP of the `@scope`'s own `.pfx-transition`
  // prelude — a prefix match, not exact equality — so `&`-based modifiers there still resolve.
  const [transition] = parseCssDocs(
    `/**\n * @utility transition\n * @selector .pfx-transition.-transition-fade-entering\n */\n` +
      `@scope (.pfx-transition) {\n  & {}\n  &.-transition-fade-exiting {}\n}`,
    { modifierConvention: "rscss" },
  );

  expect(transition.modifiers.map((m) => m.name)).toContain("-transition-fade-exiting");
});

test("attribute (CUBE) convention: data attributes map to prop/value; parts unaffected", () => {
  const card = parseCssDocs(CONVENTION_FIXTURE, {
    modifierConvention: { structure: "attribute", separator: "data-" },
  }).find((e) => e.name === "card")!;
  const variant = card.modifiers.find((m) => m.name === 'data-variant="ghost"')!;

  expect(variant.prop).toBe("variant");
  expect(variant.value).toBe("ghost");

  const loading = card.modifiers.find((m) => m.name === "data-loading")!;

  expect(loading.prop).toBe("loading");
  expect(loading.value).toBeUndefined();
  expect(card.parts.map((p) => p.name)).toEqual(["title"]);
});

test.each([".card", ":scope", "&"])(
  "attribute modifiers are extracted from chained selectors on %s",
  (base) => {
    const matcher = new ModifierMatcher({ structure: "attribute", separator: "data-" });
    const hits = matcher.modifiersIn(
      `${base}[data-variant='ghost'][data-loading][role=button]`,
      "card",
    );

    expect(hits.map((hit) => hit.name)).toEqual(['data-variant="ghost"', "data-loading"]);
  },
);

test("attribute modifiers retain brackets inside quoted values", () => {
  const matcher = new ModifierMatcher({ structure: "attribute", separator: "data-" });

  expect(
    matcher
      .modifiersIn('.card[data-variant="[ghost]"][data-loading]', "card")
      .map((hit) => hit.name),
  ).toEqual(['data-variant="[ghost]"', "data-loading"]);
});

test("a separator array matches several chained prefixes (is-/has-)", () => {
  const css =
    `/**\n * @component card\n */\n.card {}\n` +
    `.card.is-open {}\n.card.has-icon {}\n.card.featured {}`;
  const [card] = parseCssDocs(css, {
    modifierConvention: { structure: "chained", separator: ["is-", "has-"] },
  });

  // Only the is-/has- prefixed classes are modifiers; `.featured` is neither.
  expect(card.modifiers.map((m) => m.name).sort()).toEqual(["has-icon", "is-open"]);
  expect(card.modifiers.find((m) => m.name === "is-open")?.prop).toBe("open");
});

test("chained modifiers are extracted from each base while state classes are excluded", () => {
  const matcher = new ModifierMatcher({
    structure: "chained",
    separator: "",
    statePrefixes: ["is-"],
  });
  const hits = matcher.modifiersIn(
    ".card.primary.is-open.small, :scope.secondary, &.tertiary",
    "card",
  );

  expect(hits.map((hit) => hit.name)).toEqual(["primary", "small", "secondary", "tertiary"]);
});

test("state classes are deduplicated across chained selectors", () => {
  const matcher = new ModifierMatcher({
    structure: "chained",
    separator: "",
    statePrefixes: ["is-", "has-"],
  });

  expect(matcher.statesIn(".card.is-open.primary, :scope.has-icon, &.is-open.is-", "card")).toEqual(
    [{ name: "is-open" }, { name: "has-icon" }],
  );
});

test("pseudo states ignore pseudo-elements and deduplicate matches", () => {
  const matcher = new ModifierMatcher({
    structure: "chained",
    separator: "",
    statePseudoClasses: ["disabled", "before"],
  });

  expect(matcher.pseudoStatesIn(".card:disabled::before:disabled")).toEqual([{ name: "disabled" }]);
});

test("modifier matching treats regex metacharacters in separators and families literally", () => {
  const matcher = new ModifierMatcher({ structure: "suffix", separator: "." });

  expect(matcher.modifiersIn(".card.primary", "card").map((hit) => hit.name)).toEqual([
    "card.primary",
  ]);
  expect(matcher.modifiersIn(".cardXprimary", "card")).toEqual([]);
  expect(matcher.matchesModifier("icon.*", "icon.home")).toBe(true);
  expect(matcher.matchesModifier("icon.*", "icon.")).toBe(true);
  expect(matcher.matchesModifier("icon.*", "iconXhome")).toBe(false);
  expect(matcher.matchesModifier("icon.*", "icon.é")).toBe(false);
});

test("attribute modifier values strip only matching quote pairs", () => {
  const matcher = new ModifierMatcher({ structure: "attribute", separator: "data-" });

  expect(matcher.analyze("data-size='wide'")).toEqual({ prop: "size", value: "wide" });
  expect(matcher.analyze('data-size="wide"')).toEqual({ prop: "size", value: "wide" });
  expect(matcher.analyze("data-size='wide\"")).toEqual({ prop: "size", value: "'wide\"" });
});

test("attribute usage ignores a trailing comparison operator when checking the name", () => {
  const matcher = new ModifierMatcher({ structure: "attribute", separator: "" });
  for (const operator of ["~", "|", "^", "$", "*"]) {
    expect(matcher.looksLikeUsage(`${operator}=value`)).toBe(false);
    expect(matcher.looksLikeUsage(`data-size${operator}=value`)).toBe(true);
  }

  expect(matcher.looksLikeUsage("=value")).toBe(false);
  expect(matcher.looksLikeUsage("data-size=value")).toBe(true);
});

test("member normalization removes each outer bracket independently and only one leading dot", () => {
  const attributes = new ModifierMatcher({ structure: "attribute", separator: "data-" });

  expect(attributes.normalizeMember("[data-size=wide")).toBe('data-size="wide"');
  expect(attributes.normalizeMember("data-size=wide]")).toBe('data-size="wide"');

  const classes = new ModifierMatcher({ structure: "chained", separator: "" });

  expect(classes.normalizeMember("..active")).toBe(".active");
});

test("a custom is- convention picks up state classes", () => {
  const card = parseCssDocs(CONVENTION_FIXTURE, {
    modifierConvention: { structure: "chained", separator: "is-" },
  }).find((e) => e.name === "card")!;

  expect(card.modifiers.map((m) => m.name)).toEqual(["is-loading"]);
  expect(card.modifiers[0].prop).toBe("loading");
});

test("BEM elements (.block__element) are recorded as parts, distinct from modifiers", () => {
  const [tabs] = parseCssDocs(
    `/**\n * @component tabs\n */\n` +
      `.tabs {}\n.tabs__list {}\n.tabs__tab {}\n.tabs--vertical {}`,
  );

  expect(tabs.modifiers.map((m) => m.name)).toEqual(["tabs--vertical"]);
  expect(tabs.parts.map((p) => p.name).sort()).toEqual(["tabs__list", "tabs__tab"]);
});

test("BEM elements come from class nodes, including escaped names, not attribute values", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n` +
      `.card[data-label=".card__fake"] {}\n` +
      `.card\\5f \\5f title {}\n.card\\5f \\5f title--active {}\n` +
      `.card__title--active:hover {}\n.card__long\\.title {}`,
  );

  expect(card.parts.map((part) => part.name)).toEqual(["card__long.title", "card__title"]);
  expect(
    card.parts.find((part) => part.name === "card__title")?.modifiers?.map((m) => m.name),
  ).toEqual(["card__title--active"]);
  expect(card.parts.find((part) => part.name === "card__long.title")?.selector).toBe(
    String.raw`.card__long\.title`,
  );
});

test("a class attribute selector on the base derives a `*` family modifier (rscss)", () => {
  const [alert] = parseCssDocs(
    `/**\n * @component alert\n */\n.alert {}\n.alert[class*="-icon-"] { background: var(--g); }`,
    { modifierConvention: "rscss" },
  );
  const icon = alert.modifiers.find((m) => m.name === "-icon-*")!;

  expect(icon).toMatchObject({ name: "-icon-*", prop: "icon", pattern: true });
});

test("an authored @modifier merges with the AST-derived family (one entry, with prose)", () => {
  const [alert] = parseCssDocs(
    `/**\n * @component alert\n * @modifier -icon-* — Swap the glyph.\n */\n` +
      `.alert {}\n.alert[class*="-icon-"] {}`,
    { modifierConvention: "rscss" },
  );
  const families = alert.modifiers.filter((m) => m.name === "-icon-*");

  expect(families).toHaveLength(1);
  expect(families[0]).toMatchObject({ pattern: true, description: "Swap the glyph." });
});

test("attribute-family derivation respects the operator and ignores non-modifier values", () => {
  const fam = (rule: string) =>
    parseCssDocs(`/**\n * @component c\n */\n.c {}\n${rule}`, {
      modifierConvention: "rscss",
    })[0].modifiers.map((m) => m.name);

  expect(fam('.c[class$="-icon"] {}')).toEqual(["*-icon"]); // ends-with → suffix family
  expect(fam('.c[class~="-icon-x"] {}')).toEqual(["-icon-x"]); // exact word → concrete
  expect(fam('.c[class^="-icon-"] {}')).toEqual([]); // ^= anchors to the base class → not a modifier
  expect(fam('.c[class*="grid"] {}')).toEqual([]); // value isn't a chained modifier (no `-` prefix)
  expect(fam('.c[class*="-"] {}')).toEqual([]); // no literal core beyond the separator
});

test("a BEM element's own modifier (.block__element--mod) nests on the part", () => {
  const [tabs] = parseCssDocs(
    `/**\n * @component tabs\n */\n.tabs {}\n.tabs__tab {}\n.tabs__tab--active { font-weight: 700; }`,
  );
  const tab = tabs.parts.find((p) => p.name === "tabs__tab")!;

  expect(tab.modifiers?.map((m) => ({ name: m.name, prop: m.prop }))).toEqual([
    { name: "tabs__tab--active", prop: "active" },
  ]);
  // The element name is not polluted by the modifier tail.
  expect(tabs.parts.map((p) => p.name)).not.toContain("tabs__tab--active");
});

test("statePrefixes route chained classes to states, excluding them from modifiers", () => {
  const card = parseCssDocs(CONVENTION_FIXTURE, {
    modifierConvention: { structure: "chained", separator: "", statePrefixes: ["is-"] },
  }).find((e) => e.name === "card")!;

  expect(card.states.map((s) => s.name)).toContain("is-loading");
  expect(card.modifiers.map((m) => m.name)).not.toContain("is-loading");
  // A non-state chained class is still a modifier.
  expect(card.modifiers.map((m) => m.name)).toContain("featured");
});

test("BEM: authored @modifier merges, and replacement metadata needs no dash", () => {
  const [card] = parseCssDocs(
    `/**\n * @component card\n * @modifier card--featured — A promoted card.\n` +
      ` * @modifier card--old {@deprecated} {@replacement card--featured}\n */\n` +
      `.card { color: red; }\n.card--featured { color: blue; }\n.card--old { color: green; }`,
  );
  const featured = card.modifiers.find((m) => m.name === "card--featured")!;

  expect(featured.description).toBe("A promoted card.");

  const old = card.modifiers.find((m) => m.name === "card--old")!;

  expect(old.deprecated?.canonical).toBe("card--featured");
});

test("parts come from scoped child selectors; consumed + declared custom properties are captured", () => {
  const model = parseCssDocs(FIXTURE);
  const menu = model.find((e) => e.name === "menu")!;

  expect(menu.parts.map((p) => p.name)).toEqual(["item", "separator"]);

  const button = model.find((e) => e.name === "button")!;

  expect(button.cssPropertiesConsumed.map((t) => t.name)).toContain(
    "--color-background-interactive-action-secondary-base",
  );

  const circle = model.find((e) => e.name === "progress-circle")!;

  // Declared custom properties now carry the full @property registration (syntax, inherits, default).
  expect(circle.cssPropertiesDeclared).toEqual([
    {
      name: "--value",
      syntax: "<number>",
      syntaxSource: "css",
      inherits: true,
      inheritsSource: "css",
      initialValue: "0",
      initialValueSource: "css",
    },
  ]);
});

test("parseDocComment reads the grammar, ignoring unknown tags and comment framing", () => {
  const doc = parseDocComment(`/**
 * @component alert - An inline message.
 * @modifier -color-info — Informational.
 * @modifier -render-icon {@deprecated} — Use the \`-icon-<name>\` glyph form.
 * @modifier -size-small {@alias -size-sm}
 * @property --alert-icon-bg {@syntax "<color>"} — The glyph fill.
 * @bogus this tag is ignored
 */`);

  expect(doc.component).toBe("alert");
  expect(doc.summary).toBe("An inline message.");
  expect(doc.modifiers.get("-color-info")).toEqual({ description: "Informational." });
  expect(doc.modifiers.get("-render-icon")).toMatchObject({
    deprecatedFlag: true,
    description: "Use the `-icon-<name>` glyph form.",
  });
  expect(doc.modifiers.get("-size-small")).toMatchObject({
    aliasCanonical: "-size-sm",
  });
  expect(doc.cssProperties[0]).toEqual({
    name: "--alert-icon-bg",
    syntax: "<color>",
    description: "The glyph fill.",
  });
});

test("parseDocComment parses numeric annotations, refs, and record decorators", () => {
  const doc = parseDocComment(`/**
 * @component card
 * @annotation 1 - Prevent shrinking
 * Continuation line.
 * @annotation 2 - Full bleed artwork
 * @ref 1.
 * @ref 2
 * @readonly
 * @preventExtensions
 * @sealed
 * @frozen
 */`);

  expect([...doc.annotations]).toEqual([
    [1, "Prevent shrinking\nContinuation line."],
    [2, "Full bleed artwork"],
  ]);
  expect(doc.refs).toEqual([1, 2]);
  expect(doc.decorators).toEqual({
    isReadonly: true,
    preventExtensions: true,
    sealed: true,
    frozen: true,
  });
});

test("parseCssDocs surfaces annotations, refs, and decorators on entries", () => {
  const [entry] = parseCssDocs(`/**
 * @component card
 * @annotation 1 - Prevent shrinking
 * @ref 1
 * @readonly
 * @preventExtensions
 * @sealed
 * @frozen
 */
.card {}`);

  expect(entry.annotations).toEqual([{ ref: 1, text: "Prevent shrinking" }]);
  expect(entry.refs).toEqual([1]);
  expect(entry.decorators).toEqual(["readonly", "preventExtensions", "sealed", "frozen"]);
});

test("@ref with inline prose stores the annotation without an annotation block", () => {
  const [entry] = parseCssDocs(`/**
 * @component card
 * @ref 1. Prevent shrinking when used in a flex row.
 * @ref 2. Focus ring must remain visible.
 */
.card {}`);

  expect(entry.refs).toEqual([1, 2]);
  expect(entry.annotations).toEqual([
    { ref: 1, text: "Prevent shrinking when used in a flex row." },
    { ref: 2, text: "Focus ring must remain visible." },
  ]);
});

test("annotation and ref parsing preserves punctuation and Unicode prose", () => {
  const doc = parseDocComment(`/**
 * @annotation badge.icon-1 - Accent 🎨
 * @ref 3. — Focus 🧭
 * @ref badge.icon-1 - Details 🎨
 */`);

  expect(doc.namedAnnotations.get("badge.icon-1")).toEqual({ text: "Details 🎨" });
  expect(doc.annotations.get(3)).toBe("Focus 🧭");
  expect(doc.namedRefs).toEqual([
    { ref: "badge.icon-1", text: "Details 🎨", attachment: "record" },
  ]);
});

test("private annotation definitions retain their prose and metadata", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @annotation badge.secret {@private} - Internal detail.
 * @ref badge.secret - Public reference.
 */
.card {}`);

  expect(entry.annotations).toContainEqual({
    ref: "badge.secret",
    text: "Public reference.",
    private: true,
  });
  expect(entry.refs).toContainEqual({
    ref: "badge.secret",
    text: "Public reference.",
    attachment: "record",
  });
});

test("numeric annotation definitions match numeric refs and retain privacy", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @annotation 1 - Public detail.
 * @annotation 2 {@private} - Private detail.
 * @annotation 3 - Reference target.
 * @ref 1
 * @ref 2
 * @ref 3 {@private} - Private reference.
 */
.card {}`);

  expect(entry.annotations).toEqual([
    { ref: 1, text: "Public detail." },
    { ref: 2, text: "Private detail.", private: true },
    { ref: 3, text: "Reference target.", private: true },
  ]);
  expect(entry.refs).toEqual([
    1,
    2,
    { ref: 3, text: "Private reference.", private: true, attachment: "record" },
  ]);
  expect(toJson([entry])).not.toContain("Private detail.");
  expect(toJson([entry])).not.toContain("Private reference.");
});

test("lite JSON only publishes resolved membership to a uniquely visible local parent", () => {
  const [parent, child] = parseCssDocs(`/** @component parent */ .parent {}
/** @component child */ .child {}`);
  child.membership = {
    status: "resolved",
    parent: { name: "parent", kind: "component", sourceKey: "parent.css" },
    restricted: false,
    implied: false,
    reciprocal: false,
    missingReciprocity: false,
    conflict: false,
    restrictionMismatch: false,
  };
  parent.source = { file: "parent.css" };

  expect(toJson([parent, child])).toContain('"membership"');
  expect(toJson([child])).not.toContain('"membership"');
  expect(toJson([{ ...parent, visibility: "internal" }, child])).not.toContain('"membership"');
  expect(toJson([parent, { ...parent }, child])).not.toContain('"membership"');

  child.membership.parent.providerId = "provider";

  expect(toJson([parent, child])).not.toContain('"membership"');
  expect(toJson([child], { includePrivate: true })).toContain('"membership"');
});

test("@ref inline prose and annotation definitions merge; definition wins on collision", () => {
  const [entry] = parseCssDocs(`/**
 * @component card
 * @annotation 1 - Block prose wins.
 * @ref 1. Inline prose ignored for ref 1.
 * @ref 2. Inline prose kept for ref 2.
 */
.card {}`);

  expect(entry.annotations).toEqual([
    { ref: 1, text: "Block prose wins." },
    { ref: 2, text: "Inline prose kept for ref 2." },
  ]);
});

test("record-opening tags set the kind; @name remains a component alias", () => {
  const [comp] = parseCssDocs(`/**\n * @component button\n */\n.button { color: red; }`);

  expect(comp.kind).toBe("component");

  const [named] = parseCssDocs(`/**\n * @name button\n */\n.button { color: red; }`);

  expect(named.kind).toBe("component");

  const [util] = parseCssDocs(`/**\n * @utility spacing\n */\n.m-sm { margin: 0.5rem; }`);

  expect(util.kind).toBe("utility");
  expect(parseCssDocs(`/**\n * @rule base\n */\nbody { margin: 0; }`)).toEqual([]);

  const [decl] = parseCssDocs(`/**\n * @declaration tokens\n */\n:root { --x: 1; }`);

  expect(decl.kind).toBe("declaration");
  expect(parseCssDocs(`/**\n * @layout template\n */\n.wrapper {}`)).toEqual([]);
});

test("an unknown record tag does not split a documented record", () => {
  const entries = parseCssDocs(
    "/** @component shell */\n.shell {}\n/** @layout ignored */\n.child {}\n/** @component next */\n.next {}",
  );

  expect(entries.map((entry) => entry.name)).toEqual(["shell", "next"]);
});

test("@structure keeps record references authored as CSS at-rules", () => {
  const tree = parseStructure(
    ".wrapper {\n  @nav:primary {}\n  @nav (--nav) {}\n  @component top-navigation:primary {}\n  @component top-navigation (--top-nav) {}\n}",
    parsePostcss,
  );

  expect(tree).toEqual([
    {
      selector: ".wrapper",
      children: [
        { selector: "@nav:primary", children: [] },
        { selector: "@nav (--nav)", children: [] },
        { selector: "@component top-navigation:primary", children: [] },
        { selector: "@component top-navigation (--top-nav)", children: [] },
      ],
    },
  ]);
});

test("@structure record refs do not redefine the record", () => {
  const [layout] = parseCssDocs(
    [
      "/**",
      " * @component app-shell - App shell layout.",
      " * @structure",
      " * .app-shell {",
      " *   @component top-nav {}",
      " *   @component filter-chip {}",
      " * }",
      " */",
      ".app-shell {}",
    ].join("\n"),
  );

  expect(layout.name).toBe("app-shell");
  expect(layout.kind).toBe("component");
  expect(layout.summary).toBe("App shell layout.");
  expect(layout.structure).toEqual([
    {
      selector: ".app-shell",
      children: [
        { selector: "@component top-nav", children: [] },
        { selector: "@component filter-chip", children: [] },
      ],
    },
  ]);
});

test("@structure resolves @member against the immediate parent scope", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component foo",
      " * @structure",
      " * .foo {",
      " *   @member bar:optional {}",
      " * }",
      " */",
      ".foo {}",
    ].join("\n"),
  );

  expect(entry.structure).toEqual([
    {
      selector: ".foo",
      children: [{ selector: "@component foo.bar", cardinality: "optional", children: [] }],
    },
  ]);
});

test("@structure parses cardinality pseudos on @component refs", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component tray",
      " * @structure",
      " * .tray {",
      " *   @component close-button:optional {}",
      " * }",
      " */",
      ".tray {}",
    ].join("\n"),
  );

  expect(entry.structure).toEqual([
    {
      selector: ".tray",
      children: [{ selector: "@component close-button", cardinality: "optional", children: [] }],
    },
  ]);
});

test("@structure @member uses the closest parent record ref when nested", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component app-shell",
      " * @structure",
      " * .app-shell {",
      " *   @component nav.menu {",
      " *     @member item {}",
      " *   }",
      " * }",
      " */",
      ".app-shell {}",
    ].join("\n"),
  );

  expect(entry.structure).toEqual([
    {
      selector: ".app-shell",
      children: [
        {
          selector: "@component nav.menu",
          children: [{ selector: "@component nav.menu.item", children: [] }],
        },
      ],
    },
  ]);
});

test("@element resolves implicit any, explicit any, and negation", () => {
  const [implicit] = parseCssDocs(`/**\n * @component top-navigation\n */\n.topNav {}`);

  expect(implicit.elements?.default.any).toBe(true);
  expect(implicit.elements?.default.allowed).toEqual([]);

  const [explicitAny] = parseCssDocs(
    `/**\n * @component top-navigation\n * @element any\n */\n.topNav {}`,
  );

  expect(explicitAny.elements?.default.any).toBe(true);

  const [explicitStar] = parseCssDocs(
    `/**\n * @component top-navigation\n * @element *\n */\n.topNav {}`,
  );

  expect(explicitStar.elements?.default.any).toBe(true);

  const [constrained] = parseCssDocs(
    `/**\n * @component top-navigation\n * @element <nav>, <div>, !<div>\n */\n.topNav {}`,
  );

  expect(constrained.elements?.default.any).toBe(false);
  expect(constrained.elements?.default.include).toEqual(["div", "nav"]);
  expect(constrained.elements?.default.exclude).toEqual(["div"]);
  expect(constrained.elements?.default.allowed).toEqual(["nav"]);
});

test("@element supports named profiles and MDN-style groups", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component top-navigation",
      " * @element forms, !<input>",
      " * @element any, !sectioning-root, !<form> {@profile nav}",
      " */",
      ".topNav {}",
    ].join("\n"),
  );

  expect(entry.elements?.default.groups).toEqual(["forms"]);
  expect(entry.elements?.default.allowed).toContain("button");
  expect(entry.elements?.default.allowed).not.toContain("input");
  expect(entry.elements?.profiles.nav.any).toBe(true);
  expect(entry.elements?.profiles.nav.excludedGroups).toEqual(["sectioning-root"]);
  expect(entry.elements?.profiles.nav.allowed).toContain("html");
  expect(entry.elements?.profiles.nav.allowed).not.toContain("body");
  expect(entry.elements?.profiles.nav.allowed).not.toContain("form");
});

test("structureCustomMediaRefs: collects custom-media profile references", () => {
  const entries = parseCssDocs(
    [
      "/**",
      " * @component app-shell",
      " * @structure",
      " * .app-shell {",
      " *   @nav (--nav) {}",
      " *   @component nav (--top-nav) {}",
      " * }",
      " */",
      ".app-shell {}",
      "",
      "/**",
      " * @component nav",
      " */",
      ".nav {}",
    ].join("\n"),
  );

  expect(structureCustomMediaRefs(entries)).toEqual([
    {
      sourceRecord: "app-shell",
      sourceKind: "component",
      selector: "@nav (--nav)",
      record: "nav",
      recordKind: undefined,
      profile: "--nav",
    },
    {
      sourceRecord: "app-shell",
      sourceKind: "component",
      selector: "@component nav (--top-nav)",
      record: "nav",
      recordKind: "component",
      profile: "--top-nav",
    },
  ]);
});
