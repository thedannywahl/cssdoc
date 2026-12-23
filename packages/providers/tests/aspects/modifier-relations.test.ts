import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { lintModel, resolveRuleSeverities } from "../../src/index.ts";

test("modifier relationship targets must resolve to CSS-backed modifiers", () => {
  const css = `/** @component card
 * @modifier .card--old {@deprecated} {@replacement .card--new} - Old.
 * @modifier .card--alias {@alias .card--missing} - Alias.
 * @modifier .card--invalid {@alias .card--new .other} - Invalid.
 */
.card {}
.card--old {}
.card--new {}
.card--alias {}
.card--invalid {}`;
  const diagnostics = lintModel(createIndex(css)).filter(
    (item) => item.tag === "modifier" && item.message.includes("target"),
  );

  expect(diagnostics.map(({ rule }) => rule)).toEqual([
    "surface-not-found",
    "invalid-surface-subject",
  ]);
  expect(diagnostics.map(({ span }) => span?.start.line)).toEqual([3, 4]);
});

test("validates relationships to CSS-backed part modifiers", () => {
  const index = createIndex(`/** @component card
 * @modifier .card__body--old {@deprecated} {@replacement .card__body--new} - Old.
 * @modifier .card__body--alias {@alias .card__body--new} - Alias.
 * @modifier .card__body--missing {@alias .card__body--absent} - Missing.
 */
.card {}
.card__body {}
.card__body--old {}
.card__body--new {}
.card__body--alias {}
.card__body--missing {}`);

  const targets = lintModel(index).filter(
    ({ tag, message }) => tag === "modifier" && message.includes("target"),
  );

  expect(targets.map(({ rule }) => rule)).toEqual(["surface-not-found"]);
  expect(targets[0].message).toContain(".card__body--absent");
});

test("reports a modifier target shared by multiple owners as ambiguous", () => {
  const index = createIndex(`/** @component card
 * @modifier .card__body--old {@alias .card__body--new} - Old.
 */
.card {}
.card__body {}
.card__body--old {}
.card__body--new {}`);
  const part = index.records[0].entry.parts[0];
  index.records[0].entry.parts.push({ ...part, name: "another" });

  const diagnostic = lintModel(index).find(
    ({ rule, message }) => rule === "ambiguous-surface" && message.includes("target"),
  );

  expect(diagnostic?.message).toContain(".card__body--new");
});

test("reports a conflicting authored replacement without overriding CSS", () => {
  const css = `/** @component card
 * @modifier .card--old {@deprecated} {@replacement .card--alternate} - Old.
 */
.card {}
.card--new {}
.card--alternate {}
/* @deprecated use .card--new */
.card--old {}`;
  const conflictIndex = createIndex(css);

  expect(
    conflictIndex.entries[0].modifiers.find(({ name }) => name === "card--old")?.deprecated,
  ).toMatchObject({
    canonical: "card--new",
    canonicalSource: "css",
    authoredTarget: ".card--alternate",
  });

  const conflict = lintModel(conflictIndex).find(({ rule }) => rule === "relationship-conflict");

  expect(conflict?.tag).toBe("modifier");
  expect(conflict?.span?.start.line).toBe(2);
  expect(
    lintModel(conflictIndex, resolveRuleSeverities({ "relationship-conflict": "off" })).some(
      ({ rule }) => rule === "relationship-conflict",
    ),
  ).toBe(false);
  expect(
    conflictIndex.entries[0].modifiers.find(({ name }) => name === "card--old")?.deprecated
      ?.canonical,
  ).toBe("card--new");
});

test.each([".card--new", ".card--new .other"])(
  "does not report a CSS replacement conflict for matching or invalid target %s",
  (target) => {
    const css = `/** @component card
 * @modifier .card--old {@deprecated} {@replacement ${target}} - Old.
 */
.card {}
.card--new {}
/* @deprecated use .card--new */
.card--old {}`;

    expect(lintModel(createIndex(css)).some(({ rule }) => rule === "relationship-conflict")).toBe(
      false,
    );
  },
);

test("reports a CSS replacement with no matching modifier at the source comment", () => {
  const css = `/** @component card */
.card {}
/* @deprecated use .card--missing */
.card--old {}`;
  const diagnostics = lintModel(createIndex(css)).filter(
    ({ rule, message }) => rule === "surface-not-found" && message.includes("CSS replacement"),
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].span?.start.line).toBe(3);
});

test("reports a self-referential modifier alias", () => {
  const css = `/** @component card
 * @modifier .card--same {@alias .card--same} - Self.
 */
.card {}
.card--same {}`;

  expect(lintModel(createIndex(css))).toContainEqual(
    expect.objectContaining({ rule: "relationship-conflict", tag: "modifier" }),
  );
});
