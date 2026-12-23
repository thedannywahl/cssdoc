import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { authoredPartStateDiagnostic } from "../src/aspects/part-state.ts";
import { lintModel } from "../src/index.ts";

test("qualified state diagnostics ignore unqualified root states", () => {
  const index = createIndex(`/** @component card
 * @cssstate :disabled - Root.
 */ .card:disabled {}`);
  const info = index.records[0];
  const tag = info.authoredDocTags!.find((item) => item.canonicalName === "cssstate")!;
  const lookup = { workspace: { complete: true, sources: [{ index }] } };

  expect(authoredPartStateDiagnostic(info, tag, lookup)).toBeUndefined();
});

test("qualified state diagnostics respect unavailable and ambiguous record lookups", () => {
  const index = createIndex(`/** @component card
 * @cssstate body:disabled - Body.
 */ .card {}
/** @component card */ .card {}`);
  const info = index.records[0];
  const tag = info.authoredDocTags!.find((item) => item.canonicalName === "cssstate")!;

  expect(
    authoredPartStateDiagnostic(info, tag, { workspace: { complete: false, sources: [] } }),
  ).toBeUndefined();
  expect(
    authoredPartStateDiagnostic(info, tag, {
      workspace: { complete: true, sources: [{ index }] },
    }),
  ).toMatchObject({ rule: "ambiguous-reference" });
});

test("validates part-state subjects and scaffolds undocumented CSS states at their rules", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:disabled {@private} - Private.
 * @cssstate body:checked - Missing.
 * @cssstate missing:disabled - Missing owner.
 */
.card {}
.card__body:disabled {}
.card__body:checked {}
.card__footer:disabled {}`);
  const diagnostics = lintModel(index).filter((item) => item.tag === "cssstate");
  const missing = diagnostics.filter((item) => item.rule === "surface-not-found");
  const undocumented = diagnostics.filter((item) => item.rule === "undocumented-surface");

  expect(missing.map((item) => item.message)).toEqual([
    expect.stringContaining("missing:disabled"),
  ]);
  expect(undocumented.map((item) => item.span?.start.line)).toEqual([10]);
  expect(undocumented[0].fix?.edits[0].text).toContain("@cssstate .card__footer:disabled — TODO.");
  expect(diagnostics.map((item) => item.rule)).not.toContain("invalid-surface-subject");
});

test("treats :optional as a part state only when its selector names a form control", () => {
  const index = createIndex(`/** @component hero
 * @part .background - Optional background layer.
 * @part .control - Optional form control.
 */
.hero {}
.hero .background:optional {}
.hero input.control:optional {}`);
  const diagnostics = lintModel(index).filter(
    (item) => item.tag === "cssstate" && item.rule === "undocumented-surface",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].message).toContain(".control:optional");
});

test("an authored part-state tag makes a class-only :optional selector explicit", () => {
  const index = createIndex(`/** @component hero
 * @part .background - Optional background layer.
 * @cssstate background:optional - Applies when the background is optional.
 */
.hero {}
.hero .background:optional {}`);
  const diagnostics = lintModel(index).filter((item) => item.tag === "cssstate");

  expect(diagnostics).toEqual([]);
  expect(index.entries[0].parts[0].states).toEqual([
    expect.objectContaining({ name: "optional", kind: "pseudo-class" }),
  ]);
});

test("reports ambiguous part-state owners without choosing a match", () => {
  const index = createIndex(`/** @component card
 * @cssstate content:disabled - Ambiguous.
 */
.card {}
.card__body:disabled {}
.card__footer:disabled {}`);
  for (const part of index.entries[0].parts) part.name = "content";
  const diagnostics = lintModel(index).filter((item) => item.tag === "cssstate");
  const info = index.records[0];
  const tag = info.authoredDocTags!.find((item) => item.canonicalName === "cssstate")!;
  const lookup = { workspace: { complete: true, sources: [{ index }] } };

  expect(diagnostics).toContainEqual(expect.objectContaining({ rule: "ambiguous-surface" }));
  expect(authoredPartStateDiagnostic(info, tag, lookup)).toMatchObject({
    rule: "ambiguous-surface",
    message: 'Documented CSS state "content:disabled" matches multiple part surfaces.',
  });
  expect(index.entries[0].parts.flatMap((part) => part.states ?? [])).toEqual([
    { name: "disabled", kind: "pseudo-class" },
    { name: "disabled", kind: "pseudo-class" },
  ]);
});

test("reports malformed qualified state subjects as invalid", () => {
  const index = createIndex(`/** @component card
 * @cssstate body: - Invalid.
 */
.card {}
.card__body:disabled {}`);
  const diagnostic = lintModel(index).find((item) => item.tag === "cssstate");

  expect(diagnostic).toMatchObject({
    rule: "invalid-surface-subject",
    tag: "cssstate",
  });
});

test("suggests enabling a configurable pseudo-class for a missing part state", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:hover - Hover.
 */
.card {}
.card__body:hover {}`);
  const diagnostic = lintModel(index).find(
    (item) => item.tag === "cssstate" && item.rule === "surface-not-found",
  );

  expect(diagnostic?.message).toContain("Add it to `statePseudoClasses`");
});

test("does not mistake a private root state for a part-state description", () => {
  const index = createIndex(`/** @component card
 * @cssstate :disabled {@private} - Root.
 */ .card:disabled {}
.card__body:disabled {}`);
  const diagnostics = lintModel(index).filter(
    (item) => item.tag === "cssstate" && item.rule === "undocumented-surface",
  );

  expect(diagnostics.map((item) => item.message)).toContainEqual(
    expect.stringContaining(".card__body:disabled"),
  );
});
