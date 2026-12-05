import { expect, test } from "vite-plus/test";

import { createIndex, resolveTargetedModifierRemarks } from "../src/index.ts";

test("targeted remarks require a unique modifier with the requested relationship", () => {
  const index = createIndex(`/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Replace old.
 * @remarks alias {@for .card--old} - Not an alias.
 * @remarks deprecation {@for .missing} - Missing.
 */
.card {}
.card--old {}`);
  const entry = index.entries[0];
  const remarks = resolveTargetedModifierRemarks(entry).byModifier.get("card--old");

  expect(remarks?.map(({ text }) => text)).toEqual(["Replace old."]);

  entry.modifiers.push({ ...entry.modifiers[0] });

  expect(resolveTargetedModifierRemarks(entry).byModifier.size).toBe(0);
});

test("targeted remarks ignore missing and invalid selectors while preserving valid alias guidance", () => {
  const index = createIndex(`/** @component card
 * @modifier card--old {@alias .card--new}
 * @remarks alias {@for .card--old} - Alias guidance.
 * @remarks alias {@for [broken=} - Invalid.
 * @remarks alias - Untargeted.
 */
.card {}
.card--old {}
.card--new {}`);
  const entry = index.entries[0];
  const remarks = resolveTargetedModifierRemarks(entry).byModifier.get("card--old");

  expect(remarks?.map(({ text }) => text)).toEqual(["Alias guidance."]);
});
