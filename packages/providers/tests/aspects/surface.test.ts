import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { lintModel } from "../../src/index.ts";

test("reports invalid documented surfaces in nested records at their source", () => {
  const index = createIndex(`@layer components {
  /** @component card
   * @modifier .card--missing - Absent.
   */
  .card {}
}`);
  const diagnostic = lintModel(index).find(
    ({ rule, record, tag }) =>
      rule === "surface-not-found" && record === "card" && tag === "modifier",
  );

  expect(diagnostic?.span?.start.line).toBe(3);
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
