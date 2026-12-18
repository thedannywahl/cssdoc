import { expect, test } from "vite-plus/test";

import { parseCssDocs } from "../../src/parse.ts";

test("authored replacement metadata sets the modifier's canonical", () => {
  const [comp] = parseCssDocs(
    `/**\n * @component alert\n * @modifier -variant-error {@deprecated} {@replacement -color-danger}\n */\n` +
      `.alert.-variant-error { color: red; }\n.alert.-color-danger {}`,
    { modifierConvention: "rscss" },
  );
  const alias = comp.modifiers.find((m) => m.name === "-variant-error")!;

  expect(alias.deprecated?.canonical).toBe("-color-danger");
});

test("authored alias metadata sets the modifier's alias canonical", () => {
  const [comp] = parseCssDocs(
    `/**\n * @component breadcrumb\n * @modifier -size-small {@alias -size-sm}\n */\n` +
      `.breadcrumb.-size-sm { font-size: 0.875rem; }\n.breadcrumb.-size-small {}`,
    { modifierConvention: "rscss" },
  );
  const alias = comp.modifiers.find((m) => m.name === "-size-small")!;

  expect(alias.alias?.canonical).toBe("-size-sm");
});

test("an authored `@alias` cannot promote an unrecognized modifier under the default convention", () => {
  const [comp] = parseCssDocs(
    `/**\n * @component breadcrumb\n * @modifier -size-small {@alias -size-sm}\n */\n` +
      `.breadcrumb.-size-sm { font-size: 0.875rem; }\n.breadcrumb.-size-small {}`,
  );
  const alias = comp.modifiers.find((m) => m.name === "-size-small")!;

  expect(alias.alias).toBeUndefined();
});

test("an authored interaction marker does not create an unbacked modifier", () => {
  const [comp] = parseCssDocs(
    `/**\n * @component progress-circle\n` +
      ` * @modifier -should-animate {@interaction} — Toggled by JS while the ring grows.\n */\n` +
      `.progress-circle {}`,
    { modifierConvention: "rscss" },
  );

  expect(comp.modifiers.find((m) => m.name === "-should-animate")).toBeUndefined();
});

test("an `@interaction` marker also merges onto an AST-matched modifier", () => {
  const [comp] = parseCssDocs(
    `/**\n * @component progress-circle\n` +
      ` * @modifier -should-animate {@interaction} — Toggled while the ring grows.\n */\n` +
      `.progress-circle {}\n.progress-circle.-should-animate {}`,
    { modifierConvention: "rscss" },
  );
  const mod = comp.modifiers.find((m) => m.name === "-should-animate")!;

  expect(mod.interaction).toBe(true);
});

test("authored `@affects` blocks attach targets to a CSS-backed modifier", () => {
  const [comp] = parseCssDocs(
    `/**\n * @component table\n` +
      ` * @affects modifier(.-layout-stacked) -> table-cell#pseudo-element(::before) — Adds a label via ::before.\n */\n` +
      `.table {}\n.table.-layout-stacked {}`,
    { modifierConvention: "rscss" },
  );
  const mod = comp.modifiers.find((m) => m.name === "-layout-stacked")!;

  expect(mod.affects).toEqual([
    { target: "table-cell#pseudo-element(::before)", description: "Adds a label via ::before." },
  ]);
});

test("@affects keeps ordered references on renamed modifiers without inventing sources", () => {
  const [entry] = parseCssDocs(`/** @component table
 * @modifier .table--stacked {@as stacked} - Stacks rows.
 * @affects modifier(.table--stacked) -> component:cell#pseudo-element(::before), provider(ui, "cards,wide.css")::component:cell - Adds labels.
 * @affects modifier(.table--stacked) -> component:caption - Changes caption.
 * @affects modifier(.table--missing) -> component:cell - Missing source.
 */
.table {}
.table--stacked {}`);

  expect(entry.modifiers).toHaveLength(1);
  expect(entry.modifiers[0]).toMatchObject({
    name: "stacked",
    selector: ".table--stacked",
    affects: [
      { target: "component:cell#pseudo-element(::before)", description: "Adds labels." },
      { target: 'provider(ui, "cards,wide.css")::component:cell', description: "Adds labels." },
      { target: "component:caption", description: "Changes caption." },
    ],
  });
});

test("@affects attaches to a CSS-backed part modifier by selector after renaming", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @modifier .card__body--compact {@as condensed} - Compact body.
 * @affects modifier(.card__body--compact) -> card#part(.card__body) - Shrinks the body.
 * @affects modifier(.card__body--missing) -> card - Missing modifier.
 */
.card {}
.card__body {}
.card__body--compact {}`);

  expect(entry.modifiers).toEqual([]);
  expect(entry.parts[0].modifiers).toMatchObject([
    {
      name: "condensed",
      selector: ".card__body--compact",
      affects: [{ target: "card#part(.card__body)", description: "Shrinks the body." }],
    },
  ]);
});
