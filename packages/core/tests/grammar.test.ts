import { expect, test } from "vite-plus/test";

import { CssDocConfiguration } from "../src/configuration.ts";
import { parsePlainDocComment, recordNameOf, stripCommentFraming } from "../src/grammar.ts";
import { requiredCapture } from "../src/grammar/captures.ts";
import { supportedBlockTag } from "../src/grammar/record.ts";
import { parseAffectsHeader } from "../src/reference.ts";

test("required grammar captures reject missing groups but accept empty captures", () => {
  expect(requiredCapture("")).toBe("");
  expect(() => requiredCapture(undefined)).toThrow(
    "Required doc-grammar capture did not participate",
  );
});

test("preserves Markdown list markers in unframed text", () => {
  expect(stripCommentFraming("@remarks - Details\n* item\n* other")).toBe(
    "@remarks - Details\n* item\n* other",
  );

  const doc = parsePlainDocComment("/**\n@component card\n@remarks - Details\n* item\n* other\n*/");

  expect(doc.remarks).toBe("Details\n* item\n* other");
  expect(stripCommentFraming("/**\n@remarks - Details\n* item\n*/")).toBe(
    "@remarks - Details\n* item",
  );
});

test("does not include extra closing asterisks in comment prose", () => {
  const doc = parsePlainDocComment("/** @component card - Card. **/");

  expect(doc.summary).toBe("Card. ");
  expect(stripCommentFraming("/** @remarks - Details **/")).toBe("@remarks - Details");
});

test("parses slot and deprecation dividers without retaining them in the model", () => {
  const doc = parsePlainDocComment(`/** @component card
 * @slot default -
 * @slot - Unnamed slot.
 * @deprecated - Use the new card.
 */`);

  expect(doc.slots.get("default")).toBe("");
  expect(doc.slots.get("")).toBe("Unnamed slot.");
  expect(doc.slots.has("default -")).toBe(false);
  expect(doc.deprecated).toBe("Use the new card.");
  expect(doc.prose.find(({ tag }) => tag === "deprecated")?.text).toBe("Use the new card.");
});

test("preserves qualified pseudo-element subjects, aliases, and repeated owners", () => {
  const doc = parsePlainDocComment(`/** @component card
 * @pseudo ::before - Root.
 * @pseudo body::before {@as swatch} - Banner.
 * @pseudo .card__body::before - Body.
 * @pseudo [data-slot="body::before"]::after - Label.
 * @pseudo .card__body::before - Second description.
 */`);

  expect(doc.pseudoElements.get("before")).toBe("Root.");
  expect(doc.partPseudoElements).toEqual([
    {
      owner: "body",
      pseudo: "before",
      selector: "body::before",
      name: "swatch",
      description: "Banner.",
    },
    {
      owner: ".card__body",
      pseudo: "before",
      selector: ".card__body::before",
      description: "Body.",
    },
    {
      owner: '[data-slot="body::before"]',
      pseudo: "after",
      selector: '[data-slot="body::before"]::after',
      description: "Label.",
    },
    {
      owner: ".card__body",
      pseudo: "before",
      selector: ".card__body::before",
      description: "Second description.",
    },
  ]);
});

test("keeps root pseudo annotations separate from functional and nested selectors", () => {
  const doc = parsePlainDocComment(String.raw`/** @component card
 * @pseudo before - Root.
 * @pseudo .card__body::\62 efore - Escaped.
 * @pseudo .card__body::part(label) - Shadow.
 * @pseudo .card__body:has(.child::after) - Relational.
 */`);

  expect(doc.pseudoElements.get("before")).toBe("Root.");
  expect(doc.partPseudoElements).toEqual([
    {
      owner: ".card__body",
      pseudo: "before",
      selector: String.raw`.card__body::\62 efore`,
      description: "Escaped.",
    },
  ]);
});

test("record metadata does not become the record name", () => {
  const raw = `/** @component {@private} button - Internal. */`;
  const doc = parsePlainDocComment(raw);

  expect(doc.component).toBe("button");
  expect(doc.visibility).toBe("internal");
  expect(recordNameOf(raw)).toBe("button");
});

test("skips a nameless record header when finding the first record name", () => {
  expect(recordNameOf("/**\n * @component\n * @component card\n */")).toBe("card");
});

test("ignores malformed and unsupported block headers", () => {
  const configuration = new CssDocConfiguration();
  for (const text of ["prose", "@not-a-cssdoc-tag value"]) {
    expect(
      supportedBlockTag({ text, start: 0, end: text.length, segments: [] }, configuration),
    ).toBeUndefined();
  }
});

test("shares one parsed description across a comma-separated layer list", () => {
  const doc = parsePlainDocComment(`/** @component card
 * @layer theme.dark, theme.light - Layers.
 */`);

  expect([...doc.layers]).toEqual([
    ["theme.dark", "Layers."],
    ["theme.light", "Layers."],
  ]);
});

test("preserves Markdown indentation and line breaks in surface descriptions", () => {
  const raw = `/** @component card
 * @part .icon - Intro:
 *   - item
 *     - nested
 *
 *     code line
 */`;
  const doc = parsePlainDocComment(raw);

  expect(doc.parts.get("icon")).toBe("Intro:\n  - item\n    - nested\n\n    code line");
  expect(doc.parts.get("icon")).toBe(doc.prose.find(({ tag }) => tag === "part")?.text);
});

test("parses effect sources and top-level reference lists without splitting CSS or source keys", () => {
  expect(
    parseAffectsHeader(
      'modifier([data-mode="a,b"]) -> provider(ui, "src/a,b.css")::component:table#part(:is(.a, .b)), component:table.cell#pseudo-element(::before)',
    ),
  ).toEqual({
    source: '[data-mode="a,b"]',
    targets: [
      'provider(ui, "src/a,b.css")::component:table#part(:is(.a, .b))',
      "component:table.cell#pseudo-element(::before)",
    ],
  });

  for (const header of [
    "modifier(.x) component:card",
    "modifier() -> card",
    "modifier(.x) -> card,",
    "modifier(.x) -> card#part(:is(.a, .b)",
  ]) {
    expect(parseAffectsHeader(header)).toBeUndefined();
  }
});

test("retains repeatable effect blocks and shared descriptions", () => {
  const doc = parsePlainDocComment(`/** @component table
 * @affects modifier(.table--stacked) -> component:table.cell#pseudo-element(::before), component:table.cell#pseudo-element(::after) - Adds content.
 * @affects modifier(.table--stacked) -> component:caption - Changes caption.
 */`);

  expect(doc.affects).toEqual([
    {
      source: ".table--stacked",
      targets: [
        "component:table.cell#pseudo-element(::before)",
        "component:table.cell#pseudo-element(::after)",
      ],
      description: "Adds content.",
    },
    {
      source: ".table--stacked",
      targets: ["component:caption"],
      description: "Changes caption.",
    },
  ]);
});

test.each(["component", "name", "utility", "declaration"])(
  "uses %s record-header prose as its summary",
  (tag) => {
    const raw = `/**\r\n * @${tag} card - Hello 😀\r\n * continued.\r\n * @remarks - Details.\r\n */`;
    const doc = parsePlainDocComment(raw);

    expect(doc.component).toBe("card");
    expect(doc.summary).toBe("Hello 😀\r\ncontinued.");

    const body = doc.prose.find((item) => item.field === "summary");

    expect(body).toMatchObject({ text: doc.summary, mode: "plain" });
    expect(raw.slice(body!.span.start, body!.span.end)).toBe("Hello 😀\r\n * continued.");
  },
);

test("keeps stage and since identifiers separate from header prose", () => {
  const doc = parsePlainDocComment(`/** @component card - Card.
 * @stage beta — Experimental API.
 * @since 1.0.0-beta.1+build - Introduced in the preview.
 */`);

  expect(doc.releaseStage).toBe("beta");
  expect(doc.since).toBe("1.0.0-beta.1+build");
});

test.each([
  {
    name: "keeps group names and header prose separate",
    raw: `/** @component card
 * @group Forms - Form controls.
 */`,
    group: "Forms",
    prose: [["group", "Form controls."]],
  },
  {
    name: "apostrophes in non-CSS subjects don't hide prose dividers",
    raw: `/** @component card
 * @group Children's controls - Controls for children.
 * @annotation author's-note - Notes.
 */`,
    group: "Children's controls",
    prose: [
      ["group", "Controls for children."],
      ["annotation", "Notes."],
    ],
  },
])("$name", ({ raw, group, prose }) => {
  const doc = parsePlainDocComment(raw);

  expect(doc.group).toBe(group);

  for (const [tag, text] of prose) {
    expect(doc.prose.find((item) => item.tag === tag)?.text).toBe(text);
  }
});

test("keeps deprecation replacement and guidance independently", () => {
  const doc = parsePlainDocComment(`/** @component card
 * @deprecated new-card - Use the new layout.
 */`);

  expect(doc.deprecatedReplacement).toBe("new-card");
  expect(doc.deprecated).toBe("Use the new layout.");
  expect(doc.prose.find(({ tag }) => tag === "deprecated")?.text).toBe("Use the new layout.");
  expect(parsePlainDocComment("/** @component card\n * @deprecated\n */").deprecated).toBe("");
  expect(
    parsePlainDocComment("/** @component card\n * @deprecated new-card\n */").deprecatedReplacement,
  ).toBe("new-card");
});

test("keeps dividers inside CSS strings out of selector headers", () => {
  const doc = parsePlainDocComment(`/** @component card
 * @part [data-label="one - two"] - Label.
 */`);

  expect(doc.prose.find(({ tag }) => tag === "part")?.text).toBe("Label.");
  expect(doc.surfaceDeclarations[0]).toMatchObject({
    selector: '[data-label="one - two"]',
    description: "Label.",
  });
});

test("keeps dividers inside quoted reference qualifiers out of headers", () => {
  const doc = parsePlainDocComment(`/** @component card
 * @related source("cards - old.css")::component:button - Related control.
 */`);

  expect(doc.prose.find(({ tag }) => tag === "related")?.text).toBe("Related control.");
  expect(doc.related[0]).toEqual({
    name: 'source("cards - old.css")::component:button',
    description: "Related control.",
  });
});

test("parses membership references and restriction metadata before prose", () => {
  const parent = parsePlainDocComment(`/** @component parent
 * @member component:parent.child, source("parts,old.css")::component:other {@restricted} - Children.
 */`);

  expect(parent.memberEntries).toEqual([
    { name: "component:parent.child", private: true },
    { name: 'source("parts,old.css")::component:other', private: true },
  ]);
  expect(parent.prose.find(({ tag }) => tag === "member")?.text).toBe("Children.");

  const child = parsePlainDocComment(`/** @component child
 * @memberOf component:parent.root {@restricted} - Parent.
 */`);

  expect(child.memberOf).toEqual({ component: "component:parent.root", private: true });
});

test("parses annotation references, state descriptions, examples, and membership", () => {
  const doc = parsePlainDocComment(`/**
 * @component card {@private}
 * @stage beta
 * @memberOf panel {@restricted}
 * @member title {@restricted}
 * @property --gap {@syntax "<length>"} - Spacing.
 * @cssstate [aria-expanded="true"] - Expanded.
 * @element button {@profile menu}
 * @function --scale - Sizing.
 * @keyframes fade - Fade.
 * @layer cards - Layer.
 * @annotation detail - Extra details.
 * @ref detail - Extra details.
 * @ref 3. More details.
 * @example docs, demo {@private} - Example body.
 * @remarks see - Guide.
 */`);

  expect(doc.releaseStage).toBe("beta");
  expect(doc.visibility).toBe("internal");
  expect(doc.memberOf).toEqual({ component: "panel", private: true });
  expect(doc.memberEntries).toEqual([{ name: "title", private: true }]);
  expect(doc.cssProperties).toEqual([
    { name: "--gap", syntax: "<length>", description: "Spacing." },
  ]);
  expect(doc.cssStates.get('[aria-expanded="true"]')).toBe("Expanded.");
  expect(doc.elements.get("menu")).toEqual(["button"]);
  expect(doc.functions.get("--scale")).toBe("Sizing.");
  expect(doc.animations.get("fade")).toBe("Fade.");
  expect(doc.layers.get("cards")).toBe("Layer.");
  expect(doc.namedAnnotations.get("detail")).toEqual({ text: "Extra details." });
  expect(doc.refs).toEqual([3]);
  expect(doc.annotations.get(3)).toBe("More details.");
  expect(doc.exampleLabels?.[0]).toEqual(["docs", "demo"]);
  expect(doc.privateExamples).toEqual([0]);
  expect(doc.examples[0]).toBe("Example body.");
  expect(doc.prose.find((item) => item.remarkKind === "see")?.text).toBe("Guide.");
});

test("removes the prose divider from see remarks", () => {
  const doc = parsePlainDocComment(`/**
 * @component card
 * @remarks see - Guide.
 * @remarks see — Reference.
 */`);

  expect(doc.prose.filter((item) => item.remarkKind === "see").map((item) => item.text)).toEqual([
    "Guide.",
    "Reference.",
  ]);
});

test("keeps undivided private remarks private while retaining public unkinded remarks", () => {
  const doc = parsePlainDocComment(`/** @component card
 * @remarks todo Fix later.
 * @remarks {@private} Secret.
 * @remarks - Public.
 * @remarks usage - Use carefully.
 * @remarks - More.
 */`);

  expect(doc.prose.filter(({ tag }) => tag === "remarks")).toMatchObject([
    { remarkKind: "todo", text: "Fix later.", private: true },
    { text: "Secret.", private: true },
    { text: "Public." },
    { remarkKind: "usage", text: "Use carefully." },
    { text: "More." },
  ]);
  expect(doc.remarks).toBe("Public.\n\nMore.");
});

test("detects only separated enabled private markers across record and example headers", () => {
  for (const marker of ["{@private}", "{@private }"]) {
    const doc = parsePlainDocComment(`/** @component card ${marker}
 * @example docs ${marker} - Secret.
 * @remarks ${marker} - Secret.
 */`);

    expect(doc.visibility).toBe("internal");
    expect(doc.privateExamples).toEqual([0]);
    expect(doc.prose.find(({ tag }) => tag === "remarks")?.private).toBe(true);
  }
  for (const marker of [String.raw`\{@private}`, "a{@private}"]) {
    const doc = parsePlainDocComment(`/** @component card ${marker}
 * @example docs ${marker} - Public.
 * @remarks ${marker} - Public.
 */`);

    expect(doc.visibility).not.toBe("internal");
    expect(doc.privateExamples).toBeUndefined();
    expect(doc.prose.find(({ tag }) => tag === "remarks")?.private).toBeUndefined();
  }
  const configuration = new CssDocConfiguration();
  configuration.setSupportForTag(configuration.tryGetTagDefinition("private")!, false);
  const doc = parsePlainDocComment(
    `/** @component card {@private}
 * @example docs {@private} - Public.
 * @remarks {@private} - Public.
 */`,
    configuration,
  );

  expect(doc.visibility).not.toBe("internal");
  expect(doc.privateExamples).toBeUndefined();
  expect(doc.prose.find(({ tag }) => tag === "remarks")?.private).toBeUndefined();
});

test("parses annotation references, legacy examples, and conditions on private records", () => {
  const doc = parsePlainDocComment(`/**
 * @component card {@private}
 * @annotation detail - Private detail.
 * @ref detail - More detail.
 * @ref 2. Numeric detail.
 * @ref 2. Later detail.
 * @example docs, demo -
 * \`\`\`css
 * .card {}
 * \`\`\`
 * @media (hover: hover) - Hovering.
 * @supports (display: grid)
 * @container card (width > 20px) - Wide.
 */`);

  expect(doc.visibility).toBe("internal");
  expect(doc.namedAnnotations.get("detail")).toEqual({ text: "More detail." });
  expect(doc.annotations.get(2)).toBe("Numeric detail.");
  expect(doc.exampleLabels?.[0]).toEqual(["docs", "demo"]);
  expect(doc.examples[0]).toContain(".card {}");
  expect(doc.conditions).toEqual([
    { type: "media", query: "(hover: hover)", description: "Hovering." },
    { type: "supports", query: "(display: grid)", description: undefined },
    { type: "container", query: "card (width > 20px)", description: "Wide." },
  ]);
});

test("preserves authored release stages for configuration-aware diagnostics", () => {
  const comment = "/** @component card\n * @stage preview\n */";

  expect(parsePlainDocComment(comment).releaseStage).toBe("preview");

  const configuration = new CssDocConfiguration();
  configuration.addReleaseStages(["preview"]);

  expect(parsePlainDocComment(comment, configuration).releaseStage).toBe("preview");
});

test("handles incomplete tags and unannotated members without inventing descriptions", () => {
  const doc = parsePlainDocComment(`/**
 * @component card
 * @stage not-a-stage
 * @property not-a-property
 * @property --tone
 * @cssstate [disabled]
 * @element
 * @function not-a-function
 * @keyframes fade
 * @layer cards
 * @annotation invalid
 * @ref 3
 * @ref 3. Initial text
 * @ref detail
 * @modifier .card--deprecated {@deprecated}
 * @modifier .card--other {@alias}
 * @part .body
 */`);

  expect(doc.releaseStage).toBe("not-a-stage");
  expect(doc.visibility).toBeUndefined();
  expect(doc.cssProperties).toEqual([
    { name: "--not-a-property", syntax: undefined, description: undefined },
    { name: "--tone", syntax: undefined, description: undefined },
  ]);
  expect(doc.cssStates.get("[disabled]")).toBe("");
  expect(doc.elements.size).toBe(0);
  expect(doc.functions.size).toBe(0);
  expect(doc.animations.get("fade")).toBe("");
  expect(doc.layers.get("cards")).toBe("");
  expect(doc.annotations.get(3)).toBe("Initial text");
  expect(doc.namedRefs).toMatchObject([{ ref: "detail" }]);
  expect(doc.modifiers.get("card--deprecated")).toMatchObject({ deprecatedFlag: true });
  expect(doc.modifiers.get("card--other")?.aliasCanonical).toBeUndefined();
  expect(doc.parts.get("body")).toBe("");
});

test("merges repeated profile entries and keeps empty annotation flags distinct from prose", () => {
  const doc = parsePlainDocComment(`/**
 * @component menu.item
 * @element button {@profile menu}
 * @element a {@profile menu}
 * @cssstate :disabled - Disabled.
 * @modifier .item--flag
 * @modifier .item--global {@global}
 * @modifier .item--interaction {@interaction}
 * @modifier .item--affects - @affects child.expanded
 * @example docs, docs - Example.
 */`);

  expect(doc.memberOf).toBeUndefined();
  expect(doc.elements.get("menu")).toEqual(["button", "a"]);
  expect(doc.cssStates.get(":disabled")).toBe("Disabled.");
  expect(doc.modifiers.get("item--flag")).toEqual({ description: "" });
  expect(doc.modifiers.get("item--global")).toMatchObject({ global: true });
  expect(doc.modifiers.get("item--interaction")).toMatchObject({ interaction: true });
  expect(doc.modifiers.get("item--affects")?.description).toBe("@affects child.expanded");
  expect(doc.exampleLabels?.[0]).toEqual(["docs"]);
});

test("does not interpret positional element profile prefixes", () => {
  const doc = parsePlainDocComment("/** @component card\n * @element compact: span\n */");

  expect(doc.elements.has("compact")).toBe(false);
  expect(doc.elements.get("")).toEqual(["compact: span"]);
});

test("records selector metadata, decorators, and description-free declarations", () => {
  const doc = parsePlainDocComment(`/**
 * @component widget
 * @selector :host([open])
 * @token --theme
 * @csspart label
 * @pseudo ::before
 * @slot
 * @readonly
 * @global
 */`);

  expect(doc.fullSelector).toBe(":host([open])");
  expect(doc.cssProperties).toEqual([]);
  expect(doc.tokens.get("--theme")).toBe("");
  expect(doc.cssParts.get("label")).toBe("");
  expect(doc.pseudoElements.get("before")).toBe("");
  expect(doc.decorators.isReadonly).toBe(true);
  expect(doc.global).toBe(true);
});

test("resolves authored selector compounds while retaining malformed selectors", () => {
  const descendant = parsePlainDocComment(
    "/** @component card\n * @selector .card[data-x='a > b'] > .body\n */",
  );

  expect(descendant.fullSelector).toBe(".card[data-x='a > b'] > .body");
  expect(descendant.className).toBe(".card[data-x='a > b']");
  expect(descendant.selectorHasCombinator).toBe(true);

  const malformed = parsePlainDocComment("/** @component card\n * @selector .card:not(\n */");

  expect(malformed.fullSelector).toBe(".card:not(");
  expect(malformed.selectorHasCombinator).toBeUndefined();
});
