import { expect, test } from "vite-plus/test";

import { parseCssDocs } from "../src/index.ts";

test("suffix modifiers come from class nodes, not attribute text", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n` +
      `.card[data-label=".card--fake"] {}\n` +
      `.card\\2d \\2d active {}\n.card--long\\.name {}`,
  );

  expect(card.modifiers.map((modifier) => modifier.name)).toEqual([
    "card--active",
    "card--long.name",
  ]);
  expect(card.modifiers[1].selector).toBe(String.raw`.card--long\.name`);
});

test("class-attribute families require a real attribute attached to the base", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n` +
      `.card[data-label=".card[class*='--fake-']"] {}\n` +
      `.card[class*="--icon-"] {}`,
  );

  expect(card.modifiers).toMatchObject([{ name: "--icon-*", prop: "icon", pattern: true }]);
  expect(card.modifiers[0].selector).toBeUndefined();
});

test("nested pseudo functions do not obscure a real modifier or part", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n` +
      `.card--wide:not(:is(.other)) {}\n.card__title:not(:is(.other)) {}`,
  );

  expect(card.modifiers.map((modifier) => modifier.name)).toEqual(["card--wide"]);
  expect(card.parts.map((part) => part.name)).toEqual(["card__title"]);
});

test("chained modifiers come from class nodes, not attribute text", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n` +
      `.card[data-label=".card.-fake"] {}\n` +
      `.card.\\2d big {}\n.card.-long\\.name {}\n.card:hover.-small {}\n` +
      `.card.other.-fake {}\n.card.-first.-second {}`,
    { modifierConvention: "rscss" },
  );

  expect(card.modifiers.map((modifier) => modifier.name).sort()).toEqual([
    "-big",
    "-first",
    "-long.name",
    "-second",
    "-small",
  ]);
  expect(card.modifiers.find((modifier) => modifier.name === "-long.name")?.selector).toBe(
    String.raw`.-long\.name`,
  );
});

test("chained modifiers retain scope, state, and class-attribute boundaries", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n` +
      `@scope (.card) { &.-open {} :scope.-closed {} }\n` +
      `.card.is-active.-wide {}\n.card[class*="-size-"] {}\n` +
      `.card .child.-not-root {}`,
    { modifierConvention: { structure: "chained", separator: "", statePrefixes: ["is-"] } },
  );

  expect(card.modifiers.map((modifier) => modifier.name).sort()).toEqual([
    "-closed",
    "-open",
    "-size-*",
    "-wide",
  ]);
  expect(card.states.map((state) => state.name)).toContain("is-active");
});

test("attribute modifiers come from attributes attached to the record base", () => {
  const [card] = parseCssDocs(
    `/** @component card */\n.card {}\n` +
      `.card[title='.card[data-variant="fake"]'] {}\n` +
      `.card:not(:is(.other))[data-variant="real"] {}\n` +
      `.c\\61 rd[data-loading] {}`,
    { modifierConvention: { structure: "attribute", separator: "data-" } },
  );

  expect(card.modifiers.map((modifier) => modifier.name).sort()).toEqual([
    "data-loading",
    'data-variant="real"',
  ]);
});

test("rejects interpolation ranges outside the parsed source", () => {
  const css = "/** @component card */ .card {}";

  expect(() =>
    parseCssDocs(css, { interpolations: [{ start: 0, end: css.length + 1, kind: "dynamic" }] }),
  ).toThrow(/Interpolation ranges/u);
  expect(() =>
    parseCssDocs(css, {
      interpolations: [
        { start: 2, end: 4, kind: "dynamic" },
        { start: 3, end: 5, kind: "dynamic" },
      ],
    }),
  ).toThrow(/non-overlapping/u);
});
