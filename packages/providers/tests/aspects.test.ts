import { CssDocConfiguration } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  customProperty,
  elementUsage,
  func,
  hoverForClass,
  lintModel,
  partUsage,
  record,
  releaseStageCompletions,
  resolveRuleSeverities,
  selectorDefines,
  stateUsage,
} from "../src/index.ts";

test("hovers escape authored HTML while preserving trusted markup and Markdown code", () => {
  const image = '<img src="https://example.test/p.png">';
  const index = createIndex(`/** @component card - Summary ${image} \`<inline>\`.
 * @remarks - Remarks ${image}.
 * @remarks a11y - Accessibility ${image}.
 * @remarks todo - Todo ${image}.
 * @modifier card--busy - Modifier ${image}.
 * @property --size - Property ${image}.
 * @function --scale - Function ${image}.
 * @example - \`\`\`html
 * <button>Example</button>
 * \`\`\`
 */
.card { --size: 4px; }
.card--busy {}
@property --size { syntax: "<length>"; inherits: false; initial-value: 2px; }
@function --scale(--value) returns <length> { result: var(--value); }
`);
  const full = hoverForClass("card", "card", index, "full")?.contents;
  const compact = hoverForClass("card", "card", index, "compact")?.contents;
  for (const hover of [
    full,
    compact,
    hoverForClass("card", "card--busy", index)?.contents,
    customProperty.hover("--size", index)?.contents,
    func.hover("--scale", index)?.contents,
  ]) {
    expect(hover).toContain("&lt;img");
    expect(hover).not.toContain("<img");
  }
  expect(full).toContain('<code style="color:var(--vscode-symbolIcon-classForeground);">');
  expect(full).toContain("`<inline>`");
  expect(full).toContain("<button>Example</button>");
  expect(record.completions(index)[0].documentation).toContain("&lt;img");
  expect(customProperty.completions(index)[0].documentation).toContain("&lt;img");
  expect(func.completions(index)[0].documentation).toContain("&lt;img");
});

test("record hovers render missing prose references as labels", () => {
  const index = createIndex("/** @component button - See {@link elsewhere}. */ .button {}");

  const hover = hoverForClass("button", "button", index)?.contents;

  expect(hover).toContain("See elsewhere.");
  expect(hover).not.toContain("{@link");
});

test("reports unknown and removed release stages while accepting configured stages", () => {
  const configuration = new CssDocConfiguration();
  configuration.addReleaseStages(["preview"]);
  configuration.removeReleaseStages(["experimental"]);
  const configuredIndex = createIndex(
    "/** @component preview-card - Preview.\n * @stage preview\n */\n.preview-card {}",
    { configuration },
  );
  const unknownIndex = createIndex(
    "/** @component future-card - Future.\n * @stage future\n */\n.future-card {}",
    { configuration },
  );
  const removedIndex = createIndex(
    "/** @component old-card - Old.\n * @stage experimental\n */\n.old-card {}",
    { configuration },
  );

  expect(
    lintModel(configuredIndex).filter((item) => item.rule === "unknown-release-stage"),
  ).toEqual([]);
  expect(
    lintModel(unknownIndex).filter((item) => item.rule === "unknown-release-stage"),
  ).toMatchObject([
    {
      rule: "unknown-release-stage",
      message: 'Release stage "future" isn\'t configured.',
    },
  ]);
  expect(
    lintModel(removedIndex).filter((item) => item.rule === "unknown-release-stage"),
  ).toMatchObject([{ rule: "unknown-release-stage" }]);
});

test("suggests the configured release-stage vocabulary", () => {
  const configuration = new CssDocConfiguration();
  configuration.addReleaseStages(["preview"]);
  configuration.removeReleaseStages(["experimental"]);

  expect(releaseStageCompletions(configuration).map((item) => item.label)).toEqual([
    "alpha",
    "beta",
    "stable",
    "preview",
  ]);
});

test.each([
  ['[class~="button--busy"]', ".button--busy", true],
  ['[class="button--busy"]', ".button--busy", true],
  ['[class*="--busy"]', ".button--busy", true],
  ['[class$="busy"]', ".button--busy", true],
  ['[class^="button"]', ".button--busy", false],
  ['[class*="--busy"]', ".button--icon-*", false],
  ['[class*="--icon-"]', ".button--icon-*", true],
  ['[class$="icon-"]', ".button--icon-*", true],
  ['[class~="button--icon-search"]', ".button--icon-*", true],
  ["[class~='button--busy']", ".button--busy", true],
  ["[class~=button--busy]", ".button--busy", true],
  ['[class=""]', ".button--busy", false],
  ['[class*="button--icon-search"]', ".button--icon-*", true],
  ['[data-size="large"]', '[data-size="large"]', true],
] as const)("checks selector %s against %s", (source, selector, expected) => {
  expect(selectorDefines(source, selector)).toBe(expected);
});

test("full record hover renders the available CSS facets", () => {
  const index = createIndex(`/** @component card - A card.
 * @csspart icon - Icon.
 * @pseudo ::before - Decoration.
 * @cssstate pending - Pending.
 * @slot action - Action.
 * @function --scale - Scale.
 * @keyframes fade - Fade.
 * @layer cards - Layer.
 * @media (hover: hover) - Hovering.
 * @remarks see - https://example.com
 * @remarks todo - Review.
 */
/* @todo Check inline work. */
.card:state(pending)::part(icon)::before {}
@function --scale(--value) { result: var(--value); }
@keyframes fade {}
@layer cards { @media (hover: hover) { .card {} } }
`);
  const hover = hoverForClass(
    "card",
    "card",
    index,
    "full",
    undefined,
    undefined,
    undefined,
    undefined,
    { baseHref: "/", extension: ".md", view: "author" },
  )?.contents;
  expect(hover).toContain("Shadow parts");
  expect(hover).toContain("Pseudo-elements");
  expect(hover).toContain("States");
  expect(hover).toContain(":state(pending)");
  expect(hover).toContain("Functions");
  expect(hover).toContain("Slots");
  expect(hover).toContain("Animations");
  expect(hover).toContain("Layers");
  expect(hover).toContain("Conditions");
  expect(hover).toContain("See also");
  expect(hover).toContain("To do");
  expect(hover).toContain("Private, not published");
});

test("undocumented CSS states use the shared surface rule and cssstate scope", () => {
  const index = createIndex(`/** @component button - A button. */\n.button:disabled {}`);
  const diagnostics = lintModel(index);

  expect(
    diagnostics.some(
      (diagnostic) =>
        diagnostic.rule === "undocumented-surface" &&
        diagnostic.tag === "cssstate" &&
        diagnostic.record === "button" &&
        diagnostic.message.includes(":disabled"),
    ),
  ).toBe(true);
  expect(
    lintModel(index, undefined, undefined, undefined, index, undefined, {
      cssstate: { "undocumented-surface": "off" },
    }).some((diagnostic) => diagnostic.rule === "undocumented-surface"),
  ).toBe(false);
});

test("undocumented registered properties use the property surface scope", () => {
  const index = createIndex(`/** @component card - A card. */
.card {}
@property --card-progress {
  syntax: "<percentage>";
  inherits: false;
  initial-value: 0%;
}`);
  const diagnostic = lintModel(index).find(
    (item) => item.rule === "undocumented-surface" && item.tag === "property",
  );
  expect(diagnostic?.message).toContain("--card-progress");
  expect(diagnostic?.fix?.edits[0].text).toContain("@property --card-progress");
  expect(
    lintModel(index, undefined, undefined, undefined, index, undefined, {
      property: { "undocumented-surface": "off" },
    }).some((item) => item.rule === "undocumented-surface" && item.tag === "property"),
  ).toBe(false);
  const authoredOnly = createIndex(`/** @component card
 * @property --card-color - A card color.
 */
.card {}`);
  expect(
    lintModel(authoredOnly).some(
      (item) => item.rule === "undocumented-surface" && item.tag === "property",
    ),
  ).toBe(false);
});

test("authored CSS state subjects resolve against selectors and report invalid or missing states", () => {
  const matched = createIndex(
    `/** @component button
 * @cssstate :state(open) - Open.
 * @cssstate [aria-expanded="true"] - Expanded.
 * @cssstate .is-busy - Busy.
 */
.button:state(open)[aria-expanded="true"].is-busy {}`,
    {
      modifierConvention: {
        structure: "suffix",
        separator: "--",
        elementSeparator: "__",
        statePrefixes: ["is-"],
      },
    },
  );
  expect(lintModel(matched).filter((diagnostic) => diagnostic.tag === "cssstate")).toEqual([]);

  const unmatched = createIndex(`/** @component button
 * @cssstate pending - Pending.
 * @cssstate :state(open) .foo - Invalid.
 */
.button {}`);
  const diagnostics = lintModel(unmatched).filter((diagnostic) => diagnostic.tag === "cssstate");
  expect(diagnostics.map((diagnostic) => diagnostic.rule)).toEqual([
    "surface-not-found",
    "invalid-surface-subject",
  ]);
});

test("modifier hover reports alias, deprecation, interaction, and affected members", () => {
  const index = createIndex(`/** @component card
 * @modifier card--old {@deprecated} {@replacement .card--new} - Use the new variant.
 * @modifier card--alias {@alias .card--new} - Alias.
 * @modifier card--active {@interaction} - Activated.
 * @affects modifier(.card--layout) -> child#state(.expanded) - Expands.
 */
.card {}
.card--old {}
.card--new {}
.card--alias {}
.card--active {}
.card--layout {}
`);
  expect(hoverForClass("card", "card--old", index)?.contents).toContain("**Deprecated**");
  expect(hoverForClass("card", "card--alias", index)?.contents).toContain("**Alias**");
  expect(hoverForClass("card", "card--active", index)?.contents).toContain("**Interaction**");
  expect(hoverForClass("card", "card--layout", index)?.contents).toContain(
    "`child#state(.expanded)`",
  );
});

test("reports an undocumented selector-derived part and offers a doc scaffold", () => {
  const index = createIndex("/** @component card */\n.card {}\n.card__title {}", {
    file: "card.css",
  });
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({ "undocumented-surface": "warn" }),
    undefined,
    undefined,
    undefined,
    undefined,
    { part: { "undocumented-surface": "warn" } },
  );
  const diagnostic = diagnostics.find((item) => item.rule === "undocumented-surface");
  expect(diagnostic?.tag).toBe("part");
  expect(diagnostic?.message).toContain(".card__title");
  expect(diagnostic?.fix?.edits[0].text).toContain("@part");
});

test("generic surface severities apply only to their authored tag scope", () => {
  const index = createIndex(
    "/** @component card */\n.card {}\n.card--busy {}\n.card__title {}\n.card::part(label) {}",
  );
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({ "undocumented-surface": "warn" }),
    undefined,
    undefined,
    undefined,
    undefined,
    {
      modifier: { "undocumented-surface": "off" },
      part: { "undocumented-surface": "error" },
      csspart: { "undocumented-surface": "off" },
    },
  );
  expect(diagnostics).toContainEqual(
    expect.objectContaining({
      rule: "undocumented-surface",
      tag: "part",
      severity: "error",
    }),
  );
  expect(
    diagnostics.filter((diagnostic) => diagnostic.rule === "undocumented-surface"),
  ).toHaveLength(1);
});

test("surface-not-found severities preserve modifier and part scopes", () => {
  const index = createIndex(
    "/** @component card\n * @modifier -missing\n * @part .missing\n */\n.card {}",
    { modifierConvention: "rscss" },
  );
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({ "surface-not-found": "warn" }),
    undefined,
    undefined,
    undefined,
    undefined,
    {
      modifier: { "surface-not-found": "off" },
      part: { "surface-not-found": "error" },
    },
  );
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ rule: "surface-not-found", tag: "part", severity: "error" }),
  );
  expect(diagnostics.filter((diagnostic) => diagnostic.rule === "surface-not-found")).toHaveLength(
    1,
  );
});

test("checks element, state, and part usages against a documented component", () => {
  const index = createIndex(`/** @component card
 * @element <button>, !<input>
 * @cssstate pending - Pending.
 */
.card {}
.card__title {}
`);
  const usage = { base: "card", token: "card", tokens: ["card"] };
  expect(elementUsage({ ...usage, elementName: "button" }, index)).toEqual([]);
  expect(elementUsage({ ...usage, elementName: "input" }, index)).toMatchObject([
    { rule: "disallowed-element" },
  ]);
  expect(elementUsage({ ...usage, elementName: "custom-card" }, index)).toEqual([]);
  expect(stateUsage({ ...usage, token: "pending" }, index)).toEqual([]);
  expect(stateUsage({ ...usage, token: "missing" }, index)).toMatchObject([
    { rule: "unknown-state" },
  ]);
  expect(partUsage({ ...usage, token: "card__title" }, index)).toEqual([]);
  expect(partUsage({ ...usage, token: "card__missing" }, index)).toMatchObject([
    { rule: "unknown-part" },
  ]);
  expect(stateUsage({ tokens: ["missing"], token: "missing" }, index)).toEqual([]);
  expect(
    partUsage({ base: "missing", tokens: ["missing__part"], token: "missing__part" }, index),
  ).toEqual([]);
});

test("validates property values and resolves custom function documentation", () => {
  const index = createIndex(
    `/** @component card
 * @property --size - Size.
 * @function --scale - Scale a value.
 */
.card { --size: 4px; }
@property --size { syntax: "<length>"; inherits: false; initial-value: 2px; }
@function --scale(--value) returns <length> { result: var(--value); }
`,
    { file: "card.css" },
  );
  expect(customProperty.assignment({ name: "--size", value: "red" }, index)).toMatchObject([
    { rule: "invalid-property-value" },
  ]);
  expect(customProperty.assignment({ name: "--size", value: "1px" }, index)).toEqual([]);
  expect(customProperty.assignment({ name: "--missing", value: "red" }, index)).toEqual([]);
  expect(
    customProperty.propertyUsage({ name: "--size", fallback: "red" }, index, {}),
  ).toMatchObject([{ rule: "invalid-fallback-value" }]);
  expect(
    customProperty.propertyUsage({ name: "--missing" }, index, { propertyPrefix: "--" }),
  ).toMatchObject([{ rule: "unknown-custom-property" }]);
  expect(customProperty.hover("--size", index)?.contents).toContain("4px");
  expect(customProperty.hover("--missing", index)).toBeUndefined();
  expect(func.hover("--scale", index)?.contents).toContain("Scale a value.");
  expect(func.hover("--missing", index)).toBeUndefined();
  expect(func.definition("--scale", index)?.file).toBe("card.css");
  expect(func.definition("--missing", index)).toBeUndefined();
});

test("custom hover sections show requested empty fields and omit disabled content", () => {
  const index = createIndex(`/** @component card - A card.
 * @deprecated Use panel.
 * @example - Example content.
 */
.card {}
`);
  const hover = hoverForClass(
    "card",
    "card",
    index,
    "custom",
    { summary: "off", deprecated: "off", structure: "on", examples: "off", states: "on" },
    undefined,
    undefined,
    "markdown",
  )?.contents;
  expect(hover).not.toContain("A card.");
  expect(hover).not.toContain("Use panel.");
  expect(hover).not.toContain("Example content.");
  expect(hover).toContain("**Structure**");
  expect(hover).toContain("**States**");
  expect(hover).toContain("_—_");

  const emptyIndex = createIndex("/** @component blank */\n.blank {}");
  const empty = hoverForClass(
    "blank",
    "blank",
    emptyIndex,
    "custom",
    { deprecated: "on", examples: "on", summary: "on" },
    undefined,
    undefined,
    "markdown",
  )?.contents;
  expect(empty).toContain("**Deprecated**");
  expect(empty).toContain("**Example**");
  expect(empty).toContain("_—_");
});

test("restricted members resolve through the parent's structure variants", () => {
  const index = createIndex(`/** @component tabs
 * @member tab {@restricted}
 * @structure
 * @variant inline {
 *   .tabs { @member tab restricted {} }
 * }
 * @variant stacked {
 *   .tabs {}
 * }
 */
.tabs {}
/** @component tab
 * @memberOf tabs {@restricted}
 */
.tab {}
`);
  expect(index.entries[0].structureVariants).toHaveLength(2);
  expect(index.entries[0].memberDeclarations).toContainEqual({ name: "tab", private: true });
  expect(index.entries[1].memberOf).toEqual({ component: "tabs", private: true });
  expect(lintModel(index).filter((d) => d.rule === "restricted-member-outside-structure")).toEqual(
    [],
  );
});

test("record hygiene checks naming, duplicate identifiers, and missing annotation references", () => {
  const index = createIndex(`/** @component Card
 * @ref 3
 */
.Card {}
/** @component Card */
.Card {}
`);
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({ "component-name-case": "warn", "unknown-annotation-ref": "warn" }),
    { component: /^[a-z][a-z-]*$/u },
  );
  expect(diagnostics.map((item) => item.rule)).toEqual(
    expect.arrayContaining([
      "component-name-case",
      "duplicate-record-id",
      "unknown-annotation-ref",
    ]),
  );
});

test("structure recognizes aliased part selectors and skips name checks for non-class selectors", () => {
  const index = createIndex(`/** @component x-banner
 * @selector :host
 * @part .content {@as body} - The message text area.
 * @structure
 * @scope (:host) {
 *   .content {}
 * }
 */
:host {}
`);
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({
      "component-name-case": "warn",
      "structure-unknown-selector": "warn",
    }),
    { component: /^[a-z][a-z-]*$/u },
  );

  expect(
    diagnostics.filter((item) =>
      ["component-name-case", "structure-unknown-selector"].includes(item.rule),
    ),
  ).toEqual([]);
});

test("compact and full hovers preserve internal release and deprecation details", () => {
  const index = createIndex(`/** @component card {@private} - Internal card.
 * @stage beta
 * @since 1.2.0
 * @deprecated Use panel.
 * @cssstate :disabled - Disabled.
 * @property --tone - Tone.
 */
.card:disabled {}
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
`);
  const compact = hoverForClass(
    "card",
    "card",
    index,
    "compact",
    undefined,
    undefined,
    undefined,
    "markdown",
    { baseHref: "/", extension: ".md", view: "author" },
  )?.contents;
  expect(compact).toContain("beta");
  expect(compact).toContain("since 1.2.0");
  expect(compact).toContain("Internal card.");
  expect(compact).toContain("Use panel.");
  expect(compact).toContain("1 states");
  const full = hoverForClass(
    "card",
    "card",
    index,
    "full",
    undefined,
    undefined,
    undefined,
    "markdown",
    { baseHref: "/", extension: ".md", view: "author" },
  )?.contents;
  expect(full).toContain("**Deprecated**");
  expect(full).toContain(":disabled");
  expect(full).toContain("`*`");
  expect(full).toContain("red");
});

test("deprecated modifiers need a replacement or note", () => {
  const index = createIndex(`/** @component card
 * @modifier card--old {@deprecated}
 * @modifier card--noted {@deprecated} - Use another option.
 * @remarks deprecation {@for .card--noted} - Use another option.
 */
.card {}
.card--old {}
.card--noted {}
`);
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({
      "deprecated-requires-canonical": "warn",
    }),
  );
  expect(diagnostics.map((item) => item.rule)).toContain("deprecated-requires-canonical");
  expect(
    diagnostics.find((item) => item.rule === "deprecated-requires-canonical")?.message,
  ).toContain("{@replacement …}");
  expect(hoverForClass("card", "card--noted", index)?.contents).toContain("Use another option.");
});

test("stage and since descriptions do not alter the published identifiers", () => {
  const index = createIndex(`/** @component card - Component.
 * @stage beta - The API may change.
 * @since 1.0.0-beta.1 - Added in the preview.
 */
.card {}`);
  expect(index.records[0]?.entry).toMatchObject({
    releaseStage: "beta",
    since: "1.0.0-beta.1",
  });
  expect(lintModel(index).map(({ rule }) => rule)).not.toContain("unknown-release-stage");
});

test("targeted deprecation guidance satisfies the modifier note requirement", () => {
  const index = createIndex(`/** @component card - Component.
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Migrate to the new spacing token.
 */
.card {}
.card--old {}
`);
  const diagnostics = lintModel(index);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("deprecated-requires-canonical");
  expect(diagnostics.map(({ rule }) => rule)).not.toContain("modifier-guidance-mismatch");
});

test("targeted guidance resolves CSS-equivalent attribute modifier selectors", () => {
  const index = createIndex(
    `/** @component card - Component.
 * @modifier [data-variant=ghost] {@deprecated}
 * @remarks deprecation {@for [data-variant = "ghost"]} - Migrate to the new variant.
 */
.card {}
.card[data-variant = "ghost"] {}`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );
  const diagnostics = lintModel(index).map(({ rule }) => rule);

  expect(diagnostics).not.toContain("surface-not-found");
  expect(diagnostics).not.toContain("modifier-guidance-mismatch");
  expect(diagnostics).not.toContain("deprecated-requires-canonical");
});

test("targeted modifier guidance requires an AST-backed modifier", () => {
  const index = createIndex(`/** @component card - Component.
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Migrate to the new spacing token.
 */
.card {}
`);
  const diagnostic = lintModel(index).find(({ message }) =>
    message.includes("@remarks deprecation targets no CSS modifier"),
  );

  expect(diagnostic).toMatchObject({ rule: "surface-not-found" });
  expect(lintModel(index).map(({ rule }) => rule)).not.toContain("deprecated-requires-canonical");
});

test("targeted guidance must match an existing modifier relationship", () => {
  const index = createIndex(`/** @component card - Component.
 * @modifier card--old - Old variant.
 * @remarks alias {@for .card--old} - Prefer the canonical variant.
 */
.card {}
.card--old {}
`);
  const diagnostics = lintModel(index);

  const mismatch = diagnostics.find(({ rule }) => rule === "modifier-guidance-mismatch");
  expect(mismatch?.message).toContain("no matching alias relationship");
  expect(mismatch?.tag).toBe("remarks");
});

test("for metadata requires a selector and is limited to guidance remarks", () => {
  const index = createIndex(`/** @component card - Component.
 * @remarks deprecation {@for} - Missing a target.
 * @remarks usage {@for .card--old} - Not targeted guidance.
 */
.card {}
`);
  const diagnostics = lintModel(index);

  expect(diagnostics.filter(({ rule }) => rule === "invalid-inline-tag")).toHaveLength(2);
  expect(diagnostics.some(({ rule }) => rule === "invalid-surface-subject")).toBe(false);
});

test("frozen records reject multiple property values and reset keywords", () => {
  const index = createIndex(`/** @component card
 * @frozen
 */
.card { color: red; display: revert-layer; margin: inherit; }
.card { color: blue; }
`);
  const diagnostics = lintModel(index);
  expect(diagnostics.find((d) => d.rule === "readonly-redefinition")?.message).toContain("@frozen");
  expect(diagnostics.find((d) => d.rule === "sealed-reset-value")?.message).toContain("revert");
  const compat = lintModel(index, undefined, undefined, undefined, undefined, {
    values: { allowInherit: true },
    sealed: { mode: "compat" },
  });
  expect(compat.filter((d) => d.rule === "sealed-reset-value")).toEqual([]);
});

test("consumer checks ignore unrelated values and allow explicitly unrestricted elements", () => {
  const index = createIndex(`/** @component card
 * @element any, !<script>
 */
.card {}
@property --free { inherits: true; }
`);
  const usage = { base: "card", token: "card", tokens: ["card"] };
  expect(elementUsage({ ...usage, elementName: "div" }, index)).toEqual([]);
  expect(elementUsage({ ...usage, elementName: "script" }, index)).toMatchObject([
    { rule: "disallowed-element" },
  ]);
  expect(elementUsage(usage, index)).toEqual([]);
  expect(
    elementUsage({ ...usage, base: "missing", token: "missing", elementName: "div" }, index),
  ).toEqual([]);
  expect(stateUsage({ ...usage, base: "missing", token: "pending" }, index)).toEqual([]);
  expect(customProperty.assignment({ name: "--free", value: "anything" }, index)).toEqual([]);
  expect(customProperty.propertyUsage({ name: "--free", fallback: "anything" }, index, {})).toEqual(
    [],
  );
  expect(customProperty.propertyUsage({ name: "--missing", fallback: "red" }, index, {})).toEqual(
    [],
  );
});

test("property and function hovers handle value-only properties and undocumented functions", () => {
  const index = createIndex(`/** @component card */
.card { --base: red; --tone: var(--base); }
@function --plain(--value) { color: red; }
`);
  const property = customProperty.hover("--tone", index)?.contents;
  expect(property).toContain("Value: `var(--base)`");
  expect(property).toContain("Resolves to: `red`");
  expect(func.hover("--plain", index)?.contents).toBe("`--plain(--value)`");
  expect(func.completions(index)).toContainEqual({
    label: "--plain",
    kind: "function",
    detail: "(--value)",
    documentation: undefined,
  });
});
