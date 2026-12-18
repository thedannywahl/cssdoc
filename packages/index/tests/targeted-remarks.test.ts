import { expect, test } from "vite-plus/test";

import {
  createIndex,
  formatModifierRelationship,
  partModifierMemberKey,
  resolveTargetedModifierRemarks,
} from "../src/index.ts";

test("formats qualified relationship targets without inventing CSS selectors from aliases", () => {
  const relationship = { canonical: "content.-new", target: "content.-new" };

  expect(
    formatModifierRelationship(
      relationship,
      (name) => `.${name}`,
      (target) => target,
      (note) => note ?? "",
    ),
  ).toBe("content.-new");
});

test("targeted modifier guidance keeps identical selectors on different owners separate", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-old {@deprecated} - Old body.
 * @modifier label.-old {@deprecated} - Old label.
 * @remarks deprecation {@for body.-old} - Body guidance.
 * @remarks deprecation {@for label.-old} - Label guidance.
 * @remarks deprecation {@for .-old} - Ambiguous guidance.
 */ .card {}
.card .body.-old {}
.card .label.-old {}`,
    { modifierConvention: "rscss" },
  );
  const entry = index.entries[0];
  const body = entry.parts.find((part) => part.name === "body")!;
  const label = entry.parts.find((part) => part.name === "label")!;
  const remarks = resolveTargetedModifierRemarks(entry).byModifier;

  expect(
    remarks.get(partModifierMemberKey(body, body.modifiers![0])!)?.map(({ text }) => text),
  ).toEqual(["Body guidance."]);
  expect(
    remarks.get(partModifierMemberKey(label, label.modifiers![0])!)?.map(({ text }) => text),
  ).toEqual(["Label guidance."]);
  expect([...remarks.values()].flat().map(({ text }) => text)).not.toContain("Ambiguous guidance.");
});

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
