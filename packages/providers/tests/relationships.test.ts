import { createIndex, indexFromEntries } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { lintModel, resolveRuleSeverities } from "../src/index.ts";

const component = (
  name: string,
  {
    description,
    kind = "component",
    selector = name,
    tags = [],
  }: {
    description?: string;
    kind?: "component" | "utility";
    selector?: string;
    tags?: readonly string[];
  } = {},
) =>
  [
    `/** @${kind} ${name}${description ? ` - ${description}` : ""}`,
    ...tags.map((tag) => ` * ${tag}`),
    " */",
    `.${selector} {}`,
  ].join("\n");

const stylesheet = (...rules: string[]) => rules.join("\n");

const lintCss = (css: string) => lintModel(createIndex(css));

const lintWithRequiredReciprocity = (css: string) =>
  lintModel(
    createIndex(css),
    resolveRuleSeverities({ "missing-membership-reciprocity": "error" }),
    undefined,
    undefined,
    undefined,
    { membership: { reciprocity: "require" } },
  );

const lintWithReferenceLookup = (
  index: Parameters<typeof lintModel>[0],
  lookup: Parameters<typeof lintModel>[7],
) => lintModel(index, undefined, undefined, undefined, undefined, undefined, undefined, lookup);

test("resolves qualified membership references with descriptions", () => {
  const index = createIndex(
    stylesheet(
      component("parent", { tags: ["@member component:parent.child - The child."] }),
      component("parent.child", {
        selector: "child",
        tags: ["@memberOf component:parent - The parent."],
      }),
    ),
  );
  const diagnostics = lintModel(index);

  expect(diagnostics.filter(({ tag }) => tag === "member" || tag === "memberOf")).toEqual([]);
});

test("defers unresolved membership diagnostics for incomplete scopes", () => {
  const index = createIndex(component("child", { tags: ["@memberOf component:parent - Parent."] }));
  const diagnostics = lintModel(
    index,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    {
      workspace: { complete: false, sources: [{ index }] },
    },
  );

  expect(diagnostics.filter(({ tag }) => tag === "memberOf")).toEqual([]);
});

test("defers membership diagnostics when a shared entry occurs in multiple sources", () => {
  const index = createIndex(
    stylesheet(
      component("parent"),
      component("child", { tags: ["@memberOf parent {@restricted}"] }),
    ),
  );
  const first = indexFromEntries(index.entries);
  const second = indexFromEntries(index.entries);
  const diagnostics = lintModel(
    index,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    {
      workspace: {
        complete: true,
        sources: [
          { index: first, sourceKey: "a.css" },
          { index: second, sourceKey: "b.css" },
        ],
      },
    },
  );

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("restricted-member-outside-structure");
});

test.each(["@member one,", "@member component:one#part(.x)", "@memberOf one, two"])(
  "reports malformed membership header %s",
  (header) => {
    const index = createIndex(component("parent", { tags: [header] }));

    expect(lintModel(index)).toContainEqual(
      expect.objectContaining({ rule: "malformed-tag-header" }),
    );
  },
);

test("structure-unknown-selector accepts a sibling component as a child, still flags unknowns", () => {
  const css = stylesheet(
    [
      "/**",
      " * @component alert - An alert.",
      " * @slot — The message.",
      " * @structure",
      " * .alert {",
      " *   slot {}",
      " *   .close-button {}",
      " *   .bogus {}",
      " * }",
      " */",
      ".alert {}",
    ].join("\n"),
    component("close-button", { description: "A dismiss control." }),
  );
  const structureWarnings = lintCss(css).filter((d) => d.rule === "structure-unknown-selector");

  // `.close-button` is a documented sibling component → not flagged; `slot` is ignored; `.bogus` flags.
  expect(structureWarnings).toHaveLength(1);
  expect(structureWarnings[0].message).toContain(".bogus");
});

test(":is() co-location is accepted when the class resolves to a sibling component", () => {
  const css = stylesheet(
    [
      "/**",
      " * @component shell - A shell.",
      " * @part .tabs-list — The tab row.",
      " * @structure",
      " * .shell {",
      " *   .tabs-list:optional:is(.pfx-card) {}",
      " * }",
      " */",
      ".shell {}",
    ].join("\n"),
    component("pfx-card", { description: "A card." }),
  );
  const rules = lintCss(css).map((d) => d.rule);

  expect(rules).not.toContain("structure-unknown-selector");
  expect(rules).not.toContain("reference-not-found");
});

test.each([
  {
    title: "the class has no matching component",
    selector: ".tabs-list:optional:is(.unknown-card)",
    extra: [],
    message: "unknown-card",
  },
  {
    title: "the class is a utility, not a component",
    selector: ".tabs-list:is(.pfx-layout)",
    extra: [component("pfx-layout", { kind: "utility", description: "A utility." })],
    message: "isn't documented as a component",
  },
])(":is() co-location emits reference-not-found when $title", ({ selector, extra, message }) => {
  const css = [
    "/**",
    " * @component shell - A shell.",
    " * @structure",
    " * .shell {",
    ` *   ${selector} {}`,
    " * }",
    " */",
    ".shell {}",
    ...extra,
  ].join("\n");
  const diagnostics = lintCss(css);
  const unknowns = diagnostics.filter(
    (d) => d.rule === "reference-not-found" && d.tag === "structure",
  );

  expect(unknowns).toHaveLength(1);
  expect(unknowns[0].message).toContain(message);
});

test("reference-not-found flags a @memberOf naming a record that isn't documented", () => {
  const css = component("table-cell", {
    description: "A table cell.",
    tags: ["@memberOf ghost-table"],
  });
  const diagnostics = lintCss(css);

  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "reference-not-found", tag: "memberOf" }),
  );
});

test.each([
  {
    title: "reference-not-found flags a @member list naming a record that isn't documented",
    members: ["@member tab, ghost-panel"],
  },
  {
    title: "reference-not-found also validates repeatable @member declarations",
    members: ["@member tab", "@member ghost-panel {@restricted}"],
  },
])("$title", ({ members }) => {
  const css = stylesheet(
    component("tabs", { description: "Tabs.", tags: members }),
    component("tab", { description: "A tab." }),
  );
  const diagnostics = lintCss(css);
  const unknowns = diagnostics.filter((d) => d.rule === "reference-not-found");

  expect(unknowns.map((d) => d.tag)).toEqual(["member"]);
  expect(unknowns).toHaveLength(1);
  expect(unknowns[0].message).toContain("ghost-panel");
});

test("reference-not-found doesn't fire when every declared member is documented", () => {
  const css = stylesheet(
    component("tabs", { description: "Tabs.", tags: ["@member tab, panel"] }),
    component("tab", { description: "A tab." }),
    component("panel", { description: "A panel." }),
  );
  const diagnostics = lintCss(css);

  expect(diagnostics.map((d) => d.rule)).not.toContain("reference-not-found");
});

test("ambiguous-reference flags unqualified relationships with duplicate record targets", () => {
  const css = stylesheet(
    component("root", {
      description: "Root.",
      tags: [
        "@member duplicate",
        "@affects modifier(.-layout) -> duplicate#pseudo-element(::before) — Changes layout.",
      ],
    }),
    ".root.-layout {}",
    component("child", { description: "Child.", tags: ["@memberOf duplicate"] }),
    component("duplicate", { description: "First.", selector: "one-duplicate" }),
    component("duplicate", { description: "Second.", selector: "two-duplicate" }),
  );
  const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" })).filter(
    ({ rule }) => rule === "ambiguous-reference",
  );

  expect(
    diagnostics
      .map(({ tag }) => tag)
      .toSorted((left, right) => (left ?? "").localeCompare(right ?? "")),
  ).toEqual(["affects", "member", "memberOf"]);
  expect(
    diagnostics
      .filter(({ tag }) => tag !== "affects")
      .every(({ message }) => message.includes("2 documented records")),
  ).toBe(true);
});

test.each([
  ["reference-not-found", "the @memberOf parent is documented"],
  ["restricted-member-outside-structure", "the @memberOf is unrestricted"],
])("%s doesn't fire when %s", (rule) => {
  const css = stylesheet(
    component("table", { description: "A data table." }),
    component("table-cell", {
      description: "A table cell.",
      tags: ["@memberOf table"],
    }),
  );
  const diagnostics = lintCss(css);

  expect(diagnostics.map((d) => d.rule)).not.toContain(rule);
});

test("@structure @member shorthand resolves to a component record reference", () => {
  const css = stylesheet(
    component("foo", {
      description: "Parent.",
      tags: ["@structure", ".foo {", "  @member bar {}", "}"],
    }),
    component("foo.bar", { description: "Child.", selector: "bar" }),
  );

  const diagnostics = lintCss(css);
  const structureUnknown = diagnostics.filter(
    (d) => d.rule === "reference-not-found" && d.tag === "structure",
  );

  expect(structureUnknown).toHaveLength(0);
});

test.each([
  {
    title:
      "restricted-member-outside-structure flags a restricted member absent from its parent structure",
    structure: [],
    expected: true,
  },
  {
    title:
      "restricted-member-outside-structure doesn't fire when the parent's structure references the member",
    structure: ["@structure", ".side-nav-bar {", "  .side-nav-bar-item:one-or-more {}", "}"],
    expected: false,
  },
])("$title", ({ structure, expected }) => {
  const css = stylesheet(
    component("side-nav-bar", {
      description: "A side navigation rail.",
      tags: structure,
    }),
    component("side-nav-bar-item", {
      description: "A side nav item.",
      tags: ["@memberOf side-nav-bar {@restricted}"],
    }),
  );
  const diagnostics = lintCss(css);

  expect(diagnostics.some((d) => d.rule === "restricted-member-outside-structure")).toBe(expected);
});

test("conflicting child claims do not appear as a missing reciprocal claim", () => {
  const css = stylesheet(
    component("tabs", { tags: ["@member tab {@restricted}"] }),
    component("other"),
    component("tab", {
      tags: ["@memberOf tabs", "@memberOf other {@restricted}"],
    }),
  );
  const diagnostics = lintWithRequiredReciprocity(css);

  expect(diagnostics.map(({ rule }) => rule)).toContain("duplicate-singleton-tag");
  expect(diagnostics.map(({ rule }) => rule)).not.toContain("missing-membership-reciprocity");
  expect(diagnostics.map(({ rule }) => rule)).not.toContain("restricted-member-outside-structure");
});

test("missing-membership-reciprocity flags a parent @member without a child @memberOf", () => {
  const css = stylesheet(
    component("tabs", {
      description: "Tabs.",
      tags: ["@member tab {@restricted}", "@structure", ".tabs {", "  @component tab {}", "}"],
    }),
    component("tab", { description: "Tab." }),
  );

  const diagnostics = lintWithRequiredReciprocity(css);

  expect(diagnostics.map((d) => d.rule)).toContain("missing-membership-reciprocity");
  expect(
    diagnostics.some(
      (d) =>
        d.rule === "missing-membership-reciprocity" &&
        d.message.includes("@member \"tab\" isn't reflected by the child's @memberOf declaration"),
    ),
  ).toBe(true);
});

test("restricted-member-outside-structure doesn't fire when both sides agree and structure references it", () => {
  const css = stylesheet(
    component("tabs", {
      description: "Tabs.",
      tags: ["@member tab {@restricted}", "@structure", ".tabs {", "  @component tab {}", "}"],
    }),
    component("tab", {
      description: "Tab.",
      tags: ["@memberOf tabs {@restricted}"],
    }),
  );

  const diagnostics = lintCss(css);

  expect(diagnostics.map((d) => d.rule)).not.toContain("restricted-member-outside-structure");
});

test("relationship-conflict reports competing parent-side membership claims once", () => {
  const css = stylesheet(
    component("alpha", { tags: ["@member tab"] }),
    component("beta", { tags: ["@member tab"] }),
    component("tab", { tags: ["@memberOf beta"] }),
  );
  const diagnostics = lintCss(css).filter(
    (diagnostic) => diagnostic.rule === "relationship-conflict",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({ tag: "member" });
  expect(diagnostics[0]?.message).toContain("alpha, beta");
});

test.each([
  ["unresolved", false],
  ["prefer-child", false],
  ["prefer-unique-parent", true],
] as const)(
  "membership conflict policy %s keeps diagnostics tied to the selected pair",
  (conflicts, restricted) => {
    const index = createIndex(`/** @component tabs
 * @member tab {@restricted}
 */ .tabs {}
/** @component modal */ .modal {}
/** @component tab
 * @memberOf modal
 */ .tab {}`);
    const diagnostics = lintModel(index, undefined, undefined, undefined, undefined, {
      membership: { conflicts, reciprocity: "require" },
    });

    expect(diagnostics.filter(({ rule }) => rule === "relationship-conflict")).toHaveLength(1);
    expect(diagnostics.some(({ rule }) => rule === "restricted-member-outside-structure")).toBe(
      restricted,
    );
    expect(diagnostics.some(({ rule }) => rule === "restriction-mismatch")).toBe(false);
  },
);

test.each([
  {
    title: "restriction-mismatch keeps a one-sided restriction effective",
    childTags: ["@memberOf tabs"],
    expected: [
      { rule: "restriction-mismatch", tag: "member" },
      { rule: "restricted-member-outside-structure" },
    ],
  },
  {
    title: "restricted-member-outside-structure also checks a parent-only restricted claim",
    childTags: [],
    expected: [{ rule: "restricted-member-outside-structure", tag: "member" }],
  },
])("$title", ({ childTags, expected }) => {
  const css = stylesheet(
    component("tabs", { tags: ["@member tab {@restricted}"] }),
    component("tab", { tags: childTags }),
  );
  const diagnostics = lintCss(css);

  for (const expectation of expected) {
    expect(diagnostics).toContainEqual(expect.objectContaining(expectation));
  }
});

test.each(["warn", "off"] as const)(
  "restriction remains effective when mismatch diagnostics are %s",
  (severity) => {
    const index = createIndex(`/** @component tabs
 * @member tab {@restricted}
 */ .tabs {}
/** @component tab
 * @memberOf tabs
 */ .tab {}`);
    const diagnostics = lintModel(
      index,
      resolveRuleSeverities({ "restriction-mismatch": severity }),
    );

    expect(diagnostics.some(({ rule }) => rule === "restriction-mismatch")).toBe(
      severity === "warn",
    );
    expect(diagnostics.some(({ rule }) => rule === "restricted-member-outside-structure")).toBe(
      true,
    );
  },
);

test("repeated parent claims produce one diagnostic with their combined restriction", () => {
  const css = `/** @component tabs
 * @member tab
 * @member tab {@restricted}
 */ .tabs {}
/** @component tab
 * @memberOf tabs
 */ .tab {}`;
  const diagnostics = lintCss(css);

  expect(diagnostics.filter(({ rule }) => rule === "restriction-mismatch")).toHaveLength(1);
  expect(diagnostics.map(({ rule }) => rule)).toContain("restricted-member-outside-structure");
});

test("membership reciprocity infer suppresses missing reciprocal diagnostics", () => {
  const css = stylesheet(component("tabs", { tags: ["@member tab"] }), component("tab"));
  const inferred = lintModel(
    createIndex(css),
    resolveRuleSeverities({ "missing-membership-reciprocity": "error" }),
    undefined,
    undefined,
    undefined,
    undefined,
  );

  expect(inferred.map((diagnostic) => diagnostic.rule)).not.toContain(
    "missing-membership-reciprocity",
  );

  const required = lintWithRequiredReciprocity(css);

  expect(required.map((diagnostic) => diagnostic.rule)).toContain("missing-membership-reciprocity");
});

test.each([
  {
    title: "missing-membership-reciprocity reports a child-only claim when enabled",
    parentTags: [],
    childTags: ["@memberOf tabs"],
    tag: "memberOf",
  },
  {
    title: "missing-membership-reciprocity reports a parent-only claim when enabled",
    parentTags: ["@member tab"],
    childTags: [],
    tag: "member",
  },
])("$title", ({ parentTags, childTags, tag }) => {
  const css = stylesheet(
    component("tabs", { tags: parentTags }),
    component("tab", { tags: childTags }),
  );
  const diagnostics = lintWithRequiredReciprocity(css);

  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "missing-membership-reciprocity", tag }),
  );
});

test("reference-not-found flags an @affects target that isn't a documented record", () => {
  const css = [
    "/**",
    " * @component table - A data table.",
    " * @affects modifier(.-layout-stacked) -> ghost-cell#pseudo-element(::before) — Adds a label.",
    " */",
    ".table {}",
    ".table.-layout-stacked {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" }));

  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "reference-not-found", tag: "affects" }),
  );
});

test("reference-not-found doesn't fire when the @affects target is documented", () => {
  const css = [
    "/**",
    " * @component table - A data table.",
    " * @affects modifier(.-layout-stacked) -> table-cell#pseudo-element(::before) — Adds a label.",
    " */",
    ".table {}",
    ".table.-layout-stacked {}",
    "/**",
    " * @component table-cell - A table cell.",
    " */",
    ".table-cell::before {}",
  ].join("\n");
  const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" }));

  expect(diagnostics.map((d) => d.rule)).not.toContain("reference-not-found");
});

test.each([
  {
    kind: "pseudo",
    css: `/** @component table
 * @affects modifier(.table--wide) -> cell#pseudo-element(body::before) - Effect.
 * @affects modifier(.table--wide) -> cell#pseudo-element(.cell__body::after) - Missing.
 */
.table {}
.table--wide {}
/** @component cell
 * @part .cell__body {@as body} - Body.
 */
.cell {}
.cell__body::before {}`,
  },
  {
    kind: "state",
    css: `/** @component table
 * @affects modifier(.table--wide) -> cell#state(body:disabled) - Effect.
 * @affects modifier(.table--wide) -> cell#state(.cell__body:checked) - Missing.
 */
.table {}
.table--wide {}
/** @component cell
 * @part .cell__body {@as body} - Body.
 */
.cell:disabled {}
.cell__body:disabled {}`,
  },
])("@affects resolves part-owned $kind targets by owner and CSS selector", ({ css }) => {
  const diagnostics = lintCss(css).filter((diagnostic) => diagnostic.tag === "affects");

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({ rule: "reference-not-found" });
  expect(diagnostics[0].span?.start.line).toBe(3);
});

test("@affects resolves part-owned modifier targets without choosing ambiguous owners", () => {
  const index = createIndex(
    `/** @component table
 * @affects modifier(.-wide) -> cell#modifier(body.-compact) - Effect.
 * @affects modifier(.-wide) -> cell#modifier(label.-compact) - Effect.
 * @affects modifier(.-wide) -> cell#modifier(.-compact) - Ambiguous.
 * @affects modifier(.-wide) -> cell#modifier(body.-missing) - Missing.
 */ .table {}
.table.-wide {}
/** @component cell
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 */ .cell {}
.cell .body.-compact {}
.cell .label.-compact {}`,
    { modifierConvention: "rscss" },
  );
  const diagnostics = lintModel(index).filter((diagnostic) => diagnostic.tag === "affects");

  expect(diagnostics.map(({ rule }) => rule)).toEqual(["ambiguous-surface", "reference-not-found"]);
  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([4, 5]);
});

test("@affects validates CSS-backed part modifier sources", () => {
  const index = createIndex(`/** @component card
 * @modifier .card__body--compact {@as condensed} - Compact body.
 * @affects modifier(.card__body--compact) -> card - Changes the card.
 * @affects modifier(.card__body--missing) -> card - Missing modifier.
 */
.card {}
.card__body {}
.card__body--compact {}`);
  const diagnostics = lintModel(index).filter((diagnostic) => diagnostic.tag === "affects");

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({ rule: "surface-not-found" });
  expect(diagnostics[0].span?.start.line).toBe(4);
});

test("@affects reports a modifier source shared by multiple owners as ambiguous", () => {
  const index = createIndex(`/** @component card
 * @affects modifier(.card__body--compact) -> card - Changes the card.
 */
.card {}
.card__body--compact {}`);
  const part = index.entries[0].parts[0];
  index.entries[0].parts.push({ name: "other", modifiers: structuredClone(part.modifiers) });

  const diagnostics = lintModel(index).filter((diagnostic) => diagnostic.tag === "affects");

  expect(diagnostics.map(({ rule }) => rule)).toEqual(["ambiguous-surface"]);
});

test("@affects validates each authored target and retains its source line", () => {
  const css = `/** @component table
 * @affects modifier(.table--stacked) -> cell#pseudo-element(::before), cell#pseudo-element(::after), missing, provider(remote)::component:missing - Effects.
 * @affects modifier(.missing) -> cell - Missing source.
 * @affects modifier(.table--stacked) -> invalid#unknown(x) - Invalid target.
 */
.table {}
.table--stacked {}
/** @component cell */
.cell::before {}`;
  const diagnostics = lintCss(css).filter((item) => item.tag === "affects");

  expect(diagnostics.map(({ rule }) => rule)).toEqual([
    "reference-not-found",
    "reference-not-found",
    "surface-not-found",
    "malformed-tag-header",
  ]);
  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([2, 2, 3, 4]);
  expect(diagnostics.some(({ message }) => message.includes("provider(remote)"))).toBe(false);
});

test("@affects respects workspace and provider scope completeness", () => {
  const index = createIndex(`/** @component card
 * @affects modifier(.card--wide) -> missing, provider(ready)::component:remote#slot(label), provider(ready)::component:absent, provider(failed)::component:absent - Effects.
 */
.card {}
.card--wide {}`);
  const remote = createIndex(`/** @component remote
 * @slot label - Label.
 */
.remote {}`);
  const lookup = {
    workspace: { complete: false, sources: [{ index }] },
    providers: new Map([
      ["ready", { complete: true, sources: [{ index: remote }] }],
      ["failed", { complete: false, sources: [{ index: remote }] }],
    ]),
  };
  const diagnostics = lintWithReferenceLookup(index, lookup).filter(
    (item) => item.tag === "affects",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({ rule: "reference-not-found" });
  expect(diagnostics[0].message).toContain("provider(ready)::component:absent");
});

test("reports unconfigured providers while deferring failed provider scopes", () => {
  const index = createIndex(`/** @component card
 * @extends provider(missing)::component:base
 * @member provider(missing)::component:child
 * @memberOf provider(missing)::component:parent
 * @affects modifier(.card--wide) -> provider(missing)::component:other, provider(failed)::component:other - Effects.
 */
.card {}
.card--wide {}`);
  const lookup = {
    workspace: { complete: true, sources: [{ index }] },
    providers: new Map([["failed", { complete: false, sources: [] }]]),
  };
  const diagnostics = lintWithReferenceLookup(index, lookup).filter(
    ({ rule }) => rule === "reference-not-found",
  );

  expect(diagnostics.map(({ tag }) => tag)).toEqual(["extends", "memberOf", "member", "affects"]);

  for (const diagnostic of diagnostics) {
    expect(diagnostic.message).toContain('provider "missing"');
  }
});

test("@affects defers member diagnostics when supplied occurrence completeness is unknown", () => {
  const index = createIndex(`/** @component card
 * @affects modifier(.card--wide) -> card#slot(missing) - Effect.
 */
.card {}
.card--wide {}`);
  const lookup = {
    workspace: {
      complete: true,
      sources: [{ index, namedMemberOccurrences: new Map([[index.records[0], []]]) }],
    },
  };
  const diagnostics = lintWithReferenceLookup(index, lookup).filter(
    (item) => item.tag === "affects",
  );

  expect(diagnostics).toEqual([]);
});

test.each([
  {
    name: "resolves CSS-backed wrapper targets and reports missing ones",
    css: `/** @component card
 * @affects modifier(.card--wide) -> card#wrapper([data-slot=body]), card#wrapper(.missing) - Changes layout.
 * @wrapper [data-slot="body"] {@as content} - Body.
 * @structure
 * .card { [data-slot=body] {} }
 */
.card {}
.card--wide {}
.card [data-slot=body] {}`,
    rules: ["reference-not-found"],
    message: "wrapper(.missing)",
  },
  {
    name: "validates wrapper subjects, reports ambiguity, and defers unavailable structures",
    css: `/** @component card
 * @affects modifier(.card--wide) -> card#wrapper(.body), other#wrapper(.missing), other#wrapper(.a, .b) - Changes layout.
 * @structure
 * .card { .body {} .body {} }
 */
.card {}
.card--wide {}
.card .body {}
/** @component other */
.other {}`,
    rules: ["ambiguous-surface", "invalid-surface-subject"],
    message: "wrapper(.body)",
  },
])("@affects $name", ({ css, rules, message }) => {
  const diagnostics = lintCss(css).filter((item) => item.tag === "affects");

  expect(diagnostics.map(({ rule }) => rule)).toEqual(rules);
  expect(diagnostics[0].message).toContain(message);
});

test("@affects defers wrapper lookup when CSS selector evidence is unavailable", () => {
  const css = `/** @component card
 * @affects modifier(.card--wide) -> card#wrapper(.body) - Changes layout.
 * @structure
 * .card { .body {} }
 */
.card {}
.card--wide {}
.card .body {}`;
  const localIndex = createIndex(css);
  localIndex.records[0].selectorSources = [".card :is("];
  const diagnostics = lintModel(localIndex).filter((item) => item.tag === "affects");

  expect(diagnostics).toEqual([]);
});

test.each([
  {
    title: "the target record defines it",
    target: ".table-row.-hover { background: var(--highlight); }",
  },
  { title: "neither record defines it", target: ".table-row {}" },
])(
  "surface-not-found: an @affects modifier needs CSS backing in its own record when $title",
  ({ target }) => {
    const css = [
      "/**",
      " * @component table - A data table.",
      " * @affects modifier(.-hover) -> table-row — Highlights rows on hover.",
      " */",
      ".table {}",
      "/**",
      " * @component table-row - A table row.",
      " */",
      target,
    ].join("\n");
    const diagnostics = lintModel(createIndex(css, { modifierConvention: "rscss" }));

    expect(diagnostics).toContainEqual(
      expect.objectContaining({ rule: "surface-not-found", tag: "affects" }),
    );
  },
);

test("duplicate record ids flag same-kind as error and cross-kind as warning", () => {
  const css = [
    "/**",
    " * @component badge - A badge.",
    " */",
    ".badge {}",
    "/**",
    " * @component badge - Another badge record.",
    " */",
    ".badge-alt {}",
    "/**",
    " * @utility badge - A badge utility.",
    " */",
    ".badge-layout {}",
  ].join("\n");

  const diagnostics = lintCss(css);
  const sameKind = diagnostics.filter((d) => d.rule === "duplicate-record-id");
  const crossKind = diagnostics.filter((d) => d.rule === "duplicate-record-id-cross-kind");

  expect(sameKind.length).toBeGreaterThan(0);
  expect(crossKind.length).toBeGreaterThan(0);
  expect(sameKind.every((d) => d.severity === "error")).toBe(true);
  expect(crossKind.every((d) => d.severity === "warning")).toBe(true);
});

test.each([
  {
    name: "structure record refs flag unknown and ambiguous records",
    references: [" *   @ghost {}", " *   @badge {}"],
    reportsErrors: true,
  },
  {
    name: "typed structure record refs resolve by kind",
    references: [" *   @component badge {}"],
    reportsErrors: false,
  },
])("$name", ({ references, reportsErrors }) => {
  const css = [
    "/**",
    " * @component shell - Container.",
    " * @structure",
    " * .shell {",
    ...references,
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @component badge - A badge.",
    " */",
    ".badge {}",
    "/**",
    " * @utility badge - Badge utility.",
    " */",
    ".badge-layout {}",
  ].join("\n");

  const diagnostics = new Set(
    lintModel(
      createIndex(css),
      resolveRuleSeverities({ "duplicate-record-id-cross-kind": "off" }),
    ).map((d) => d.rule),
  );

  expect(diagnostics.has("reference-not-found")).toBe(reportsErrors);
  expect(diagnostics.has("ambiguous-reference")).toBe(reportsErrors);
});

test("typed structure refs flag mismatched kinds", () => {
  const css = [
    "/**",
    " * @component shell - Container.",
    " * @structure",
    " * .shell {",
    " *   @component frame {}",
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @utility frame - A frame utility.",
    " */",
    ".frame {}",
  ].join("\n");
  const diagnostics = lintCss(css).filter(
    (d) => d.rule === "reference-not-found" && d.tag === "structure",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].message).toContain("isn't documented as kind");
});

test("custom-media-style structure refs parse and resolve typed record references", () => {
  const css = [
    "/**",
    " * @component shell - Container.",
    " * @structure",
    " * .shell {",
    " *   @component nav (--top-nav) {}",
    " * }",
    " */",
    ".shell {}",
    "/**",
    " * @component nav - Top nav.",
    " */",
    ".nav {}",
  ].join("\n");

  const diagnostics = lintCss(css).map((d) => d.rule);

  expect(diagnostics).not.toContain("reference-not-found");
  expect(diagnostics).not.toContain("ambiguous-reference");
});
