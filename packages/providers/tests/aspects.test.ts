import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  customProperty,
  elementUsage,
  func,
  hoverForClass,
  lintModel,
  partUsage,
  resolveRuleSeverities,
  selectorDefines,
  stateUsage,
} from "../src/index.ts";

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
  ['[data-size="large"]', '[data-size="large"]', true],
] as const)("checks selector %s against %s", (source, selector, expected) => {
  expect(selectorDefines(source, selector)).toBe(expected);
});

test("full record hover renders the available CSS facets", () => {
  const index = createIndex(`/** @component card
 * @summary A card.
 * @csspart icon - Icon.
 * @pseudo ::before - Decoration.
 * @cssstate pending - Pending.
 * @slot action - Action.
 * @function --scale - Scale.
 * @keyframes fade - Fade.
 * @layer cards - Layer.
 * @media (hover: hover) - Hovering.
 * @see https://example.com
 * @todo Review.
 */
.card:state(pending)::part(icon)::before {}
@function --scale(--value) { result: var(--value); }
@keyframes fade {}
@layer cards { @media (hover: hover) { .card {} } }
`);
  const hover = hoverForClass("card", "card", index, "full")?.contents;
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
});

test("modifier hover reports alias, deprecation, interaction, and affected members", () => {
  const index = createIndex(`/** @component card
 * @modifier card--old - @deprecated {@link .card--new} Use the new variant.
 * @modifier card--alias - @alias {@link .card--new} Alias.
 * @modifier card--active - @interaction Activated.
 * @modifier card--layout - @affects child.expanded - Expands.
 */
.card {}
.card--old {}
.card--alias {}
.card--active {}
.card--layout {}
`);
  expect(hoverForClass("card", "card--old", index)?.contents).toContain("**Deprecated**");
  expect(hoverForClass("card", "card--alias", index)?.contents).toContain("**Alias**");
  expect(hoverForClass("card", "card--active", index)?.contents).toContain("**Interaction**");
  expect(hoverForClass("card", "card--layout", index)?.contents).toContain("`child.expanded`");
});

test("reports an undocumented selector-derived part and offers a doc scaffold", () => {
  const index = createIndex("/** @component card */\n.card {}\n.card__title {}", {
    file: "card.css",
  });
  const diagnostics = lintModel(index, resolveRuleSeverities({ "undocumented-part": "warn" }));
  const diagnostic = diagnostics.find((item) => item.rule === "undocumented-part");
  expect(diagnostic?.message).toContain(".card__title");
  expect(diagnostic?.fix?.edits[0].text).toContain("@part");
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
 * @cssproperty --size - Size.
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
  const index = createIndex(`/** @component card
 * @summary A card.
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
