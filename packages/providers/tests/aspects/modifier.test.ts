import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { hoverForClass, lintModel, resolveRuleSeverities } from "../../src/index.ts";

test("modifier hover reports alias, deprecation, interaction, and affected members", () => {
  const index = createIndex(`/** @component card
 * @modifier card--old {@deprecated} {@replacement .card--new} - Use the new variant.
 * @modifier card--alias {@alias .card--new} - Alias.
 * @modifier card--active {@interaction} - Activated.
 * @affects modifier(.card--layout) -> child#state(.expanded) - Expands.
 */
.card {}
.card--old {}
.card--new {}
.card--alias {}
.card--active {}
.card--layout {}
`);
  expect(hoverForClass("card", "card--old", index)?.contents).toContain("**Deprecated**");
  expect(hoverForClass("card", "card--alias", index)?.contents).toContain("**Alias**");
  expect(hoverForClass("card", "card--active", index)?.contents).toContain("**Interaction**");
  expect(hoverForClass("card", "card--layout", index)?.contents).toContain(
    "`child#state(.expanded)`",
  );
});

test("deprecated modifiers need a replacement or note", () => {
  const index = createIndex(`/** @component card
 * @modifier card--old {@deprecated}
 * @modifier card--noted {@deprecated} - Use another option.
 * @remarks deprecation {@for .card--noted} - Use another option.
 */
.card {}
.card--old {}
.card--noted {}
`);
  const diagnostics = lintModel(
    index,
    resolveRuleSeverities({
      "deprecated-requires-canonical": "warn",
    }),
  );
  expect(diagnostics.map((item) => item.rule)).toContain("deprecated-requires-canonical");
  expect(
    diagnostics.find((item) => item.rule === "deprecated-requires-canonical")?.message,
  ).toContain("{@replacement …}");
  expect(hoverForClass("card", "card--noted", index)?.contents).toContain("Use another option.");
});

test("targeted deprecation guidance satisfies the modifier note requirement", () => {
  const index = createIndex(`/** @component card - Component.
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Migrate to the new spacing token.
 */
.card {}
.card--old {}
`);
  const diagnostics = lintModel(index);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("deprecated-requires-canonical");
  expect(diagnostics.map(({ rule }) => rule)).not.toContain("modifier-guidance-mismatch");
});

test("targeted guidance resolves CSS-equivalent attribute modifier selectors", () => {
  const index = createIndex(
    `/** @component card - Component.
 * @modifier [data-variant=ghost] {@deprecated}
 * @remarks deprecation {@for [data-variant = "ghost"]} - Migrate to the new variant.
 */
.card {}
.card[data-variant = "ghost"] {}`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );
  const diagnostics = lintModel(index).map(({ rule }) => rule);

  expect(diagnostics).not.toContain("surface-not-found");
  expect(diagnostics).not.toContain("modifier-guidance-mismatch");
  expect(diagnostics).not.toContain("deprecated-requires-canonical");
});

test("targeted modifier guidance requires an AST-backed modifier", () => {
  const index = createIndex(`/** @component card - Component.
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Migrate to the new spacing token.
 */
.card {}
`);
  const diagnostic = lintModel(index).find(({ message }) =>
    message.includes("@remarks deprecation targets no CSS modifier"),
  );

  expect(diagnostic).toMatchObject({ rule: "surface-not-found" });
  expect(lintModel(index).map(({ rule }) => rule)).not.toContain("deprecated-requires-canonical");
});

test("targeted guidance must match an existing modifier relationship", () => {
  const index = createIndex(`/** @component card - Component.
 * @modifier card--old - Old variant.
 * @remarks alias {@for .card--old} - Prefer the canonical variant.
 */
.card {}
.card--old {}
`);
  const diagnostics = lintModel(index);

  const mismatch = diagnostics.find(({ rule }) => rule === "modifier-guidance-mismatch");
  expect(mismatch?.message).toContain("no matching alias relationship");
  expect(mismatch?.tag).toBe("remarks");
});
