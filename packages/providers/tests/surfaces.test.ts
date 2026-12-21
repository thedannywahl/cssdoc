import { CssDocConfiguration } from "@cssdoc/core";
import { createIndex, projectPublicModel } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { authoredPartPseudoDiagnostic } from "../src/aspects/part-pseudo.ts";
import {
  checkClassUsage,
  completeClasses,
  completeCustomProperties,
  definitionForClass,
  hoverForClass,
  lintModel,
  resolveRuleSeverities,
} from "../src/index.ts";
import { index } from "./provider-fixture.ts";

test("undocumented-surface flags a @csspart without a description", () => {
  const css = `/**
 * @component switch - A toggle.
 * @csspart thumb
 */
.switch {}
.switch::part(thumb) {}`;
  const rules = lintModel(createIndex(css)).map((d) => d.rule);

  expect(rules).toContain("undocumented-surface");

  // A described shadow part does not flag.
  const ok = `/**
 * @component switch - A toggle.
 * @csspart thumb — The knob.
 */
.switch {}
.switch::part(thumb) {}`;

  expect(lintModel(createIndex(ok)).map((d) => d.rule)).not.toContain("undocumented-surface");
});

test("invalid private csspart metadata doesn't cause cascades or expose prose", () => {
  const shadowIndex = createIndex(`/** @component switch - A toggle.
 * @csspart thumb {@private} - Secret description.
 */
.switch {}
.switch::part(thumb) {}`);
  const diagnostics = lintModel(shadowIndex);

  expect(diagnostics.filter(({ tag }) => tag === "csspart").map(({ rule }) => rule)).toEqual([
    "invalid-inline-tag",
  ]);
  expect(shadowIndex.entries[0].shadowParts).toMatchObject([{ name: "thumb" }]);
  expect(shadowIndex.entries[0].prose).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ text: "Secret description.", private: true }),
    ]),
  );

  const projected = projectPublicModel(shadowIndex.entries, {
    lookupFor: () => ({ workspace: { complete: true, sources: [{ index: shadowIndex }] } }),
  });

  expect(JSON.stringify(projected)).not.toContain("Secret description.");
});

test("private csspart recovery resolves escaped identifiers", () => {
  const shadowIndex = createIndex(`/** @component switch - A toggle.
 * @csspart \\74 humb {@private} - Secret description.
 */
.switch {}
.switch::part(thumb) {}`);

  expect(
    lintModel(shadowIndex)
      .filter(({ tag }) => tag === "csspart")
      .map(({ rule }) => rule),
  ).toEqual(["invalid-inline-tag"]);
});

test("surface-not-found flags documented shadow parts absent from CSS", () => {
  const shadowPartIndex = createIndex(`/** @component switch - A toggle.
 * @csspart thumb - The knob.
 */
.switch {}`);
  const diagnostic = lintModel(shadowPartIndex).find(({ rule }) => rule === "surface-not-found");

  expect(diagnostic?.tag).toBe("csspart");
  expect(diagnostic?.message).toContain("no matching CSS ::part() selector");
  expect(shadowPartIndex.records[0].entry.shadowParts).toEqual([]);
});

test("authored @part selectors reject invalid CSS selector subjects", () => {
  const invalid = createIndex(`/** @component card - A card.
 * @part .icon, .label - Invalid selector list.
 */
.card {}`);
  const diagnostics = lintModel(invalid).filter(
    ({ rule }) => rule === "invalid-surface-subject" || rule === "surface-not-found",
  );

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({
    rule: "invalid-surface-subject",
    tag: "part",
  });
  expect(diagnostics[0]?.message).toContain("Invalid @part subject");
});

test("@part attribute selectors match CSS with equivalent spacing and quoting", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part [data-layout="x"] {@as container} - The layout container.
 */
.card {}
.card[data-layout = 'x'] {}`);
  const diagnostics = lintModel(indexed);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("@part ID selectors match CSS identifiers with equivalent escapes", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part #\\66 oo {@as icon} - The icon.
 */
.card {}
.card #foo {}`);
  const diagnostics = lintModel(indexed);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("@part class selectors match CSS identifiers with equivalent escapes", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part .\\69 con {@as icon} - The icon.
 */
.card {}
.card .icon {}`);
  const diagnostics = lintModel(indexed);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test.each([
  [".card__icon:hover", ".card__icon:hover", "card__icon"],
  [".card__icon.is-on", ".card__icon.is-on", "card__icon"],
  [".card > .card__icon:hover", ".card > .card__icon:hover", "card__icon"],
  [".card__icon:hover {@as glyph}", ".card__icon:hover", "glyph"],
  [String.raw`.\63 ard__icon:hover`, ".card__icon:hover", "card__icon"],
])("@part %s uses the final compound's CSS class identity", (authored, selector, name) => {
  const indexed = createIndex(`/** @component card - A card.
 * @part ${authored} - The icon.
 */
.card {}
${selector} {}`);
  const { parts } = indexed.records[0].entry;

  expect(parts).toContainEqual(expect.objectContaining({ name, description: "The icon." }));
  expect(parts).not.toContainEqual(expect.objectContaining({ name: "card__icon:hover" }));
  expect(
    lintModel(indexed).filter(
      ({ rule, tag }) =>
        tag === "part" && ["surface-not-found", "undocumented-surface"].includes(rule),
    ),
  ).toEqual([]);
});

test("a compound part declaration covers its CSS-derived class without prose", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part .card__icon:hover
 */
.card {}
.card__icon:hover {}`);

  expect(
    lintModel(indexed).filter(({ rule, tag }) => rule === "undocumented-surface" && tag === "part"),
  ).toEqual([]);
});

test("a compound part declaration identifies the CSS-derived class regardless of class order", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part .active.card__icon - The icon.
 */
.card {}
.active.card__icon {}`);

  expect(indexed.records[0].entry.parts).toEqual([
    expect.objectContaining({ name: "card__icon", description: "The icon." }),
  ]);
});

test("an explicit part alias retains its prose when another class precedes the CSS-derived part", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part .active.card__icon {@as glyph} - The icon.
 */
.card {}
.active.card__icon {}`);

  expect(indexed.records[0].entry.parts).toEqual([
    expect.objectContaining({ name: "glyph", description: "The icon." }),
  ]);
});

test.each(["", " {@as combined}"])(
  "a compound part with multiple CSS-derived classes%s reports ambiguity without assigning prose",
  (alias) => {
    const indexed = createIndex(`/** @component card - A card.
 * @part .card__icon.card__label${alias} - Ambiguous.
 */
.card {}
.card__icon.card__label {}`);

    expect(indexed.records[0].entry.parts).toEqual([
      expect.objectContaining({ name: "card__icon" }),
      expect.objectContaining({ name: "card__label" }),
    ]);
    expect(indexed.records[0].entry.parts.every(({ description }) => !description)).toBe(true);
    expect(lintModel(indexed)).toContainEqual(
      expect.objectContaining({ rule: "ambiguous-surface", tag: "part" }),
    );
  },
);

test("part identity ignores classes in ancestor compounds and repeated class selectors", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part .card__label > .card__icon.card__icon - The icon.
 */
.card {}
.card__label {}
.card__label > .card__icon.card__icon {}`);

  expect(indexed.records[0].entry.parts).toContainEqual(
    expect.objectContaining({ name: "card__icon", description: "The icon." }),
  );
  expect(lintModel(indexed)).not.toContainEqual(
    expect.objectContaining({ rule: "ambiguous-surface", tag: "part" }),
  );
});

test.each([".card__icon", ".active.card__icon"])(
  "reports a compound ambiguity when an individual part has an explicit alias on %s",
  (aliasedSelector) => {
    const indexed = createIndex(`/** @component card - A card.
 * @part ${aliasedSelector} {@as glyph} - Icon.
 * @part .card__icon.card__label - Ambiguous.
 */
.card {}
${aliasedSelector} {}
.card__label {}
.card__icon.card__label {}`);

    expect(lintModel(indexed)).toContainEqual(
      expect.objectContaining({ rule: "ambiguous-surface", tag: "part" }),
    );
  },
);

test("a shared state class on an alias doesn't make another part ambiguous", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part .active.card__icon {@as glyph} - Icon.
 * @part .active.card__label - Label.
 */
.card {}
.active.card__icon {}
.active.card__label {}`);

  expect(lintModel(indexed)).not.toContainEqual(
    expect.objectContaining({ rule: "ambiguous-surface", tag: "part" }),
  );
});

test("@part host selectors match CSS with equivalent functional spacing", () => {
  const indexed = createIndex(`/** @component card - A card.
 * @part :host(.icon) {@as host-icon} - The host icon.
 */
:host {}
:host( .icon ) {}`);
  const diagnostics = lintModel(indexed);

  expect(diagnostics.map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("invalid @csspart subjects use the shared surface diagnostic", () => {
  const invalid = createIndex(`/** @component switch - A toggle.
 * @csspart thumb icon - The shadow part.
 */
.switch {}`);
  const diagnostic = lintModel(invalid).find(({ rule }) => rule === "invalid-surface-subject");

  expect(diagnostic).toMatchObject({ tag: "csspart" });
  expect(diagnostic?.message).toContain("Invalid @csspart subject");
  expect(lintModel(invalid).map(({ rule }) => rule)).not.toContain("surface-not-found");
});

test("@csspart subjects resolve CSS identifier escapes against AST names", () => {
  const scopeIndex = createIndex(`/** @component switch - A toggle.
 * @csspart \\74 humb - The knob.
 */
.switch::part(thumb) {}`);
  const diagnostics = lintModel(scopeIndex);

  expect(diagnostics).not.toContainEqual(
    expect.objectContaining({ rule: "invalid-surface-subject" }),
  );
  expect(diagnostics).not.toContainEqual(expect.objectContaining({ rule: "surface-not-found" }));
});

test("reports ambiguous record references for documented shadow parts and pseudo-elements", () => {
  const indexed = createIndex(`/** @component card
 * @csspart thumb - The knob.
 * @pseudo before - Decoration.
 */
.card::part(thumb), .card::before {}
/** @component card */
.other-card {}`);
  const diagnostics = lintModel(indexed).filter(({ rule }) => rule === "ambiguous-reference");

  expect(diagnostics.map(({ tag }) => tag)).toEqual(expect.arrayContaining(["csspart", "pseudo"]));
});

test("surface-not-found flags documented pseudo-elements absent from CSS", () => {
  const missing = createIndex(`/** @component switch - A toggle.
 * @pseudo ::before - Decoration.
 */
.switch {}`);
  const diagnostic = lintModel(missing).find(({ rule }) => rule === "surface-not-found");

  expect(diagnostic?.tag).toBe("pseudo");
  expect(diagnostic?.message).toContain("no matching CSS selector");
  expect(missing.records[0].entry.pseudoElements).toEqual([]);
  expect(
    lintModel(
      createIndex(`/** @component switch - A toggle.
 * @pseudo ::before - Decoration.
 */
.switch::before {}`),
    ).map(({ rule }) => rule),
  ).not.toContain("surface-not-found");
  expect(
    lintModel(
      createIndex(`/** @component switch - A toggle.
 * @pseudo ::before
 */
.switch {}`),
    ).map(({ rule }) => rule),
  ).not.toContain("surface-not-found");
});

test("validates part-qualified pseudo subjects against their owning part", () => {
  const indexed = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before {@as decoration} - Decoration.
 * @pseudo body::after - Missing.
 * @pseudo missing::before - Missing owner.
 */ .card {}
.card__body::before {}`);
  const diagnostics = lintModel(indexed).filter(
    (diagnostic) =>
      diagnostic.tag === "pseudo" &&
      ["invalid-surface-subject", "surface-not-found", "ambiguous-surface"].includes(
        diagnostic.rule,
      ),
  );

  expect(diagnostics).toHaveLength(2);
  expect(diagnostics.every((diagnostic) => diagnostic.rule === "surface-not-found")).toBe(true);
  expect(diagnostics.map((diagnostic) => diagnostic.message).join("\n")).toContain("body::after");
  expect(diagnostics.map((diagnostic) => diagnostic.message).join("\n")).toContain(
    "missing::before",
  );
  expect(lintModel(indexed).map((diagnostic) => diagnostic.rule)).not.toContain(
    "invalid-inline-tag",
  );
});

test("qualified pseudo diagnostics leave root subjects to the root diagnostic", () => {
  const indexed = createIndex(`/** @component card
 * @pseudo ::before - Decoration.
 */ .card::before {}`);
  const info = indexed.records[0];
  const tag = info.authoredDocTags!.find((item) => item.canonicalName === "pseudo")!;
  const lookup = { workspace: { complete: true, sources: [{ index: indexed }] } };

  expect(authoredPartPseudoDiagnostic(info, tag, lookup)).toBeUndefined();
});

test("reports ambiguous record references for qualified part surfaces", () => {
  const indexed = createIndex(`/** @component card
 * @pseudo body::before - Decoration.
 * @cssstate body:disabled - Disabled.
 */ .card {}
.card__body::before, .card__body:disabled {}
/** @component card */ .other {}`);
  const diagnostics = lintModel(indexed).filter(({ rule }) => rule === "ambiguous-reference");

  expect(diagnostics.map(({ tag }) => tag)).toEqual(expect.arrayContaining(["pseudo", "cssstate"]));
});

test("reports undocumented part pseudos at their own CSS rules with qualified scaffolds", () => {
  const indexed = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::after {@private} - Private.
 */
.card {}
.card__body::before {}
.card__body::after {}
.card__footer::before {}`);
  const diagnostics = lintModel(indexed).filter(
    (diagnostic) => diagnostic.rule === "undocumented-surface" && diagnostic.tag === "pseudo",
  );

  expect(diagnostics).toHaveLength(2);
  expect(diagnostics.map((diagnostic) => diagnostic.span?.start.line)).toEqual([6, 8]);
  expect(diagnostics.map((diagnostic) => diagnostic.fix?.edits[0].text)).toEqual([
    expect.stringContaining("@pseudo .card__body::before — TODO."),
    expect.stringContaining("@pseudo .card__footer::before — TODO."),
  ]);
});

test("keeps part pseudo aliases separate from root pseudo annotations", () => {
  const indexed = createIndex(`/** @component card
 * @pseudo ::before {@as decoration} - Root.
 */ .card::before {}`);

  expect(lintModel(indexed)).toContainEqual(
    expect.objectContaining({ tag: "pseudo", rule: "invalid-inline-tag" }),
  );
});

test("reports collisions between pseudo documentation aliases on one part", () => {
  const indexed = createIndex(`/** @component card
 * @pseudo .card__body::before {@as decoration} - Before.
 * @pseudo .card__body::after {@as decoration} - After.
 */ .card {}
.card__body::before, .card__body::after {}`);

  const diagnostics = lintModel(indexed).filter(
    (diagnostic) => diagnostic.tag === "pseudo" && diagnostic.rule === "ambiguous-surface",
  );

  expect(diagnostics).toHaveLength(2);
});

test("checks pseudo aliases against undocumented sibling pseudos", () => {
  const indexed = createIndex(`/** @component card
 * @pseudo .card__body::before {@as decoration} - Before.
 */ .card {}
.card__body::before, .card__body::after {}`);

  expect(lintModel(indexed).filter(({ rule }) => rule === "ambiguous-surface")).toEqual([]);
});

test("checks pseudo alias conflicts against the final valid name for each surface", () => {
  const indexed = createIndex(`/** @component card
 * @pseudo .card__body::before {@as decoration} - Earlier.
 * @pseudo .card__body::before {@as icon} - Later.
 * @pseudo .card__body::after {@as decoration} - Other.
 */ .card {}
.card__body::before, .card__body::after {}`);

  expect(lintModel(indexed).filter(({ rule }) => rule === "ambiguous-surface")).toEqual([]);
});

test("ignores invalid pseudo aliases when checking part alias collisions", () => {
  const indexed = createIndex(`/** @component card
 * @pseudo .card__body::before {@as !} - Before.
 * @pseudo .card__body::after {@as marker} - After.
 */ .card {}
.card__body::before, .card__body::after {}`);

  expect(lintModel(indexed).filter(({ rule }) => rule === "ambiguous-surface")).toEqual([]);
});

test("treats equivalent escaped aliases as conflicts only within the same part", () => {
  const indexed = createIndex(`/** @component card
 * @pseudo .card__body::before {@as decoration} - Before.
 * @pseudo .card__body::after {@as decor\\61 tion} - After.
 * @pseudo .card__footer::before {@as decoration} - Footer.
 */ .card {}
.card__body::before, .card__body::after, .card__footer::before {}`);
  const diagnostics = lintModel(indexed).filter(
    (diagnostic) => diagnostic.tag === "pseudo" && diagnostic.rule === "ambiguous-surface",
  );

  expect(diagnostics).toHaveLength(2);
  expect(
    indexed.records[0].entry.parts.find((part) => part.name === "card__footer")?.pseudoElements,
  ).toMatchObject([{ name: "decoration" }]);
  expect(
    indexed.records[0].entry.parts.find((part) => part.name === "card__body")?.pseudoElements,
  ).toMatchObject([{ name: "after" }, { name: "before" }]);
});

test("pseudo-element subjects are validated and AST-derived pseudo-elements need documentation", () => {
  const invalid = lintModel(
    createIndex(`/** @component switch - A toggle.
 * @pseudo ::before, ::after - Decoration.
 */
.switch {}`),
  ).find(({ rule }) => rule === "invalid-surface-subject");

  expect(invalid).toMatchObject({ tag: "pseudo" });

  const escaped = lintModel(
    createIndex(`/** @component switch - A toggle.
 * @pseudo ::\\62 efore - Decoration.
 */
.switch::before {}`),
  ).filter(({ rule }) => rule === "invalid-surface-subject" || rule === "surface-not-found");

  expect(escaped).toEqual([]);

  const undocumented = lintModel(
    createIndex(`/** @component switch - A toggle. */
.switch::before {}`),
  ).find(({ rule }) => rule === "undocumented-surface");

  expect(undocumented).toMatchObject({ tag: "pseudo" });
  expect(undocumented?.message).toContain('Pseudo-element "::before"');

  expect(
    lintModel(
      createIndex(`/** @component switch - A toggle. */
.switch::before {}`),
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      { pseudo: { "undocumented-surface": "off" } },
    ).map(({ rule }) => rule),
  ).not.toContain("undocumented-surface");

  expect(
    lintModel(
      createIndex(`/** @component switch - A toggle.
 * @pseudo ::before - Decoration.
 */
.switch::before {}`),
    ).map(({ rule }) => rule),
  ).not.toContain("undocumented-surface");
});

test("at-rule surface tags must match AST-derived functions, keyframes, and layers", () => {
  const missing = lintModel(
    createIndex(`/** @component spinner - A spinner.
 * @function --missing - Missing function.
 * @keyframes missing - Missing animation.
 * @layer missing - Missing layer.
 */
.spinner {}`),
  );

  expect(
    missing
      .filter(({ rule }) => rule === "surface-not-found")
      .map(({ tag }) => tag ?? "")
      .sort((a, b) => a.localeCompare(b)),
  ).toEqual(["function", "keyframes", "layer"]);

  const invalid = lintModel(
    createIndex(`/** @component spinner - A spinner.
 * @function spin - Invalid function.
 * @keyframes fade-in, fade-out - Invalid animation.
 * @layer components, - Invalid layer.
 */
.spinner {}`),
  );

  expect(
    invalid
      .filter(({ rule }) => rule === "invalid-surface-subject")
      .map(({ tag }) => tag ?? "")
      .sort((a, b) => a.localeCompare(b)),
  ).toEqual(["function", "keyframes", "layer"]);

  const escapedLayer = createIndex(`/** @component spinner - A spinner.
 * @layer \\63 omponents - Component layer.
 */
@layer components;
.spinner {}`);

  expect(
    lintModel(escapedLayer)
      .filter(({ rule }) => rule === "invalid-surface-subject" || rule === "surface-not-found")
      .map(({ rule }) => rule),
  ).toEqual([]);

  const undocumented = lintModel(
    createIndex(`/** @component spinner - A spinner. */
@function --spin() returns <number> { result: 1; }
@keyframes spin {}
@layer components;
.spinner {}`),
  ).filter(({ rule }) => rule === "undocumented-surface");

  expect(undocumented.map(({ tag }) => tag ?? "").sort((a, b) => a.localeCompare(b))).toEqual([
    "function",
    "keyframes",
    "layer",
  ]);
});

test("validates and documents each layer in a comma-separated subject", () => {
  const layerIndex = createIndex(`/** @component card - A card.
 * @layer theme.dark, theme.light - Themes.
 * @layer missing, theme.extra - Missing and present.
 */
@layer theme.dark, theme.light, theme.extra;
.card {}`);
  const diagnostics = lintModel(layerIndex).filter(({ tag }) => tag === "layer");

  expect(diagnostics.map(({ rule }) => rule)).toEqual(["surface-not-found"]);
  expect(diagnostics[0].message).toContain('"missing"');
  expect(layerIndex.entries[0].layers.map(({ name, description }) => [name, description])).toEqual([
    ["theme.dark", "Themes."],
    ["theme.extra", "Missing and present."],
    ["theme.light", "Themes."],
  ]);
});

test("@scope tags resolve against owned AST occurrences and scope docs are tag-scoped", () => {
  const missing = lintModel(
    createIndex(`/** @component card - A card.
 * @scope (.missing) - Missing scope.
 */
.card {}`),
  ).find(({ rule }) => rule === "surface-not-found");

  expect(missing).toMatchObject({ tag: "scope" });

  const invalid = lintModel(
    createIndex(`/** @component card - A card.
 * @scope (??) - Invalid scope.
 */
.card {}`),
  ).find(({ rule }) => rule === "invalid-surface-subject");

  expect(invalid).toMatchObject({ tag: "scope" });

  const ambiguous = lintModel(
    createIndex(`/** @component card - A card.
 * @scope (.card) - Ambiguous scope.
 */
@scope (.card) { .card {} }
@scope (.card) { .card { color: red; } }`),
  ).find(({ rule }) => rule === "ambiguous-surface");

  expect(ambiguous).toMatchObject({ tag: "scope" });

  const ambiguousSubjectless = lintModel(
    createIndex(`/** @component card - A card.
 * @scope - Ambiguous scope.
 */
@scope (.card) { .card {} }
@scope (.card) { .card { color: red; } }`),
  ).find(({ rule }) => rule === "ambiguous-surface");

  expect(ambiguousSubjectless).toMatchObject({ tag: "scope" });

  const missingSubjectless = lintModel(
    createIndex(`/** @component card - A card.
 * @scope - Missing scope.
 */
.card {}`),
  ).find(({ rule }) => rule === "surface-not-found");

  expect(missingSubjectless).toMatchObject({ tag: "scope" });

  const explicitUnique = createIndex(`/** @component card - A card.
 * @scope (.card) to (.end) - The card's bounded scope.
 */
@scope (.card) to (.end) { .card {} }
.end {}`);

  expect(lintModel(explicitUnique).map(({ rule }) => rule)).not.toContain("surface-not-found");
  expect(explicitUnique.records[0].entry.scopes[0]?.description).toBe("The card's bounded scope.");

  const unique = createIndex(`/** @component card - A card.
 * @scope - Unique scope.
 */
@scope (.card) { .card {} }`);

  expect(lintModel(unique).map(({ rule }) => rule)).not.toContain("surface-not-found");
  expect(unique.records[0].entry.scopes[0]?.description).toBe("Unique scope.");

  expect(
    lintModel(
      createIndex(`/** @component card - A card.
 * @scope (.missing) - Missing scope.
 */
.card {}`),
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      { scope: { "surface-not-found": "off" } },
    ).map(({ rule }) => rule),
  ).not.toContain("surface-not-found");
});

test("scope without a description doesn't diagnose an unmatched occurrence", () => {
  const scopeIndex = createIndex(`/** @component card - A card.
 * @scope (.missing)
 */
.card {}`);
  const rules = lintModel(scopeIndex).map(({ rule }) => rule);

  expect(rules).not.toContain("surface-not-found");
  expect(rules).not.toContain("invalid-surface-subject");
});

test("scope and condition diagnostics distinguish records with the same name but different kinds", () => {
  const distinctKinds = createIndex(`/** @component card
 * @scope - Scope.
 * @scope (.card) - Scope.
 * @media (width > 30rem) - Media.
 */
@scope (.card) { @media (width > 30rem) { .card {} } }
/** @utility card */
.utility-card {}`);
  const diagnostics = lintModel(distinctKinds).filter(
    ({ tag, rule }) => (tag === "scope" || tag === "media") && rule === "ambiguous-reference",
  );

  expect(diagnostics).toEqual([]);

  const duplicate = createIndex(`/** @component card
 * @scope - Scope.
 */
@scope (.card) { .card {} }
/** @component card */
.other-card {}`);

  expect(lintModel(duplicate)).toContainEqual(
    expect.objectContaining({ tag: "scope", rule: "ambiguous-reference" }),
  );
});

test("shadow-part tags without a prose divider don't produce derived-surface diagnostics", () => {
  const shadowPartIndex = createIndex(`/** @component switch - A toggle.
 * @csspart thumb
 */
.switch {}`);
  const rules = lintModel(shadowPartIndex).map(({ rule }) => rule);

  expect(rules).not.toContain("surface-not-found");
  expect(rules).not.toContain("undocumented-surface");
});

test("checkClassUsage flags an unknown modifier and a deprecated one", () => {
  const diagnostics = checkClassUsage(
    [
      { base: "button", tokens: ["button", "-color-danger"], token: "-color-danger" },
      { base: "button", tokens: ["button", "-variant-old"], token: "-variant-old" },
      {
        base: "button",
        tokens: ["button", "-color-secondary"],
        token: "-color-secondary",
      },
    ],
    index,
  );
  const byRule = diagnostics.map((d) => d.rule);

  expect(byRule).toContain("unknown-modifier"); // -color-danger
  expect(byRule).toContain("deprecated-modifier"); // -variant-old
  expect(byRule).not.toContain("__none__");

  const deprecated = diagnostics.find((d) => d.rule === "deprecated-modifier")!;

  expect(deprecated.message).toContain("-color-secondary"); // suggests the canonical
});

test("checkClassUsage does not flag aliased modifiers as deprecated", () => {
  const css = `
/**
 * @component breadcrumb - Breadcrumb navigation.
 * @modifier -size-small {@alias -size-sm}
 */
.breadcrumb {}
.breadcrumb.-size-sm {}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const diagnostics = checkClassUsage(
    [{ base: "breadcrumb", tokens: ["breadcrumb", "-size-small"], token: "-size-small" }],
    idx,
  );
  const rules = diagnostics.map((d) => d.rule);

  expect(rules).not.toContain("deprecated-modifier");
});

test("a concrete usage resolves to a `*` family modifier (AST-derived from a [class*] selector)", () => {
  const css = [
    "/**",
    " * @component alert - An alert.",
    " * @modifier -legacy-icon-* {@deprecated} {@replacement -icon-*}",
    " */",
    ".alert {}",
    '.alert[class*="-icon-"] { background: var(--g); }',
    '.alert[class*="-legacy-icon-"] {}',
  ].join("\n");
  const idx = createIndex(css, { modifierConvention: "rscss" });

  // A concrete instance of the AST-derived `-icon-*` family is known → no unknown-modifier.
  expect(
    checkClassUsage(
      [{ base: "alert", tokens: ["alert", "-icon-arrow"], token: "-icon-arrow" }],
      idx,
    ).map((d) => d.rule),
  ).toEqual([]);
  // A concrete instance of a deprecated family is flagged deprecated.
  expect(
    checkClassUsage(
      [{ base: "alert", tokens: ["alert", "-legacy-icon-star"], token: "-legacy-icon-star" }],
      idx,
    ).map((d) => d.rule),
  ).toContain("deprecated-modifier");
});

test("checkClassUsage flags unknown element and state classes, not documented ones", () => {
  const css = `/**
 * @component card - A surface.
 */
.card {}
.card__title {}
.card__title--active {}
.card.is-open {}`;
  const conv = {
    structure: "suffix" as const,
    separator: "--",
    elementSeparator: "__",
    statePrefixes: ["is-"],
  };
  const idx = createIndex(css, { modifierConvention: conv });
  const rules = (token: string) =>
    checkClassUsage([{ base: "card", tokens: ["card", token], token }], idx).map((d) => d.rule);

  expect(rules("card__title")).toEqual([]); // documented element part
  expect(rules("card__title--active")).toEqual([]); // documented element modifier
  expect(rules("card__bogus")).toEqual(["unknown-part"]);
  expect(rules("is-open")).toEqual([]); // documented state
  expect(rules("is-frobbed")).toEqual(["unknown-state"]);
});

test("checkClassUsage flags disallowed host elements from @element constraints", () => {
  const css = `/**
 * @component button - A button.
 * @element button
 */
.button {}`;
  const idx = createIndex(css);
  const rulesFor = (elementName: string) =>
    checkClassUsage(
      [{ base: "button", tokens: ["button"], token: "button", elementName }],
      idx,
    ).map((d) => d.rule);

  expect(rulesFor("button")).toEqual([]);
  expect(rulesFor("div")).toEqual(["disallowed-element"]);
  // Custom elements are outside the HTML-element vocabulary used by @element.
  expect(rulesFor("x-button")).toEqual([]);
  expect(rulesFor("X-Button")).toEqual([]);
  expect(rulesFor("x-")).toEqual(["disallowed-element"]);
  expect(rulesFor("x-ñ")).toEqual(["disallowed-element"]);
});

test("completions: components with no base, modifiers with a base", () => {
  const components = completeClasses(undefined, index).map((c) => c.label);

  expect(components).toEqual(expect.arrayContaining(["button", "chip"]));

  const modifiers = completeClasses("button", index);

  expect(modifiers.map((c) => c.label)).toEqual(
    expect.arrayContaining(["-color-secondary", "-size-sm", "-variant-old"]),
  );
  expect(modifiers.find((c) => c.label === "-variant-old")?.deprecated).toBe(true);
});

test("completions: a @global record's modifiers are listed after the component's own, sorted last", () => {
  const css = `
/**
 * @component button - Button.
 * @modifier -size-sm — Small.
 */
.button {}
.button.-size-sm {}

/**
 * @utility theme
 * @global
 * @modifier -density-compact — Reduces padding everywhere.
 */
.theme {}
.theme.-density-compact {}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });
  const completions = completeClasses("button", idx);

  expect(completions.map((c) => c.label)).toEqual(["-size-sm", "-density-compact"]);
  expect(completions.find((c) => c.label === "-density-compact")?.documentation).toContain(
    "(global)",
  );

  // Direct modifiers sort before global ones regardless of alphabetical order.
  const direct = completions.find((c) => c.label === "-size-sm")!;
  const global = completions.find((c) => c.label === "-density-compact")!;

  expect(direct.sortText! < global.sortText!).toBe(true);
});

test("completions: a same-named global modifier is deduped, resolved per globalPrecedence", () => {
  const css = `
/**
 * @component button - Button.
 * @modifier -color-secondary — A lower-emphasis action.
 */
.button {}
.button.-color-secondary {}

/**
 * @utility theme
 * @global
 * @modifier -color-secondary {@deprecated} {@replacement -color-primary}
 */
.theme {}
.theme.-color-secondary {}
`;
  // Default ("base"): the component's own definition wins, and the name appears only once.
  const base = createIndex(css, { modifierConvention: "rscss" });
  const baseCompletions = completeClasses("button", base);

  expect(baseCompletions.map((c) => c.label)).toEqual(["-color-secondary"]);
  expect(baseCompletions[0].deprecated).toBe(false);

  // "global": the global record's (deprecated) definition wins instead, still deduped to one item.
  const configuration = new CssDocConfiguration();
  configuration.setGlobalPrecedence("global");
  configuration.setModifierConvention("rscss");
  const preferGlobal = createIndex(css, { modifierConvention: "rscss", configuration });
  const globalCompletions = completeClasses("button", preferGlobal);

  expect(globalCompletions.map((c) => c.label)).toEqual(["-color-secondary"]);
  expect(globalCompletions[0].deprecated).toBe(true);
});

test("conflicting-global-modifier severity is configurable (default warn, off/error)", () => {
  const css = `
/**
 * @component button - Button.
 * @modifier -color-secondary — A lower-emphasis action.
 */
.button {}
.button.-color-secondary {}

/**
 * @utility theme
 * @global
 * @modifier -color-secondary — Themed override.
 */
.theme {}
.theme.-color-secondary {}
`;
  const idx = createIndex(css, { modifierConvention: "rscss" });

  const byDefault = lintModel(idx).filter((d) => d.rule === "conflicting-global-modifier");

  expect(byDefault).toHaveLength(1);
  expect(byDefault[0].severity).toBe("warning");

  expect(
    lintModel(idx, resolveRuleSeverities({ "conflicting-global-modifier": "off" })).filter(
      (d) => d.rule === "conflicting-global-modifier",
    ),
  ).toHaveLength(0);

  const errored = lintModel(
    idx,
    resolveRuleSeverities({ "conflicting-global-modifier": "error" }),
  ).filter((d) => d.rule === "conflicting-global-modifier");

  expect(errored).toHaveLength(1);
  expect(errored[0].severity).toBe("error");
});

test("hover and definition resolve a modifier to its docs and its rule location", () => {
  const hover = hoverForClass("button", "-color-secondary", index);

  expect(hover?.contents).toContain("A lower-emphasis action.");

  const def = definitionForClass("button", "-color-secondary", index);

  expect(def?.file).toBe("components.css");
  expect(def?.span.start.line).toBe(8); // the .button.-color-secondary rule
});

test("modifier hovers and definitions prefer exact names and fall back to dynamic families", () => {
  const css = [
    "/**",
    " * @component card",
    " * @modifier card--* - Size family.",
    " * @modifier card--small - Small size.",
    " */",
    ".card {}",
    ".card--aaaa {}",
    ".card--small {}",
  ].join("\n");
  const start = css.indexOf("aaaa");
  const idx = createIndex(css, {
    file: "card.css",
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(hoverForClass("card", "card--small", idx)?.contents).toContain("Small size.");
  expect(hoverForClass("card", "card--large", idx)?.contents).toContain("Size family.");
  expect(definitionForClass("card", "card--small", idx)?.span.start.line).toBe(8);
  expect(definitionForClass("card", "card--large", idx)?.span.start.line).toBe(7);
});

test("attribute-family usages resolve to their documentation and source rule", () => {
  const css = [
    "/** @component card",
    ' * @modifier [data-variant="*"] - Visual variant.',
    " */",
    ".card {}",
    ".card[data-variant=aaaa] {}",
  ].join("\n");
  const start = css.indexOf("aaaa");
  const idx = createIndex(css, {
    file: "card.css",
    modifierConvention: { structure: "attribute", separator: "data-" },
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });
  const token = '[data-variant="large"]';

  expect(hoverForClass("card", token, idx)?.contents).toContain("Visual variant.");
  expect(definitionForClass("card", token, idx)?.span.start.line).toBe(5);
  expect(checkClassUsage([{ base: "card", tokens: ["card"], token }], idx)).toEqual([]);
  expect(lintModel(idx).filter((diagnostic) => diagnostic.rule === "unknown-modifier")).toEqual([]);
  expect(lintModel(idx).filter((diagnostic) => diagnostic.tag === "modifier")).toEqual([]);
});

test("var(--…) completions include declared custom properties", () => {
  const props = completeCustomProperties(index).map((c) => c.label);

  expect(props).toContain("--chip-bg");
});

test("rule severities: unknown-modifier defaults to warn (BEM), and is off/error configurable", () => {
  const bem = createIndex(
    `/**\n * @component card - A surface.\n */\n.card { color: red; }\n.card--featured { color: blue; }`,
  );
  const usage = [{ base: "card", tokens: ["card", "card--danger"], token: "card--danger" }];

  // Default: the undocumented BEM modifier warns.
  const def = checkClassUsage(usage, bem);

  expect(def.find((d) => d.rule === "unknown-modifier")?.severity).toBe("warning");

  // off → silenced entirely.
  expect(checkClassUsage(usage, bem, resolveRuleSeverities({ "unknown-modifier": "off" }))).toEqual(
    [],
  );

  // error → upgraded.
  const errored = checkClassUsage(
    usage,
    bem,
    resolveRuleSeverities({ "unknown-modifier": "error" }),
  );

  expect(errored.find((d) => d.rule === "unknown-modifier")?.severity).toBe("error");

  // An unrelated class on an unknown base is never a candidate.
  expect(checkClassUsage([{ base: undefined, tokens: ["mt-4"], token: "mt-4" }], bem)).toEqual([]);
});

test("component hover card: full renders every present facet, compact shows counts", () => {
  const css = [
    "/**",
    " * @component button - The primary action control.",
    " * @remarks a11y - Give icon-only buttons an aria-label.",
    " * @modifier button--secondary — A lower-emphasis action.",
    " * @modifier button--ghost {@deprecated} {@replacement button--secondary}",
    " * @part .button__icon — A leading glyph.",
    " * @property --button-radius — The corner radius.",
    " * @example -",
    " * ```html",
    ' * <button class="button">Save</button>',
    " * ```",
    " */",
    ".button {}",
    ".button--secondary {}",
    ".button--ghost {}",
    ".button__icon {}",
    '@property --button-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }',
  ].join("\n");
  const idx = createIndex(css); // BEM default
  const full = hoverForClass("button", "button", idx, "full")?.contents ?? "";

  // Markdown structure with codicons; names get symbol-category colour spans, descriptions stay prose.
  expect(full).toContain(
    '$(symbol-class) <code style="color:var(--vscode-symbolIcon-classForeground);">.button</code>',
  );
  expect(full).toContain("**$(symbol-property) Modifiers**");
  expect(full).toContain(
    '- <code style="color:var(--vscode-symbolIcon-fieldForeground);">.button--secondary</code> — A lower-emphasis action.',
  );
  expect(full).toContain("**$(symbol-field) Parts**");
  // The `<length>` syntax links out to its MDN reference page.
  expect(full).toContain(
    '- <code style="color:var(--vscode-symbolIcon-variableForeground);">--button-radius</code>: [`<length>`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) ([spec](https://drafts.csswg.org/css-values-4/#length-value)) (initial `4px`) — The corner radius.',
  );
  // Accessibility renders; a deprecated modifier gets the themed HTML accent.
  expect(full).toContain("Give icon-only buttons an aria-label.");
  expect(full).toContain(
    '<span style="color:var(--vscode-editorWarning-foreground);">deprecated</span>',
  );
  // Only genuine code is fenced — the @example, language-sniffed to html.
  expect(full).toContain("**$(book) Example**");
  expect(full).toContain('```html\n<button class="button">Save</button>\n```');

  const compact = hoverForClass("button", "button", idx, "compact")?.contents ?? "";

  expect(compact).not.toContain("Modifiers**");
  expect(compact).toContain("2 modifiers");
});

test("portable component hovers retain sections and examples without VS Code markup", () => {
  const idx = createIndex(`
/** @component button - Click to submit.
 * @modifier button--quiet — A quieter action.
 * @example -
 * \`\`\`html
 * <button class="button">Save</button>
 * \`\`\`
 */
.button {}
.button--quiet {}
`);
  const card = hoverForClass(
    "button",
    "button",
    idx,
    "full",
    undefined,
    undefined,
    undefined,
    "markdown",
  )?.contents;

  expect(card).toContain("`.button`");
  expect(card).toContain("**Modifiers**");
  expect(card).toContain("`.button--quiet`");
  expect(card).toContain('```html\n<button class="button">Save</button>\n```');
  expect(card).not.toContain("$(");
  expect(card).not.toContain("--vscode-");
});

test("hover custom detail: per-section on/off/auto", () => {
  const css = [
    "/**",
    " * @component button - The primary action control.",
    " * @modifier button--secondary — A lower-emphasis action.",
    " * @part .button__icon — A leading glyph.",
    " */",
    ".button {}",
    ".button--secondary {}",
    ".button__icon {}",
  ].join("\n");
  const idx = createIndex(css);
  const custom =
    hoverForClass("button", "button", idx, "custom", {
      modifiers: "off", // hidden even though it has content
      see: "on", // forced on even though it's empty → placeholder
    })?.contents ?? "";

  expect(custom).not.toContain("Modifiers**"); // off
  expect(custom).toContain("**$(symbol-field) Parts**"); // auto (default) + has content
  expect(custom).toContain("**$(references) See also**\n_—_"); // on + empty → placeholder
});

test("hover sectionOrder: reorders sections and drops unlisted ones", () => {
  const css = [
    "/**",
    " * @component button - The primary action control.",
    " * @remarks a11y - Give icon-only buttons an aria-label.",
    " * @modifier button--secondary — A lower-emphasis action.",
    " * @part .button__icon — A leading glyph.",
    " */",
    ".button {}",
    ".button--secondary {}",
    ".button__icon {}",
  ].join("\n");
  const idx = createIndex(css);
  const contents =
    hoverForClass("button", "button", idx, "full", undefined, ["parts", "modifiers"])?.contents ??
    "";

  // Parts renders before Modifiers (reversed from the default), and unlisted sections are dropped.
  expect(contents.indexOf("**$(symbol-field) Parts**")).toBeLessThan(
    contents.indexOf("**$(symbol-property) Modifiers**"),
  );
  expect(contents).not.toContain("$(accessibility)"); // accessibility not in the order → dropped
  // The fixed header still leads.
  expect(contents.startsWith("$(symbol-class)")).toBe(true);
});

test("lintModel flags @ref values that have no matching annotation legend row", () => {
  const css = [
    "/**",
    " * @component card - A card.",
    " * @annotation 1 - Keep focus ring.",
    " * @ref 2",
    " */",
    ".card {}",
  ].join("\n");
  const cardIndex = createIndex(css);
  cardIndex.entries[0].refs.push({ ref: "named" });
  const diagnostics = lintModel(cardIndex).filter((d) => d.rule === "unknown-annotation-ref");

  expect(diagnostics.map((d) => d.message)).toEqual([
    '@ref 2 has no matching annotation in "card".',
    '@ref named has no matching annotation in "card".',
  ]);
});

test("readonly/frozen and sealed checks use declaration values and ruleOptions", () => {
  const css = [
    "/**",
    " * @component card - A card.",
    " * @readonly",
    " * @sealed",
    " */",
    ".card { color: red; padding: unset; margin: inherit; }",
    ".card { color: blue; }",
  ].join("\n");
  const base = lintModel(createIndex(css));

  expect(base.map((d) => d.rule)).toContain("readonly-redefinition");
  expect(base.map((d) => d.rule)).toContain("sealed-reset-value");

  // With allowInherit + compat mode, `inherit` no longer flags and compat limits reset checks.
  const compat = lintModel(createIndex(css), undefined, undefined, undefined, undefined, {
    values: { allowInherit: true },
    sealed: { mode: "compat" },
  });

  expect(compat.some((d) => d.rule === "sealed-reset-value" && d.message.includes("inherit"))).toBe(
    false,
  );
});
