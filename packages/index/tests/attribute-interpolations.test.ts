import { expect, test } from "vite-plus/test";

import { createIndex } from "../src/index.ts";

test("derives and documents a dynamic attribute modifier family", () => {
  const css = [
    "/** @component card",
    ' * @modifier [data-variant="*"] - Visual variant.',
    " */",
    ".card {}",
    ".card[data-variant=aaaa] {}",
  ].join("\n");
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    modifierConvention: { structure: "attribute", separator: "data-" },
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.entries[0].modifiers).toMatchObject([
    { name: 'data-variant="*"', prop: "variant", pattern: true, description: "Visual variant." },
  ]);
  expect(index.isModifier(".card", '[data-variant="large"]')).toBe(true);
  expect(index.isModifier(".card", '[data-other="large"]')).toBe(false);
  expect(index.records[0].memberSpans.has('modifier:data-variant="*"')).toBe(true);
});

test("does not derive families from foreign or dynamic attribute names", () => {
  const css = [
    "/** @component card */ .card {}",
    ".other[data-variant=aaaa] {}",
    ".card[data-bbbb=wide] {}",
    ".card[data-variant*=cccc] {}",
  ].join("\n");
  const interpolations = ["aaaa", "bbbb", "cccc"].map((text) => {
    const start = css.indexOf(text);
    return { start, end: start + 4, kind: "dynamic" as const };
  });
  const index = createIndex(css, {
    modifierConvention: { structure: "attribute", separator: "data-" },
    interpolations,
  });

  expect(index.entries[0].modifiers).toEqual([]);
});

test("keeps literal stars and attribute operators distinct from dynamic families", () => {
  const css =
    '/** @component card */ .card {} .card[data-variant="*"] {} .card[data-size*="wide"] {}';
  const index = createIndex(css, {
    modifierConvention: { structure: "attribute", separator: "data-" },
  });

  expect(index.isModifier(".card", '[data-variant="large"]')).toBe(false);
  expect(index.isModifier(".card", '[data-size-extra="wide"]')).toBe(false);
  expect(index.isModifier(".card", '[data-variant="*"]')).toBe(true);
  expect(index.entries[0].modifiers.find(({ name }) => name === 'data-variant="*"')).toMatchObject({
    value: "*",
  });
});

test.each([
  ['.card[data-variant="*"] {}', ".card[data-variant=aaaa] {}"],
  [".card[data-variant=aaaa] {}", '.card[data-variant="*"] {}'],
])("combines literal and dynamic attribute evidence in either order", (first, second) => {
  const css = `/** @component card */ .card {} ${first} ${second}`;
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    modifierConvention: { structure: "attribute", separator: "data-" },
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.entries[0].modifiers).toMatchObject([
    { name: 'data-variant="*"', prop: "variant", pattern: true },
  ]);
  expect(index.entries[0].modifiers[0].value).toBeUndefined();
  expect(index.isModifier(".card", '[data-variant="*"]')).toBe(true);
  expect(index.isModifier(".card", '[data-variant="large"]')).toBe(true);
});

test("does not attach a foreign authored selector to a dynamic attribute family", () => {
  const css = [
    "/** @component card",
    ' * @modifier .other[data-variant="*"] - Foreign prose.',
    " */",
    ".card {} .card[data-variant=aaaa] {}",
  ].join("\n");
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    modifierConvention: { structure: "attribute", separator: "data-" },
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.entries[0].modifiers).toMatchObject([{ name: 'data-variant="*"', pattern: true }]);
  expect(index.entries[0].modifiers[0].description).toBeUndefined();
});

test("keeps only a stable attribute value prefix", () => {
  const css = '/** @component card */ .card {} .card[data-variant="size-aaaa-end"] {}';
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    modifierConvention: { structure: "attribute", separator: "data-" },
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.entries[0].modifiers).toMatchObject([
    { name: 'data-variant="size-*"', prop: "variant", pattern: true },
  ]);
  expect(index.isModifier(".card", '[data-variant="size-large"]')).toBe(true);
  expect(index.isModifier(".card", '[data-variant="large"]')).toBe(false);
});

test("does not derive families from unstable escapes or attribute flags", () => {
  const css = String.raw`/** @component card */ .card {}
.card[data-variant="\3aaaa"] {}
.card[data-variant=bbbb i] {}`;
  const interpolations = ["aaaa", "bbbb"].map((text) => {
    const start = css.indexOf(text);
    return { start, end: start + 4, kind: "dynamic" as const };
  });
  const index = createIndex(css, {
    modifierConvention: { structure: "attribute", separator: "data-" },
    interpolations,
  });

  expect(index.entries[0].modifiers).toEqual([]);
});
