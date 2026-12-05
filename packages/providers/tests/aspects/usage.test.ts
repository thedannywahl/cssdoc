import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { elementUsage, partUsage, stateUsage } from "../../src/index.ts";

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
