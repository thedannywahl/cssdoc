import { CssDocConfiguration } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  completePartModifierSubjects,
  completePartPseudoSubjects,
  completePartStateSubjects,
  definitionForPartPseudo,
  definitionForPartSurface,
  hoverForPartPseudo,
  hoverForPartSurface,
  partPseudoCompletionAt,
  partPseudoSubjectAt,
  partSurfaceCompletionAt,
  partSurfaceSubjectAt,
} from "../src/part-surface-authoring.ts";

test("pseudo subject completion does not cross a carriage-return line ending", () => {
  const comment = "/** @component card\r@pseudo \r  */";
  const offset = comment.indexOf("  */") + 1;

  expect(partPseudoCompletionAt(comment, offset)).toBeUndefined();
});

test("pseudo authoring helpers resolve only the owning CSS-backed surface", () => {
  const css = `/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before - Decoration.
 * @cssstate body:disabled - Disabled.
 */ .card {}
.card__body::before {}
.card__body:disabled {}`;
  const index = createIndex(css);
  const info = index.records[0];
  const subject = "body::before";

  expect(partPseudoSubjectAt(css, css.indexOf(subject) + 2)).toBe(subject);
  expect(partPseudoCompletionAt(css, css.indexOf(subject) + 4)?.prefix).toBe("body");
  expect(completePartPseudoSubjects(info, "body")).toEqual([subject]);
  expect(completePartStateSubjects(info, "body")).toEqual(["body:disabled"]);
  expect(hoverForPartPseudo(info, subject)?.contents).toContain("Decoration.");
  expect(definitionForPartPseudo(info, subject, index)?.span.start.line).toBe(6);
  expect(hoverForPartPseudo(info, "body::after")).toBeUndefined();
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

test("qualified modifier hovers show their own relationship and effect guidance", () => {
  const css = `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-old {@deprecated} {@replacement body.-new} - Old body.
 * @modifier label.-old {@alias label.-new} - Old label.
 * @affects modifier(body.-old) -> card - Changes the card.
 * @remarks deprecation {@for body.-old} - Migrate the body.
 * @remarks deprecation {@for body.-old} {@private} - Private body guidance.
 * @remarks alias {@for label.-old} - Migrate the label.
 */ .card {}
.card .body.-old, .card .body.-new {}
.card .label.-old, .card .label.-new {}`;
  const index = createIndex(css, { modifierConvention: "rscss" });
  const info = index.records[0];
  const body = hoverForPartSurface(info, "body.-old", "modifier", index)?.contents;
  const label = hoverForPartSurface(info, "label.-old", "modifier", index)?.contents;

  expect(body).toContain("**Deprecated**");
  expect(body).toContain("`body.-new`");
  expect(body).toContain("**Affects**");
  expect(body).toContain("Changes the card.");
  expect(body).toContain("Migrate the body.");
  expect(body).toContain("Private body guidance.");
  expect(body).not.toContain("Migrate the label.");
  expect(label).toContain("**Alias**");
  expect(label).toContain("Migrate the label.");
  expect(label).not.toContain("Migrate the body.");
  expect(label).not.toContain("Private body guidance.");
});

test("qualified modifier hover sanitizes targeted guidance", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier body.card__body--old {@deprecated}
 * @remarks deprecation {@for body.card__body--old} - <img src=x> [bad](javascript:alert)
 */ .card {}
.card__body {}
.card__body--old {}`);
  const hover = hoverForPartSurface(
    index.records[0],
    "body.card__body--old",
    "modifier",
    index,
  )?.contents;

  expect(hover).toContain("&lt;img");
  expect(hover).not.toContain("](javascript:");
});

test("qualified modifier hover formats plain guidance and legacy canonical names", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain" });
  const index = createIndex(
    `/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier body.card__body--old {@deprecated}
 * @remarks deprecation {@for body.card__body--old} - **Use the new variant.**
 */ .card {}
.card__body {}
.card__body--old {}`,
    { configuration },
  );
  const info = index.records[0];
  const modifier = info.entry.parts[0].modifiers![0];
  modifier.deprecated = { canonical: "card__body--new" };

  const hover = hoverForPartSurface(info, "body.card__body--old", "modifier", index)?.contents;
  const withoutIndex = hoverForPartSurface(info, "body.card__body--old", "modifier")?.contents;

  expect(hover).toContain("`.card__body--new`");
  expect(hover).toContain("&#42;&#42;Use the new variant&#46;&#42;&#42;");
  expect(withoutIndex).toContain("`card__body--new`");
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
