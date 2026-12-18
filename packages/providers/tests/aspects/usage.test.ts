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

test("accepts concrete part usages covered by dynamic families", () => {
  const css = "/** @component card */ .card {} .card__item-aaaa {}";
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  const usage = { base: "card", token: "card__item-small", tokens: ["card__item-small"] };

  expect(partUsage(usage, index)).toEqual([]);
  expect(partUsage({ ...usage, token: "card__other" }, index)).toMatchObject([
    { rule: "unknown-part" },
  ]);
});

test("accepts concrete usages of a static part's dynamic modifier family", () => {
  const css = "/** @component card */ .card {} .card__panel--aaaa {}";
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });
  const usage = { base: "card", token: "card__panel--open", tokens: ["card__panel--open"] };

  expect(partUsage(usage, index)).toEqual([]);
  expect(partUsage({ ...usage, token: "card__other--open" }, index)).toMatchObject([
    { rule: "unknown-part" },
  ]);
});
