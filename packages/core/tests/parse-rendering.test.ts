import { parse as parsePostcss } from "postcss";
import { expect, test } from "vite-plus/test";

import { cardinalityFromMatch } from "../src/cardinality.ts";
import { parsePlainDocComment as parseDocComment, parseStructure } from "../src/grammar.ts";
import {
  buildCustomMediaDeclarations,
  compileCustomMediaDeclarations,
  CssDocConfiguration,
  CssDocTagDefinition,
  parseCssDocs,
  toMermaid,
} from "../src/index.ts";

test("buildCustomMediaDeclarations: emits deduped @custom-media declarations", () => {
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
      " * @component header",
      " * @structure",
      " * .header {",
      " *   @nav (--nav) {}",
      " * }",
      " */",
      ".header {}",
      "",
      "/**",
      " * @component nav",
      " */",
      ".nav {}",
    ].join("\n"),
  );

  expect(buildCustomMediaDeclarations(entries)).toBe(
    "@custom-media --nav true;\n@custom-media --top-nav true;\n",
  );
});

test("buildCustomMediaDeclarations: uses resolveValue output", () => {
  const entries = parseCssDocs(
    [
      "/**",
      " * @component app-shell",
      " * @structure",
      " * .app-shell {",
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

  expect(
    buildCustomMediaDeclarations(entries, {
      resolveValue: (profile) => (profile === "--top-nav" ? "(width >= 64rem)" : true),
    }),
  ).toBe("@custom-media --top-nav (width >= 64rem);\n");
});

test("compileCustomMediaDeclarations: compiles declarations directly from CSS", () => {
  const css = [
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
  ].join("\n");

  expect(compileCustomMediaDeclarations(css)).toBe(
    "@custom-media --nav true;\n@custom-media --top-nav true;\n",
  );
});

test("compileCustomMediaDeclarations: passes parse and resolver options", () => {
  const css = [
    "/**",
    " * @component app-shell",
    " * @structure",
    " * .app-shell {",
    " *   @component nav (--top-nav) {}",
    " * }",
    " */",
    ".app-shell {}",
    "",
    "/**",
    " * @component nav",
    " */",
    ".nav {}",
  ].join("\n");

  expect(
    compileCustomMediaDeclarations(css, {
      resolveValue: (profile) => (profile === "--top-nav" ? "(width >= 64rem)" : true),
      modifierConvention: "rscss",
    }),
  ).toBe("@custom-media --top-nav (width >= 64rem);\n");
});

test("compileCustomMediaDeclarations: absorbs inline @custom-media declarations", () => {
  const css = [
    "@custom-media --desktop-nav (width >= 64rem);",
    "@custom-media --desktop-filters (width >= 64rem);",
    "",
    "/**",
    " * @component app-shell",
    " * @structure",
    " * .app-shell {",
    " *   @component top-nav (--desktop-nav) {}",
    " *   @component filter-chip (--desktop-filters) {}",
    " * }",
    " */",
    ".app-shell {}",
    "",
    "/**",
    " * @component top-nav",
    " */",
    ".top-nav {}",
    "",
    "/**",
    " * @component filter-chip",
    " */",
    ".filter-chip {}",
  ].join("\n");

  expect(compileCustomMediaDeclarations(css)).toBe(
    "@custom-media --desktop-filters (width >= 64rem);\n@custom-media --desktop-nav (width >= 64rem);\n",
  );
});

test("compileCustomMediaDeclarations: resolver overrides absorbed inline declarations", () => {
  const css = [
    "@custom-media --desktop-nav (width >= 48rem);",
    "",
    "/**",
    " * @component app-shell",
    " * @structure",
    " * .app-shell {",
    " *   @component top-nav (--desktop-nav) {}",
    " * }",
    " */",
    ".app-shell {}",
    "",
    "/**",
    " * @component top-nav",
    " */",
    ".top-nav {}",
  ].join("\n");

  expect(
    compileCustomMediaDeclarations(css, {
      resolveValue: (profile) => (profile === "--desktop-nav" ? "(width >= 64rem)" : undefined),
    }),
  ).toBe("@custom-media --desktop-nav (width >= 64rem);\n");
});

test("@structure parses nested CSS into a tree, and toMermaid renders it", () => {
  const tree = parseStructure(".tabs {\n  .list {\n    .tab {}\n  }\n  .panel {}\n}", parsePostcss);

  expect(tree).toEqual([
    {
      selector: ".tabs",
      children: [
        { selector: ".list", children: [{ selector: ".tab", children: [] }] },
        { selector: ".panel", children: [] },
      ],
    },
  ]);

  const mermaid = toMermaid(tree);

  expect(mermaid.startsWith("flowchart TD")).toBe(true);
  expect(mermaid).toContain(`n0[".tabs"]:::cssdoc-root`); // root → rectangle
  expect(mermaid).toContain(`n1(".list"):::cssdoc-part`); // part → rounded
  expect(mermaid).toContain("n0 --> n1"); // tabs → list (required)
  expect(mermaid).toContain("classDef cssdoc-root");
});

test("toMermaid shapes/classes each node by kind, with cardinality on the edge", () => {
  const tree = parseStructure(
    '.alert {\n  slot {}\n  slot[name="icon"] {}\n  .body {}\n  .tag:many {}\n  .item:more {}\n  .close-button:optional {}\n}',
    parsePostcss,
  );
  // A `resolveComponent` marks `.close-button` as a sibling component (linked); `.body`/`.tag` are parts.
  const mermaid = toMermaid(tree, {
    self: "alert",
    resolveComponent: (c) =>
      c === "close-button" ? { name: "close-button", href: "/api/css/close-button.md" } : undefined,
  });

  // Slots → parallelogram, ‹content› / ‹content: name›.
  expect(mermaid).toContain(`[/"‹content›"/]:::cssdoc-slot`);
  expect(mermaid).toContain(`[/"‹content: icon›"/]:::cssdoc-slot`);
  // Sibling component → stadium, labelled by component name, with a click link.
  expect(mermaid).toContain(`(["close-button"]):::cssdoc-component`);
  expect(mermaid).toMatch(/click n\d+ "\/api\/css\/close-button\.md"/u);
  // Plain part → rounded.
  expect(mermaid).toContain(`(".body"):::cssdoc-part`);
  // Cardinality rides the edge: many `0..n`, one-or-more `1..n`, optional dashed `0..1`.
  expect(mermaid).toMatch(/n0 -->\|0\.\.n\| n\d+/u); // .tag:many
  expect(mermaid).toMatch(/n0 -->\|1\.\.n\| n\d+/u); // .item:more
  expect(mermaid).toMatch(/n0 -\.->\|0\.\.1\| n\d+/u); // .close-button:optional
});

test.each([
  ["slot", "‹content›"],
  ["slot[name=icon]", "‹content: icon›"],
  ["slot[ name = 'header_1' ]", "‹content: header_1›"],
  ["slot[name=\"icon']", "‹content: icon›"],
])("toMermaid classifies %s as a slot", (selector, label) => {
  const mermaid = toMermaid([{ selector, children: [] }]);

  expect(mermaid).toContain(`[/"${label}"/]:::cssdoc-slot`);
});

test("toMermaid renders a co-located node as a component node with a compound label", () => {
  const tree = parseStructure(".shell {\n  .tabs-list:is(.pfx-card):optional {}\n}", parsePostcss);
  const mermaid = toMermaid(tree, {
    self: "shell",
    resolveComponent: (c) =>
      c === "pfx-card" ? { name: "card", href: "/api/card.md" } : undefined,
  });

  expect(mermaid).toContain(".tabs-list + card");
  expect(mermaid).toContain("cssdoc-component");
  expect(mermaid).toMatch(/click n\d+ "\/api\/card\.md"/u);
});

test("toMermaid renders @component refs as component nodes with cardinality", () => {
  const tree = parseStructure(".tray {\n  @component close-button:optional {}\n}", parsePostcss);
  const mermaid = toMermaid(tree, {
    self: "tray",
    resolveComponent: (c) =>
      c === "close-button" ? { name: "close-button", href: "/api/close-button.md" } : undefined,
  });

  expect(mermaid).toContain(`(["close-button"]):::cssdoc-component`);
  expect(mermaid).toMatch(/n0 -\.->\|0\.\.1\| n\d+/u);
  expect(mermaid).toMatch(/click n\d+ "\/api\/close-button\.md"/u);
});

test("toMermaid renders a comma-separated alternation slot as every resolved sibling, joined, without a click link", () => {
  const tree = parseStructure(
    ".header-row {\n  .col-header, .row-header:one-or-more {}\n}",
    parsePostcss,
  );
  const mermaid = toMermaid(tree, {
    self: "header-row",
    resolveComponent: (c) =>
      c === "col-header"
        ? { name: "col-header", href: "/api/col-header.md" }
        : c === "row-header"
          ? { name: "row-header", href: "/api/row-header.md" }
          : undefined,
  });

  // Both alternatives resolve and are joined; the shared cardinality rides the edge as usual.
  expect(mermaid).toContain(`(["col-header | row-header"]):::cssdoc-component`);
  expect(mermaid).toMatch(/-->\|1\.\.n\| n\d+/u);
  // Ambiguous target (two resolved components) — no click link is emitted.
  expect(mermaid).not.toContain("click");
});

test("@structure cardinality pseudos (full + `:opt`/`:more` shorthands) parse and strip", () => {
  const tree = parseStructure(
    ".alert {\n  slot {}\n  .close-button:optional {}\n  .icon:opt {}\n  .item:one-or-more {}\n  .tag:more {}\n  .badge:many {}\n  .body {}\n}",
    parsePostcss,
  );
  const [alert] = tree;
  const card = Object.fromEntries(alert.children.map((c) => [c.selector, c.cardinality]));

  expect(card).toEqual({
    slot: undefined, // no marker → required (present when used)
    ".close-button": "optional",
    ".icon": "optional", // `:opt` shorthand
    ".item": "one-or-more",
    ".tag": "one-or-more", // `:more` shorthand
    ".badge": "many",
    ".body": undefined,
  });
});

test("@structure bounded `:max-<n>` and chained `:one-or-more:max-<n>` cardinalities parse and strip", () => {
  const tree = parseStructure(
    ".button-group {\n  button:max-2 {}\n  .item:one-or-more:max-3 {}\n  .tag:more:max-4 {}\n}",
    parsePostcss,
  );
  const [group] = tree;
  const card = Object.fromEntries(group.children.map((c) => [c.selector, c.cardinality]));

  expect(card).toEqual({
    button: "max-2",
    ".item": "one-or-more-max-3",
    ".tag": "one-or-more-max-4", // `:more` shorthand chains the same as `:one-or-more`
  });
});

test("cardinality captures preserve numeric spelling and reject invalid bounds", () => {
  expect(cardinalityFromMatch({ max: "002", oomMax: undefined, kw: undefined })).toBe("max-002");
  expect(cardinalityFromMatch({ oomMax: "9007199254740993", max: undefined, kw: undefined })).toBe(
    "one-or-more-max-9007199254740993",
  );
  expect(cardinalityFromMatch({ max: "2px", oomMax: undefined, kw: undefined })).toBeUndefined();
  expect(cardinalityFromMatch({ oomMax: "-2", max: undefined, kw: undefined })).toBeUndefined();

  const renamed = { renamedMax: "2", oomMax: undefined, kw: undefined };
  // @ts-expect-error A renamed capture can't satisfy the helper's closed group contract.
  const invalid = cardinalityFromMatch(renamed);

  expect(invalid).toBeUndefined();
});

test("@structure bounded cardinality also parses on `@component` at-rule refs", () => {
  const [entry] = parseCssDocs(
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

  expect(entry.structure).toEqual([
    {
      selector: ".button-group",
      children: [{ selector: "@component button", cardinality: "one-or-more-max-2", children: [] }],
    },
  ]);
});

test.each([
  ["optional", "optional"],
  ["opt", "optional"],
  ["many", "many"],
  ["one-or-more", "one-or-more"],
  ["more", "one-or-more"],
  ["max-5", "max-5"],
  ["one-or-more:max-3", "one-or-more-max-3"],
  ["more:max-4", "one-or-more-max-4"],
])("explicit structure parses :%s", (suffix, cardinality) => {
  const css = `.root { .item:${suffix} {} @component button:${suffix} {} }`;
  const explicit = parseStructure(css, parsePostcss);
  const expected = [
    {
      selector: ".root",
      children: [
        { selector: ".item", cardinality, children: [] },
        { selector: "@component button", cardinality, children: [] },
      ],
    },
  ];

  expect(explicit).toEqual(expected);
});

test("@structure accepts restricted member markers after cardinality", () => {
  expect(
    parseStructure(".root { @member button:more:max-4 restricted {} }", parsePostcss, "root"),
  ).toEqual([
    {
      selector: ".root",
      children: [
        {
          selector: "@component root.button restricted",
          cardinality: "one-or-more-max-4",
          children: [],
        },
      ],
    },
  ]);
  expect(parseStructure(".root { @member button private {} }", parsePostcss, "root")).toEqual([
    { selector: ".root", children: [] },
  ]);
});

test("@structure a nested `@variant` group is a local choice between alternative subtrees", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component action-row - A single action, or a small group of them.",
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
  const [root] = entry.structure!;

  expect(root.children).toHaveLength(2);

  const [slot, variantGroup] = root.children;

  expect(slot).toEqual({ selector: "slot", children: [] });
  expect(variantGroup.selector).toBe("");
  expect(variantGroup.children).toEqual([]);
  expect(variantGroup.variants).toEqual([
    {
      name: "single",
      nodes: [{ selector: "@component button", cardinality: "optional", children: [] }],
    },
    {
      name: "group",
      nodes: [
        {
          selector: ".button-group",
          cardinality: "optional",
          children: [
            { selector: "@component button", cardinality: "one-or-more-max-2", children: [] },
          ],
        },
      ],
    },
  ]);
});

test("@structure a nested `@variant` group renders as a nested subgraph in Mermaid", () => {
  const [entry] = parseCssDocs(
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
  const mermaid = toMermaid(entry.structure!);

  expect(mermaid).toContain(`subgraph sg2 ["single"]`);
  expect(mermaid).toContain(`subgraph sg4 ["group"]`);
  expect(mermaid).toContain(`[".action (0..1)"]:::cssdoc-root`);
  expect(mermaid).toContain(`[".action-group (0..1)"]:::cssdoc-root`);
});

test("@structure captures an optional leading description without disturbing the tree", () => {
  const [withDesc] = parseCssDocs(
    `/**\n * @component tabs - Tabs.\n` +
      ` * @structure How the parts nest.\n * .tabs {\n *   .panel {}\n * }\n */\n.tabs {}`,
  );

  expect(withDesc.structureDescription).toBe("How the parts nest.");
  expect(withDesc.structure).toEqual([
    { selector: ".tabs", children: [{ selector: ".panel", children: [] }] },
  ]);

  // A body that opens with a selector has no description.
  const [noDesc] = parseCssDocs(
    `/**\n * @component tabs - Tabs.\n * @structure\n * .tabs {\n *   .panel {}\n * }\n */\n.tabs {}`,
  );

  expect(noDesc.structureDescription).toBeUndefined();
  expect(noDesc.structure).toHaveLength(1);
});

test.each([".tabs", "#tabs", ":host", "[data-tabs]", "*", "&", "> .tabs", "+ .tabs", "~ .tabs"])(
  "@structure doesn't treat a multiline selector starting with %s as a description",
  (selector) => {
    const doc = parseDocComment(
      `/**\n * @structure ${selector}\n * {}\n */`,
      new CssDocConfiguration(),
      parsePostcss,
    );

    expect(doc.structureDescription).toBeUndefined();
    expect(doc.structure).toEqual([{ selector, children: [] }]);
  },
);

test("@structure keeps compound selectors verbatim and never throws on a malformed body", () => {
  // A compound node — `:has()`/`:is()`/`:not()` express relationships between parts.
  const compound = parseStructure(".tabs {\n  .list:has(.tab) {}\n}", parsePostcss);

  expect(compound).toEqual([
    {
      selector: ".tabs",
      children: [{ selector: ".list:has(.tab)", children: [] }],
    },
  ]);
  // A malformed (unclosed) body parses to an empty tree rather than throwing.
  expect(parseStructure(".tabs {\n  .list {", parsePostcss)).toEqual([]);
  // With no parser injected, the tree is empty (the grammar module carries no CSS-parser dependency).
  expect(parseStructure(".tabs {\n  .panel {}\n}")).toEqual([]);
});

test("@structure :is(.<class>) extracts a co-located component class from the selector", () => {
  const basic = parseStructure(".tabs-list:is(.pfx-card) {}", parsePostcss);

  expect(basic).toEqual([{ selector: ".tabs-list", colocated: ".pfx-card", children: [] }]);

  // Both orderings of cardinality + co-location produce the same result.
  const cardFirst = parseStructure(".tabs-list:optional:is(.pfx-card) {}", parsePostcss);

  expect(cardFirst).toEqual([
    { selector: ".tabs-list", cardinality: "optional", colocated: ".pfx-card", children: [] },
  ]);

  const colocFirst = parseStructure(".tabs-list:is(.pfx-card):optional {}", parsePostcss);

  expect(colocFirst).toEqual([
    { selector: ".tabs-list", cardinality: "optional", colocated: ".pfx-card", children: [] },
  ]);

  // Element selector.
  const elem = parseStructure("button:one-or-more:is(.pfx-button) {}", parsePostcss);

  expect(elem).toEqual([
    { selector: "button", cardinality: "one-or-more", colocated: ".pfx-button", children: [] },
  ]);

  // Bare element type in :is() (co-locating an element-typed component).
  const elemType = parseStructure(".wrapper:is(nav) {}", parsePostcss);

  expect(elemType).toEqual([{ selector: ".wrapper", colocated: "nav", children: [] }]);

  // ID selector in :is().
  const id = parseStructure(".wrapper:is(#dialog) {}", parsePostcss);

  expect(id).toEqual([{ selector: ".wrapper", colocated: "#dialog", children: [] }]);

  // Attribute selector in :is().
  const attr = parseStructure('.wrapper:is([data-role="card"]) {}', parsePostcss);

  expect(attr).toEqual([{ selector: ".wrapper", colocated: '[data-role="card"]', children: [] }]);

  // Complex compound: attribute + class + co-location + cardinality.
  const complex = parseStructure(
    'slot[name="trailing"].trailing-content:is(.pfx-card):optional {}',
    parsePostcss,
  );

  expect(complex).toEqual([
    {
      selector: 'slot[name="trailing"].trailing-content',
      cardinality: "optional",
      colocated: ".pfx-card",
      children: [],
    },
  ]);

  // Multi-selector :is() is NOT treated as co-location — stays verbatim, no colocated set.
  const multi = parseStructure(".foo:is(.a, .b) {}", parsePostcss);

  expect(multi[0].selector).toBe(".foo:is(.a, .b)");
  expect(multi[0].colocated).toBeUndefined();
});

test("prose tags surface on the entry, including stage and visibility", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component switch {@private}\n * @remarks - A longer explanation.\n * @since 2.1.0\n` +
      ` * @group Forms\n * @remarks a11y - Announce state changes with aria-checked.\n` +
      ` * @stage beta\n */\n` +
      `.switch { display: inline-flex; }`,
  );

  expect(entry.prose?.find((body) => body.text === "A longer explanation.")).toBeDefined();
  expect(entry.since).toBe("2.1.0");
  expect(entry.group).toBe("Forms");
  expect(entry.prose?.find((body) => body.remarkKind === "a11y")?.text).toBe(
    "Announce state changes with aria-checked.",
  );
  expect(entry.releaseStage).toBe("beta");
  expect(entry.visibility).toBe("internal");
});

test("legacy release-stage and visibility flags are ignored", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component legacy\n * @alpha\n * @beta\n * @experimental\n * @stable\n * @internal\n * @public\n */\n.legacy {}`,
  );

  expect(entry.releaseStage).toBeUndefined();
  expect(entry.visibility).toBeUndefined();
});

test("multiline @remarks and accessibility remarks preserve newlines through the parser", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component wrapper",
      " * @remarks -",
      " * ✅ Use when:",
      " * - Building a full product page",
      " * - The page uses GlobalNav",
      " * @remarks a11y -",
      " * Guidance:",
      " * - Map the main area to a landmark",
      " * - Give the nav a label",
      " */",
      ".wrapper {}",
    ].join("\n"),
  );

  expect(entry.prose?.find((body) => body.text.startsWith("✅ Use when:"))?.text).toBe(
    "✅ Use when:\n- Building a full product page\n- The page uses GlobalNav",
  );
  expect(entry.prose?.find((body) => body.remarkKind === "a11y")?.text).toBe(
    "Guidance:\n- Map the main area to a landmark\n- Give the nav a label",
  );
});

test("shadow parts and pseudo-class states are captured distinctly from class parts and :state()", () => {
  const [sw] = parseCssDocs(
    `/**\n * @component switch\n * @part .track — The rail.\n * @csspart thumb — The knob.\n */\n` +
      `.switch {}\n@scope (.switch) { :scope .track {} }\n` +
      `.switch::part(thumb) {}\n.switch:disabled {}\n.switch:state(on) {}`,
  );

  // Class-based `@part` → parts; shadow `@csspart` / `::part()` → shadowParts (no longer aliased).
  expect(sw.parts.map((p) => p.name)).toEqual(["track"]);
  expect(sw.shadowParts.map((p) => p.name)).toEqual(["thumb"]);
  expect(sw.shadowParts[0].description).toBe("The knob.");
  // `:disabled` is a pseudo-class state; `:state(on)` is a custom state.
  expect(sw.states.find((s) => s.name === "disabled")?.kind).toBe("pseudo-class");
  expect(sw.states.find((s) => s.name === "on")?.kind).toBe("custom");
});

test("attribute-reflected cssstate is derived from CSS and merges with authored prose", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component col-header\n * @cssstate [aria-sort="ascending"] — Column sorted ascending.\n */\n` +
      `.col-header {}\n.col-header[aria-sort="ascending"] { color: blue; }\n` +
      `.col-header[aria-sort="descending"] { color: red; }\n` +
      `.col-header[data-testid="x"] { outline: none; }`,
  );
  const asc = entry.states.find((s) => s.name === "aria-sort=ascending");

  expect(asc?.kind).toBe("attribute");
  expect(asc?.selector).toBe('[aria-sort="ascending"]');
  expect(asc?.description).toBe("Column sorted ascending.");

  // Derived purely from CSS (no authored tag) still becomes a documented state.
  const desc = entry.states.find((s) => s.name === "aria-sort=descending");

  expect(desc?.kind).toBe("attribute");
  expect(desc?.description).toBeUndefined();
  // Not on the ARIA/data-state allow-list — not auto-derived as a state.
  expect(entry.states.some((s) => s.name.startsWith("data-testid"))).toBe(false);
});

test("CSSOM at-rule surfaces are AST-derived (function, keyframes, layer, media, state)", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component spinner\n * @function --spin — Rotation helper.\n */\n` +
      `@layer components;\n` +
      `@function --spin(--turns <number>) returns <angle> { result: calc(var(--turns) * 360deg); }\n` +
      `@keyframes spin { from { rotate: 0deg; } to { rotate: 360deg; } }\n` +
      `@media (prefers-reduced-motion: reduce) {\n  .spinner { animation: none; }\n}\n` +
      `.spinner:state(paused) { animation-play-state: paused; }`,
  );
  const fn = entry.functions.find((f) => f.name === "--spin")!;

  expect(fn.parameters).toEqual(["--turns"]);
  expect(fn.result).toBe("<angle>");
  expect(fn.description).toBe("Rotation helper.");
  expect(entry.animations.map((a) => a.name)).toContain("spin");
  expect(entry.layers.map((l) => l.name)).toContain("components");
  expect(entry.conditions).toContainEqual({
    type: "media",
    query: "(prefers-reduced-motion: reduce)",
    description: undefined,
  });
  expect(entry.states.map((s) => s.name)).toContain("paused");
});

test("CSS scope occurrences are exposed separately from conditions", () => {
  const [entry] = parseCssDocs(
    `/** @component card */\n` +
      `@scope (.card) { .card {} @scope (.inner) { .card {} } }\n` +
      `@scope { .card {} }\n` +
      `@scope (.empty) { @keyframes fade { from { opacity: 0; } } }`,
  );

  expect(entry.scopes.map(({ prelude }) => prelude)).toEqual(["(.card)", "(.inner)", ""]);
  expect(entry.conditions).toEqual([]);
});

test("condition prose matches equivalent CSS preludes, including named containers", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component card\n * @media (min-width:40rem) - Wide.\n` +
      ` * @container sidebar (width>30rem) - Sidebar.\n` +
      ` * @supports (display:grid) - Grid.\n */\n` +
      `@media (min-width: 40rem) { .card {} }\n` +
      `@container sidebar (width > 30rem) { .card {} }\n` +
      `@supports (display: grid) { .card {} }`,
  );

  expect(entry.conditions.map(({ type, description }) => [type, description])).toEqual([
    ["media", "Wide."],
    ["container", "Sidebar."],
    ["supports", "Grid."],
  ]);
});

test("condition prose survives duplicate occurrences but is withheld for indeterminate identities", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component card\n * @media (width: 40rem) - Wide.\n` +
      ` * @supports (display: grid) - Grid.\n */\n` +
      `@media (width:40rem) { .card {} }\n@media (width:40rem) { .card {} }\n` +
      `@supports (display: GRID) { .card {} }`,
  );

  expect(entry.conditions.find((condition) => condition.type === "media")?.description).toBe(
    "Wide.",
  );
  expect(
    entry.conditions.find((condition) => condition.type === "supports")?.description,
  ).toBeUndefined();
});

test("shared prose reaches every equivalent media and named-container occurrence", () => {
  const [entry] = parseCssDocs(`/**
 * @component card
 * @media (min-width: 30em) - Wide.
 * @container panel (width > 20px) - Panel.
 */
@media (min-width:30em) { .card {} }
@media ( min-width : 30em ) { .card--wide {} }
@container panel (width > 20px) { .card {} }
@container panel (width > 20px) { .card--wide {} }
@container other (width > 20px) { .card {} }`);

  expect(
    entry.conditions
      .filter((condition) => condition.type === "media")
      .map((condition) => condition.description),
  ).toEqual(["Wide.", "Wide."]);
  expect(
    entry.conditions.find((condition) => condition.containerName === "panel")?.description,
  ).toBe("Panel.");
  expect(
    entry.conditions.find((condition) => condition.containerName === "other")?.description,
  ).toBeUndefined();
});

test("@scope tags add prose to one matching AST occurrence", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component card\n * @scope (.card) — Rules scoped to this card.\n */\n` +
      `@scope (.card) { .card {} }`,
  );

  expect(entry.scopes).toEqual([{ prelude: "(.card)", description: "Rules scoped to this card." }]);
});

test("@scope tags do not create scope entries without CSS", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component card\n * @scope (.card) — Rules scoped to this card.\n */\n.card {}`,
  );

  expect(entry.scopes).toEqual([]);
});

test("@scope prose matches equivalent CSS preludes without selecting ambiguous occurrences", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component card\n * @scope (.card) to (.content) - Card scope.\n */\n` +
      `@scope ( .card )  to ( .content ) { .card {} }`,
  );

  expect(entry.scopes).toEqual([
    { prelude: "( .card )  to ( .content )", description: "Card scope." },
  ]);

  const [ambiguous] = parseCssDocs(
    `/**\n * @component card\n * @scope (.card) - Card scope.\n */\n` +
      `@scope (.card) { .card {} }\n@scope ( .card ) { .card {} }`,
  );

  expect(ambiguous.scopes).toHaveLength(2);
  expect(ambiguous.scopes.every((scope) => scope.description === undefined)).toBe(true);
});

test("authored at-rule surface descriptions do not create CSSOM entries", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component spinner\n * @function --missing — Missing function.\n` +
      ` * @keyframes missing — Missing animation.\n * @layer missing — Missing layer.\n */\n.spinner {}`,
  );

  expect(entry.functions).toEqual([]);
  expect(entry.animations).toEqual([]);
  expect(entry.layers).toEqual([]);
});

test("authored condition descriptions do not create CSS condition entries", () => {
  const [entry] = parseCssDocs(
    `/**\n * @component card\n * @media (width > 30rem) — Wide layout.\n */\n.card {}`,
  );

  expect(entry.conditions).toEqual([]);
});

test("a custom tag is captured only when registered in the configuration", () => {
  const configuration = new CssDocConfiguration();
  const token = new CssDocTagDefinition({ tagName: "@fixture-token", syntaxKind: "block" });
  configuration.addTagDefinition(token);
  const css = `/**\n * @component chip\n * @fixture-token --chip-bg\n */\n.chip { color: red; }`;

  // Unregistered: the tag is ignored (graceful degradation).
  expect(parseCssDocs(css)[0].customBlocks).toBeUndefined();
  // Registered: captured under customBlocks, keyed by tag name.
  expect(parseCssDocs(css, { configuration })[0].customBlocks).toEqual({
    "fixture-token": ["--chip-bg"],
  });
});

test("custom block tags do not resolve inherited dispatch-table properties", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "@constructor", syntaxKind: "block" }),
  );
  const [entry] = parseCssDocs(
    "/**\n * @component chip\n * @constructor First.\n * @constructor Second.\n */\n.chip {}",
    { configuration },
  );

  expect(entry.customBlocks).toEqual({ constructor: ["First.", "Second."] });
});

test("setSupportForTag(false) disables a standard tag", () => {
  const configuration = new CssDocConfiguration();
  const deprecated = configuration.tryGetTagDefinition("deprecated")!;
  configuration.setSupportForTag(deprecated, false);
  const [entry] = parseCssDocs(
    `/**\n * @component note\n * @deprecated - Ignored now.\n */\n.note { color: red; }`,
    { configuration },
  );

  expect(entry.deprecated).toBeUndefined();
});

test("a record tag added via configuration opens a record", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "@pattern", syntaxKind: "record", recordKind: "component" }),
  );
  const [entry] = parseCssDocs(`/**\n * @pattern card\n */\n.card { display: block; }`, {
    configuration,
  });

  expect(entry?.name).toBe("card");
  expect(entry?.kind).toBe("component");
});

test("only /** doc comments open records — a plain comment mentioning @component is ignored", () => {
  const css = [
    "/* TODO: revisit the @component button spacing */",
    "/**",
    " * @component button - The primary action control.",
    " */",
    ".button { color: red; }",
    "/* banner: @component ghost must NOT become a record */",
    ".button--secondary { color: blue; }",
  ].join("\n");
  const entries = parseCssDocs(css);

  expect(entries.map((e) => e.name)).toEqual(["button"]);
  // The button record still owns its modifier, even though a plain comment sits between the rules.
  expect(entries[0]?.modifiers.map((m) => m.name)).toContain("button--secondary");
});

test("@token annotates AST-discovered tokens without adding unconsumed names", () => {
  const css = [
    "/**",
    " * @component card",
    " * @token --color-bg — The surface background.",
    " * @token --color-fg-indirect — Set on the element by script.",
    " */",
    ".card { background: var(--color-bg); color: var(--color-fg); }",
  ].join("\n");
  const [card] = parseCssDocs(css);
  const consumed = card.cssPropertiesConsumed;
  const byName = new Map(consumed.map((t) => [t.name, t.description]));

  // AST-discovered var() tokens are present; the authored one carries its description.
  expect(byName.get("--color-bg")).toBe("The surface background.");
  // A var() token with no @token prose is present without a description.
  expect(byName.has("--color-fg")).toBe(true);
  expect(byName.get("--color-fg")).toBeUndefined();
  // Authored prose can't invent a consumed token that isn't present in the CSS.
  expect(byName.has("--color-fg-indirect")).toBe(false);
});

test("@token keeps the first nonempty description", () => {
  const [card] = parseCssDocs(`/** @component card
 * @token --color-bg —
 * @token --color-bg — First description.
 * @token --color-bg — Later description.
 */
.card { background: var(--color-bg); }`);

  expect(card.cssPropertiesConsumed.find(({ name }) => name === "--color-bg")?.description).toBe(
    "First description.",
  );
});

test("@token accepts general prose and shares list descriptions across consumed tokens", () => {
  const [card] = parseCssDocs(`/** @component card
 * @token - General guidance for this component's tokens.
 * @token --color-bg, --space-small - Theme values.
 */
.card {
  color: var(--color-bg);
  margin: var(--space-small);
}`);

  expect(card.tokenProse).toEqual([{ text: "General guidance for this component's tokens." }]);
  expect(card.cssPropertiesConsumed).toEqual([
    { name: "--color-bg", description: "Theme values." },
    { name: "--space-small", description: "Theme values." },
  ]);
});

test("usage and compatibility remarks and @related retain their content", () => {
  const css = [
    "/**",
    " * @component card",
    " * @remarks usage - Include the sheet, then apply the class.",
    " * @remarks compat - Uses @scope.",
    " * @remarks compat - Anchor positioning enhanced.",
    " * @related button — The action inside a card.",
    " * @related dialog",
    " */",
    ".card { color: red; }",
  ].join("\n");
  const [card] = parseCssDocs(css);

  expect(card.prose?.find((body) => body.remarkKind === "usage")?.text).toBe(
    "Include the sheet, then apply the class.",
  );
  expect(
    card.prose?.filter((body) => body.remarkKind === "compat").map((body) => body.text),
  ).toEqual(["Uses @scope.", "Anchor positioning enhanced."]);
  expect(card.related).toEqual([
    { name: "button", description: "The action inside a card." },
    { name: "dialog", description: undefined },
  ]);
});

test("repeated child membership claims retain conflicts and coalesce identical restrictions", () => {
  const entries = parseCssDocs(`/** @component child.item
 * @memberOf parent
 * @memberOf other {@restricted}
 */ .item {}
/** @component repeated
 * @memberOf parent
 * @memberOf parent {@restricted}
 */ .repeated {}
/** @component invalid.item
 * @memberOf two, parents
 */ .invalid {}`);
  const child = entries.find((entry) => entry.name === "child.item");

  expect(child?.memberOf).toBeUndefined();
  expect(child?.memberOfDeclarations).toEqual([
    { component: "parent", private: false },
    { component: "other", private: true },
  ]);
  expect(entries.find((entry) => entry.name === "repeated")?.memberOf).toEqual({
    component: "parent",
    private: true,
  });
  expect(entries.find((entry) => entry.name === "invalid.item")?.memberOf).toBeUndefined();
});

test("@memberOf parses the bare and restricted forms", () => {
  const [cell] = parseCssDocs(
    `/**\n * @component table-cell\n * @memberOf table\n */\n.table-cell {}`,
  );

  expect(cell.memberOf).toEqual({ component: "table", private: false });

  const [item] = parseCssDocs(
    `/**\n * @component side-nav-bar-item\n * @memberOf side-nav-bar {@restricted}\n */\n.side-nav-bar-item {}`,
  );

  expect(item.memberOf).toEqual({ component: "side-nav-bar", private: true });

  const [plain] = parseCssDocs(`/**\n * @component alert\n */\n.alert {}`);

  expect(plain.memberOf).toBeUndefined();
});

test("@member declares multiple parent-side members in one list", () => {
  const [tabs] = parseCssDocs(
    `/**\n * @component tabs\n * @member tab, panel, item\n */\n.tabs {}`,
  );

  expect(tabs.members).toEqual(["tab", "panel", "item"]);
  expect(tabs.memberDeclarations).toEqual([
    { name: "tab", private: false },
    { name: "panel", private: false },
    { name: "item", private: false },
  ]);

  const [plain] = parseCssDocs(`/**\n * @component alert\n */\n.alert {}`);

  expect(plain.members).toBeUndefined();
});

test("legacy @members input no longer creates membership in the 1.0 parser", () => {
  const [tabs] = parseCssDocs(`/**\n * @component tabs\n * @members tab, panel\n */\n.tabs {}`);

  expect(tabs.members).toBeUndefined();
  expect(tabs.memberDeclarations).toBeUndefined();
});

test("positional private no longer restricts membership in the 1.0 parser", () => {
  const [tabs, panel] = parseCssDocs(
    `/**\n * @component tabs\n * @member panel private\n */\n.tabs {}\n/**\n * @component panel\n * @memberOf tabs private\n */\n.panel {}`,
  );

  expect(tabs.members).toBeUndefined();
  expect(panel.memberOf).toBeUndefined();
});

test("@member appends repeatable parent-side member declarations with explicit restriction metadata", () => {
  const [tabs] = parseCssDocs(
    `/**\n * @component tabs\n * @member tab\n * @member panel {@restricted}\n */\n.tabs {}`,
  );

  expect(tabs.members).toEqual(["tab", "panel"]);
  expect(tabs.memberDeclarations).toEqual([
    { name: "tab", private: false },
    { name: "panel", private: true },
  ]);
});

test("@member lists and @restricted preserve the membership constraint", () => {
  const [tabs] = parseCssDocs(
    `/**\n * @component tabs\n * @member tab, panel {@restricted}\n */\n.tabs {}`,
  );

  expect(tabs.memberDeclarations).toEqual([
    { name: "tab", private: true },
    { name: "panel", private: true },
  ]);

  const [item] = parseCssDocs(
    `/**\n * @component tab\n * @memberOf tabs {@restricted}\n */\n.tab {}`,
  );

  expect(item.memberOf).toEqual({ component: "tabs", private: true });
});

test("repeated @member lists retain each claim while deduplicating member names", () => {
  const [tabs] = parseCssDocs(
    `/**\n * @component tabs\n * @member tab, panel\n * @member panel {@restricted}\n * @member item\n */\n.tabs {}`,
  );

  expect(tabs.members).toEqual(["tab", "panel", "item"]);
  expect(tabs.memberDeclarations).toEqual([
    { name: "tab", private: false },
    { name: "panel", private: false },
    { name: "panel", private: true },
    { name: "item", private: false },
  ]);
});

test("dotted names do not synthesize authored @memberOf declarations", () => {
  const [item] = parseCssDocs(`/**\n * @component foo.bar\n */\n.bar {}`);

  expect(item.memberOf).toBeUndefined();

  const [nested] = parseCssDocs(`/**\n * @component a.b.c\n */\n.c {}`);

  expect(nested.memberOf).toBeUndefined();

  // An explicit @memberOf still wins over the inference.
  const [explicit] = parseCssDocs(
    `/**\n * @component foo.bar\n * @memberOf other {@restricted}\n */\n.bar {}`,
  );

  expect(explicit.memberOf).toEqual({ component: "other", private: true });
});

test("issue #30: a memberOf record scoped under its parent's @scope doesn't flag its own base class as an undocumented part", () => {
  const css = [
    "/**",
    " * @component menu.item - A menu entry.",
    " * @memberOf menu",
    " * @selector .item",
    " */",
    "@scope (.pfx-menu) {",
    "  :scope > .item {",
    "    display: block;",
    "  }",
    "}",
  ].join("\n");
  const [item] = parseCssDocs(css);

  expect(item.parts.map((p) => p.name)).not.toContain("item");
});

test("entry.source records line/column, and file when fileName is supplied", () => {
  const css = ["", "/**", " * @component card", " */", ".card { color: red; }"].join("\n");
  const [withFile] = parseCssDocs(css, { fileName: "cards.css" });

  expect(withFile.source).toEqual({ file: "cards.css", line: 2, column: 1 });

  const [withoutFile] = parseCssDocs(css);

  expect(withoutFile.source?.file).toBeUndefined();
  expect(withoutFile.source?.line).toBe(2);
});

test("multi-line tag descriptions: @modifier with wrapped description", () => {
  const src = [
    "/**",
    " * @component progress-circle",
    " * @modifier -should-animate {@interaction} — Toggled by JS",
    " *   while the ring's growth animation runs.",
    " */",
    ".progress-circle {}",
    ".progress-circle.-should-animate {}",
  ].join("\n");
  const [circle] = parseCssDocs(src);
  const modifier = circle.modifiers.find((m) => m.name === "-should-animate");

  expect(modifier?.description).toBe("Toggled by JS\n  while the ring's growth animation runs.");
  expect(modifier?.interaction).toBe(true);
});

test("multi-line tag descriptions: @part with wrapped description", () => {
  const src = [
    "/**",
    " * @component widget",
    ' * @part [data-slot="content"] — The main content area.',
    " *   Supports nested components and complex layouts.",
    " */",
    ".widget {}",
    ".widget [data-slot='content'] {}",
  ].join("\n");
  const [widget] = parseCssDocs(src);
  const part = widget.parts.find((p) => p.name === "data-slot");

  expect(part?.description).toBe(
    "The main content area.\n  Supports nested components and complex layouts.",
  );
});

test("multi-line tag descriptions: @property with wrapped description", () => {
  const src = [
    "/**",
    " * @component x-banner",
    ' * @property --banner-bg {@syntax "<color>"} — Background color for the banner.',
    " *   Accepts any valid CSS color value.",
    " */",
    ".x-banner {}",
  ].join("\n");
  const [banner] = parseCssDocs(src);
  const prop = banner.cssPropertiesDeclared.find((p) => p.name === "--banner-bg");

  expect(prop?.description).toBe(
    "Background color for the banner.\n  Accepts any valid CSS color value.",
  );
});

test("multi-line tag descriptions: @cssstate with wrapped description", () => {
  const src = [
    "/**",
    " * @component button",
    " * @cssstate :disabled — The button is disabled and",
    " *   cannot be interacted with.",
    " */",
    ".button {}",
    ".button:disabled {}",
  ].join("\n");
  const [button] = parseCssDocs(src);
  const state = button.states.find((s) => s.name === "disabled");

  expect(state?.description).toBe("The button is disabled and\n  cannot be interacted with.");
});

test("multi-line tag descriptions: @csspart with wrapped description", () => {
  const src = [
    "/**",
    " * @component x-widget",
    " * @csspart handle — The drag handle, exposing the full",
    " *   surface area for user interaction.",
    " */",
    ".x-widget::part(handle) {}",
  ].join("\n");
  const [widget] = parseCssDocs(src);
  const part = widget.shadowParts.find((p) => p.name === "handle");

  expect(part?.description).toBe(
    "The drag handle, exposing the full\n  surface area for user interaction.",
  );
});

test("multi-line tag descriptions: preserve Markdown list structure in @remarks", () => {
  const src = [
    "/**",
    " * @component wrapper",
    " * @remarks",
    " * ✅ Use when:",
    " * - Building a full product page",
    " * - The page uses GlobalNav",
    " */",
    ".wrapper {}",
  ].join("\n");
  const [wrapper] = parseCssDocs(src);

  expect(wrapper.remarks).toBe(
    "✅ Use when:\n- Building a full product page\n- The page uses GlobalNav",
  );
});

test("multi-line accessibility remarks preserve Markdown paragraph structure", () => {
  const src = [
    "/**",
    " * @component button",
    " * @remarks a11y -",
    " * Map this element to a button role.",
    " *",
    " * - Use aria-label for icon-only buttons.",
    " * - Ensure sufficient color contrast.",
    " */",
    ".button {}",
  ].join("\n");
  const [button] = parseCssDocs(src);
  const accessibility = button.prose?.find((body) => body.remarkKind === "a11y")?.text;

  expect(accessibility).toContain("\n- Use aria-label");
  expect(accessibility).toContain("\n- Ensure sufficient");
});

test("multi-line tag descriptions: preserve authored indentation in continuation lines", () => {
  const src = [
    "/**",
    " * @component button",
    " * @modifier -large — Makes the button large.",
    " *            Great for call-to-action sections.",
    " */",
    ".button {}",
    ".button.-large {}",
  ].join("\n");
  const [button] = parseCssDocs(src);
  const mod = button.modifiers.find((m) => m.name === "-large");

  expect(mod?.description).toBe(
    "Makes the button large.\n           Great for call-to-action sections.",
  );
});

test("multi-line tag descriptions: single-line tags remain unchanged", () => {
  const src = [
    "/**",
    " * @component simple-widget",
    " * @modifier -compact — A single-line description with no wrapping.",
    " * @part .header — Also a single line.",
    " */",
    ".simple-widget {}",
    ".simple-widget.-compact {}",
    ".simple-widget .header {}",
  ].join("\n");
  const [widget] = parseCssDocs(src);
  const modifier = widget.modifiers.find((m) => m.name === "-compact");

  expect(modifier?.description).toBe("A single-line description with no wrapping.");

  const part = widget.parts.find((p) => p.name === "header");

  expect(part?.description).toBe("Also a single line.");
});

test("multi-line tag descriptions: preserve blank continuation lines", () => {
  const src = [
    "/**",
    " * @component test-widget - This is a summary.",
    " * ",
    " * @modifier -test — First line.",
    " *   ",
    " *   Second line.",
    " */",
    ".test-widget {}",
    ".test-widget.-test {}",
  ].join("\n");
  const [widget] = parseCssDocs(src);
  const mod = widget.modifiers.find((m) => m.name === "-test");

  expect(mod?.description).toBe("First line.\n  \n  Second line.");
});

test("multi-line tag descriptions: numbered and header structures are preserved", () => {
  const src = [
    "/**",
    " * @component steps",
    " * @remarks",
    " * Follow these steps:",
    " * 1. Click the button",
    " * 2. Wait for confirmation",
    " * 3. Proceed to the next page",
    " */",
    ".steps {}",
  ].join("\n");
  const [steps] = parseCssDocs(src);

  expect(steps.remarks).toContain("1. Click");
  expect(steps.remarks).toContain("2. Wait");
  expect(steps.remarks).toContain("3. Proceed");
});

test("multi-line descriptions preserve heading prefixes only with one to six hashes and whitespace", () => {
  const remarks = (heading: string) =>
    parseDocComment(`/**\n * @remarks Intro\n * ${heading}\n * More text\n */`).remarks;

  expect(remarks("# Title")).toBe("Intro\n# Title\nMore text");
  expect(remarks("###### Title")).toBe("Intro\n###### Title\nMore text");
  expect(remarks("####### Title")).toBe("Intro\n####### Title\nMore text");
  expect(remarks("#Title")).toBe("Intro\n#Title\nMore text");
});

test("multi-line descriptions preserve authored Markdown structure", () => {
  const remarks = (body: string) =>
    parseDocComment(`/**\n * @remarks Intro\n * ${body}\n * Tail\n */`).remarks;
  for (const marker of ["- ", "* ", "+ ", "> ", "12.\t", "Version 1. "]) {
    expect(remarks(`${marker}item`)).toBe(`Intro\n${marker}item\nTail`);
  }

  expect(remarks("1) item")).toBe("Intro\n1) item\nTail");
});
