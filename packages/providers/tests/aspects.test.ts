import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { hoverForClass, selectorDefines } from "../src/index.ts";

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
