import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  completePartModifierSubjects,
  definitionForPartSurface,
  hoverForPartSurface,
  partPseudoCompletionAt,
  partSurfaceCompletionAt,
  partSurfaceSubjectAt,
} from "../src/part-surface-authoring.ts";

test("pseudo subject completion does not cross a carriage-return line ending", () => {
  const comment = "/** @component card\r@pseudo \r  */";
  const offset = comment.indexOf("  */") + 1;

  expect(partPseudoCompletionAt(comment, offset)).toBeUndefined();
});

test("qualified modifiers complete, hover, and navigate to their own CSS rule", () => {
  const css = `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-compact {@as condensed} - Compact body.
 */ .card {}
.card .body.-compact {}
.card .label.-compact {}`;
  const index = createIndex(css, { modifierConvention: "rscss" });
  const info = index.records[0];
  const subject = "body.-compact";

  expect(partSurfaceSubjectAt(css, css.indexOf(subject) + 2, undefined, "modifier")).toBe(subject);
  expect(completePartModifierSubjects(info, "body.")).toEqual([subject]);
  expect(hoverForPartSurface(info, subject, "modifier")?.contents).toContain("Compact body.");
  expect(definitionForPartSurface(info, subject, index, "modifier")?.span.start.line).toBe(6);
  expect(definitionForPartSurface(info, "label.-missing", index, "modifier")).toBeUndefined();
});

test("state subjects stay within their header and do not capture root states", () => {
  const comment = "/** @component card\r@cssstate :disabled\r@cssstate body:disabled - Note. */";
  const root = comment.indexOf(":disabled") + 2;
  const qualified = comment.indexOf("body:disabled") + 2;
  const prose = comment.indexOf("Note") + 2;

  expect(partSurfaceSubjectAt(comment, root, undefined, "cssstate")).toBeUndefined();
  expect(partSurfaceSubjectAt(comment, qualified, undefined, "cssstate")).toBe("body:disabled");
  expect(partSurfaceCompletionAt(comment, prose, undefined, "cssstate")).toBeUndefined();
});
