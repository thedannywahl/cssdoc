import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { createRecordSurfaceDiagnostics, cssPartModel } from "../../src/aspects/surface.ts";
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

test("state and at-rule documentation reports ambiguous record references", () => {
  const index = createIndex(`/** @component card
 * @cssstate :disabled - Disabled.
 * @function --scale - Scale.
 * @keyframes fade - Fade.
 * @layer cards - Cards.
 */
.card:disabled {}
@function --scale() returns <number> { result: 1; }
@keyframes fade {}
@layer cards;
/** @component card */
.other-card {}`);
  const diagnostics = lintModel(index).filter(({ rule }) => rule === "ambiguous-reference");

  expect(diagnostics.map(({ tag }) => tag)).toEqual(
    expect.arrayContaining(["cssstate", "function", "keyframes", "layer"]),
  );
});

test("reports CSS-equivalent at-rule names as ambiguous", () => {
  const index = createIndex(String.raw`/** @component card
 * @keyframes fade - Fade.
 * @layer cards - Cards.
 */
.card {}
@keyframes fade {}
@keyframes f\61 de {}
@layer cards;
@layer c\61 rds;`);
  const diagnostics = lintModel(index).filter(({ rule }) => rule === "ambiguous-surface");

  expect(diagnostics.map(({ tag }) => tag)).toEqual(expect.arrayContaining(["keyframes", "layer"]));
});

test("legacy indexes without authored tags still diagnose CSS-backed surfaces", () => {
  const index = createIndex(`/** @component card */
.card {}
.card::part(thumb), .card::before {}
@keyframes fade {}`);
  const info = index.records[0];
  delete info.authoredDocTags;

  expect(cssPartModel(index)).toContainEqual(
    expect.objectContaining({ rule: "undocumented-surface", tag: "csspart" }),
  );
  expect(createRecordSurfaceDiagnostics(index)(info)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ rule: "undocumented-surface", tag: "pseudo" }),
      expect.objectContaining({ rule: "undocumented-surface", tag: "keyframes" }),
    ]),
  );
});

test("doesn't report a missing state when selector source is unavailable", () => {
  const index = createIndex(`/** @component card
 * @cssstate pending - Pending.
 */
.card {}`);
  const info = index.records[0];
  info.selectorText = "";

  expect(
    createRecordSurfaceDiagnostics(index)(info).filter(({ tag }) => tag === "cssstate"),
  ).toEqual([]);
});

test("surface diagnostics fall back to the record span when tag locations are unavailable", () => {
  const index = createIndex(`/** @component card
 * @csspart absent - Shadow part.
 * @pseudo ::after - Pseudo-element.
 * @cssstate pending - State.
 * @function --missing - Function.
 */
.card {}`);
  const info = index.records[0];
  delete info.docCommentSpan;
  for (const tag of info.authoredDocTags ?? []) delete tag.span;
  const diagnostics = [
    ...cssPartModel(index),
    ...createRecordSurfaceDiagnostics(index)(info),
  ].filter(({ rule }) => rule === "surface-not-found");

  expect(diagnostics.map(({ tag }) => tag)).toEqual(["csspart", "pseudo", "cssstate", "function"]);
  expect(diagnostics.every(({ span }) => span === info.span)).toBe(true);
});
