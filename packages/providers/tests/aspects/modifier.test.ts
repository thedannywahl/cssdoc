import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { modifier, resolveAstBackedModifier } from "../../src/aspects/modifier.ts";
import { hoverForClass, lintModel, resolveRuleSeverities } from "../../src/index.ts";

test("validates legacy modifier metadata when authored tags aren't available", () => {
  const index = createIndex(`/** @component card
 * @modifier card--large - Large.
 * @modifier card--missing - Missing.
 */
.card {}
.card--large {}`);
  delete index.records[0].authoredDocTags;

  const missing = modifier.model(index).filter(({ rule }) => rule === "surface-not-found");

  expect(missing).toHaveLength(1);
  expect(missing[0].message).toContain("card--missing");
});

test("documented dynamic modifier families cover matching concrete modifiers only", () => {
  const css = `/** @component card
 * @modifier card--size-* - Size family.
 */ .card {}
.card--size-dynamic {}
.card--size-large {}
.card--other {}`;
  const start = css.indexOf("dynamic");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + "dynamic".length, kind: "dynamic" }],
  });
  const warnings = modifier.model(index).filter(({ rule }) => rule === "undocumented-surface");

  expect(warnings.map(({ message }) => message)).toEqual([expect.stringContaining(".card--other")]);
});

test("documented wildcard families cover CSS-backed standalone utility modifiers", () => {
  const index = createIndex(
    `/** @utility layout - Layout utilities.
 * @selector .--display-flex
 * @global
 * @modifier --display-flex - Sets display flex.
 * @modifier --display-* - Display variants.
 */ .--display-flex { display: flex; }
.--display-block { display: block; }
.--position-absolute { position: absolute; }`,
    { modifierConvention: "rscss" },
  );
  const diagnostics = modifier.model(index);

  expect(
    diagnostics.filter(({ rule }) => rule === "undocumented-surface").map(({ message }) => message),
  ).toEqual([expect.stringContaining(".--position-absolute")]);
  expect(diagnostics.filter(({ rule }) => rule === "surface-not-found")).toEqual([]);
  expect(index.records[0].entry.modifiers).toContainEqual(
    expect.objectContaining({
      name: "--display-*",
      pattern: true,
      description: "Display variants.",
    }),
  );
});

test("a wildcard family without a matching concrete modifier is not treated as CSS-backed", () => {
  const index = createIndex(
    `/** @utility layout - Layout utilities.
 * @selector .--display-flex
 * @global
 * @modifier --color-* - Colors.
 */ .--display-flex { display: flex; }`,
    { modifierConvention: "rscss" },
  );
  const diagnostics = modifier.model(index);

  expect(diagnostics.find(({ rule }) => rule === "surface-not-found")?.message).toContain(
    "--color-*",
  );
  expect(diagnostics.find(({ rule }) => rule === "undocumented-surface")?.message).toContain(
    "--display-flex",
  );
});

test("documented part modifier families cover concrete modifiers on the same part", () => {
  const css = `/** @component card
 * @part .card__panel - Panel.
 */ .card {}
.card__panel--size-dynamic {}
.card__panel--size-large {}
.card__panel--other {}`;
  const start = css.indexOf("dynamic");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + "dynamic".length, kind: "dynamic" }],
  });
  const part = index.records[0].entry.parts[0];
  const family = part.modifiers?.find((item) => item.pattern);

  expect(family).toBeDefined();

  if (!family) throw new Error("Expected a part modifier family");
  family.description = "Sizes.";

  const diagnostics = modifier.model(index).filter(({ rule }) => rule === "undocumented-surface");

  expect(diagnostics.map(({ message }) => message)).toEqual([
    expect.stringContaining(".card__panel--other"),
  ]);
});

test("documented root modifiers cover matching modifiers on child parts", () => {
  const index = createIndex(
    `/** @component progress - A progress bar.
 * @selector .pfx-progress
 * @part .value — Value label.
 * @modifier -color-inverse — For dark backgrounds.
 * @modifier -color-primary-inverse — On-dark meter colour.
 */
@scope (.pfx-progress) {
  & {
    display: block;
  }

  &.-color-inverse > .value,
  & > .value.-color-inverse {
    color: white;
  }

  &.-color-primary-inverse,
  & > .value.-color-primary-inverse {
    color: white;
  }
}`,
    { modifierConvention: "rscss" },
  );
  const warnings = modifier.model(index).filter(({ rule }) => rule === "undocumented-surface");

  expect(warnings).toEqual([]);
});

test("root modifier prose does not hide unrelated or undocumented part modifiers", () => {
  const index = createIndex(
    `/** @component card
 * @part .body - Body.
 * @modifier -large - Large root.
 */
.card {}
.card.-large {}
.card.-small {}
.card .body.-large {}
.card .body.-small {}
.card .body.-other {}`,
    { modifierConvention: "rscss" },
  );
  const warnings = modifier.model(index).filter(({ rule }) => rule === "undocumented-surface");

  expect(warnings.map(({ message }) => message)).toEqual([
    expect.stringContaining(".-small"),
    expect.stringContaining(".body.-other"),
    expect.stringContaining(".body.-small"),
  ]);
});

test("root attribute modifier prose covers the same value but not other part values", () => {
  const index = createIndex(
    `/** @component card
 * @part .body - Body.
 * @modifier [data-variant=ghost] - Ghost.
 */
.card {}
.card[data-variant=ghost] {}
.card .body[data-variant=ghost] {}
.card .body[data-variant=solid] {}`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );
  const warnings = modifier.model(index).filter(({ rule }) => rule === "undocumented-surface");

  expect(warnings.map(({ message }) => message)).toEqual([
    expect.stringContaining(".body[data-variant=solid]"),
  ]);
});

test("resolves modifier guidance only to valid CSS-backed subjects", () => {
  const index = createIndex("/** @component card */ .card {} .card--large {}");
  const info = index.records[0];

  expect(resolveAstBackedModifier(index, info, ".card--large").status).toBe("resolved");
  expect(resolveAstBackedModifier(index, info, ".card--missing").status).toBe("missing");
  expect(resolveAstBackedModifier(index, info, "[").status).toBe("invalid-subject");
});

test("validates owner-qualified modifier annotations against their CSS-backed part", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as content} - Body.
 * @modifier content.-compact - Compact.
 * @modifier content.-missing - Missing.
 * @modifier unknown.-compact - Missing owner.
 * @affects modifier(content.-compact) -> card - Changes the card.
 * @affects modifier(content.-missing) -> card - Missing modifier.
 */ .card {}
.card .body.-compact {}`,
    { modifierConvention: "rscss" },
  );
  const diagnostics = lintModel(index).filter((item) => item.tag === "modifier");

  expect(diagnostics).toHaveLength(2);
  expect(diagnostics.map((item) => item.rule)).toEqual(["surface-not-found", "surface-not-found"]);
  expect(diagnostics.map((item) => item.span?.start.line)).toEqual([4, 5]);
  expect(
    lintModel(index)
      .filter((item) => item.tag === "affects")
      .map(({ rule }) => rule),
  ).toEqual(["surface-not-found"]);
});

test("requires source evidence for qualified modifiers and rejects ambiguous bare selectors", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 */ .card {}
.card .body.-compact {}
.card .label.-compact {}`,
    { modifierConvention: "rscss" },
  );
  const info = index.records[0];

  expect(resolveAstBackedModifier(index, info, "body.-compact").status).toBe("resolved");
  expect(resolveAstBackedModifier(index, info, ".-compact").status).toBe("ambiguous");

  info.memberSpans.clear();

  expect(resolveAstBackedModifier(index, info, "body.-compact").status).toBe("missing");
  expect(resolveAstBackedModifier(index, info, ".-compact").status).toBe("missing");
});

test("scaffolds undocumented part modifiers at their own CSS rules without exposing private prose", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-compact {@private} - Private.
 */ .card {}
.card .body.-compact {}
.card .label.-compact {}`,
    { modifierConvention: "rscss" },
  );
  const diagnostics = modifier.model(index).filter(({ rule }) => rule === "undocumented-surface");

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].span?.start.line).toBe(7);
  expect(diagnostics[0].fix?.edits[0].text).toContain("@modifier .label.-compact — TODO.");
  expect(modifier.model(index).filter(({ rule }) => rule === "invalid-surface-subject")).toEqual(
    [],
  );
});

test("private bare BEM modifier annotations do not produce undocumented warnings", () => {
  const index = createIndex(`/** @component card
 * @modifier card__body--compact {@private} - Private.
 */ .card {}
.card__body--compact {}`);

  expect(modifier.model(index).filter(({ rule }) => rule === "undocumented-surface")).toEqual([]);
});

test("uses standalone BEM selectors in part modifier diagnostics and scaffolds", () => {
  const index = createIndex(`/** @component card
 * @modifier card__body--old {@deprecated}
 */ .card {}
.card__body {}
.card__body--old {}
.card__body--new {}`);
  const diagnostics = modifier.model(index);
  const deprecated = diagnostics.find(({ rule }) => rule === "deprecated-requires-canonical");
  const undocumented = diagnostics.find(
    ({ rule, message }) => rule === "undocumented-surface" && message.includes("card__body--new"),
  );

  expect(deprecated?.message).toContain('".card__body--old"');
  expect(undocumented?.message).toContain('".card__body--new"');
  expect(undocumented?.fix?.edits[0].text).toContain("@modifier .card__body--new — TODO.");
});

test("targeted modifier guidance resolves its owner and rejects ambiguous selectors", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-old {@deprecated} - Old body.
 * @modifier label.-old {@deprecated} - Old label.
 * @remarks deprecation {@for body.-old} - Body guidance.
 * @remarks deprecation {@for .-old} - Ambiguous.
 */ .card {}
.card .body.-old {}
.card .label.-old {}`,
    { modifierConvention: "rscss" },
  );
  const diagnostics = lintModel(index).filter(
    ({ rule }) => rule === "invalid-surface-subject" || rule === "ambiguous-surface",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({ rule: "ambiguous-surface" });
  expect(diagnostics[0].span?.start.line).toBe(7);
});

test("requires deprecation guidance for each part modifier at its own selector", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @part .label {@as label} - Label.
 * @modifier body.-old {@deprecated}
 * @modifier label.-old {@deprecated}
 * @remarks deprecation {@for body.-old} - Use the new body.
 * @remarks deprecation {@for .-old} - Ambiguous.
 */ .card {}
.card .body.-old {}
.card .label.-old {}`,
    { modifierConvention: "rscss" },
  );
  const diagnostics = modifier
    .model(index)
    .filter(({ rule }) => rule === "deprecated-requires-canonical");

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].message).toContain(".label.-old");
  expect(diagnostics[0].span?.start.line).toBe(10);
});

test("accepts replacement metadata on a part modifier", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @modifier body.-old {@deprecated} {@replacement body.-new}
 */ .card {}
.card .body.-old {}
.card .body.-new {}`,
    { modifierConvention: "rscss" },
  );

  expect(
    modifier.model(index).filter(({ rule }) => rule === "deprecated-requires-canonical"),
  ).toEqual([]);
});

test("does not accept untargeted guidance or report part modifiers without source evidence", () => {
  const index = createIndex(
    `/** @component card
 * @part .body {@as body} - Body.
 * @modifier body.-old {@deprecated}
 * @remarks deprecation - General guidance.
 */ .card {}
.card .body.-old {}`,
    { modifierConvention: "rscss" },
  );
  const info = index.records[0];
  const diagnostics = () =>
    modifier.model(index).filter(({ rule }) => rule === "deprecated-requires-canonical");

  expect(diagnostics()).toHaveLength(1);

  info.memberSpans.clear();

  expect(diagnostics()).toEqual([]);
});

test("modifier hover reports alias, deprecation, interaction, and affected members", () => {
  const index = createIndex(`/** @component card
 * @modifier card--old {@deprecated} {@replacement .card--new} - Use the new variant.
 * @modifier card--alias {@alias .card--new} - Alias.
 * @modifier card--active {@interaction} - Activated.
 * @affects modifier(.card--layout) -> child - Expands.
 */
.card {}
.card--old {}
.card--new {}
.card--alias {}
.card--active {}
.card--layout {}
/** @component child */
.child {}
`);

  expect(hoverForClass("card", "card--old", index)?.contents).toContain("**Deprecated**");
  expect(hoverForClass("card", "card--alias", index)?.contents).toContain("**Alias**");
  expect(hoverForClass("card", "card--active", index)?.contents).toContain("**Interaction**");
  expect(hoverForClass("card", "card--layout", index)?.contents).toContain("`child`");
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
