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
