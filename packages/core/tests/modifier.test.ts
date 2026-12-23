import { expect, test } from "vite-plus/test";

import { ModifierMatcher, resolveModifierConvention } from "../src/modifier.ts";

test("classifies and renders BEM modifiers, element usages, and unrelated classes", () => {
  const matcher = new ModifierMatcher(resolveModifierConvention("bem"));

  expect(matcher.selectorFor("card--large")).toBe(".card--large");
  expect(matcher.usageKind(".card--large", "card")).toBe("modifier");
  expect(matcher.usageKind("card__title", "card")).toBe("element");
  expect(matcher.usageKind("other", "card")).toBeUndefined();
  expect(matcher.looksLikeUsage("card--large")).toBe(true);
  expect(matcher.looksLikeUsage("card")).toBe(false);
  expect(matcher.matchesModifier("card--size-*", "card--size-large")).toBe(true);
  expect(matcher.matchesModifier("card--size-*", "other--size-large")).toBe(false);
});

test("collects BEM elements and deduplicates their modifiers", () => {
  const matcher = new ModifierMatcher(resolveModifierConvention("bem"));
  const elements = matcher.elementsIn(
    ".card__title.card__title--large, .card__title--large, .card__title--small, .card__icon",
    "card",
  );

  expect(elements).toMatchObject([
    {
      name: "card__title",
      modifiers: [{ name: "card__title--large" }, { name: "card__title--small" }],
    },
    { name: "card__icon", modifiers: [] },
  ]);
  expect(
    new ModifierMatcher(resolveModifierConvention("rscss")).elementsIn(".card__title", "card"),
  ).toEqual([]);
  expect(
    new ModifierMatcher({ structure: "suffix", separator: "--" }).elementsIn(
      ".card__title",
      "card",
    ),
  ).toEqual([]);
});

test("classifies chained states separately from modifiers and their base", () => {
  const matcher = new ModifierMatcher(
    resolveModifierConvention({
      structure: "chained",
      separator: "-",
      statePrefixes: ["is-"],
      statePseudoClasses: [],
      pseudoElements: [],
    }),
  );

  expect(matcher.usageKind("is-open", "card")).toBe("state");
  expect(matcher.usageKind("-large", "card")).toBe("modifier");
  expect(matcher.usageKind("card", "card")).toBeUndefined();
  expect(matcher.statesIn(".card.is-open.is-open", "card")).toEqual([{ name: "is-open" }]);
  expect(matcher.pseudoStatesIn(".card:disabled")).toEqual([]);
  expect(matcher.pseudoElementsIn(".card::before")).toEqual([]);
});

test("recognizes CUBE attribute expressions and normalizes their quotes", () => {
  const matcher = new ModifierMatcher(
    resolveModifierConvention({ structure: "attribute", separator: "data-" }),
  );

  expect(matcher.normalizeMember("[data-variant='ghost']")).toBe('data-variant="ghost"');
  expect(matcher.normalizeMember("[data-variant = 'ghost']")).toBe('data-variant="ghost"');
  expect(matcher.selectorFor('data-variant="ghost"')).toBe('[data-variant="ghost"]');
  expect(matcher.usageKind("[data-variant='ghost']", "card")).toBe("modifier");
  expect(matcher.usageKind('[aria-label="card"]', "card")).toBeUndefined();
  expect(matcher.modifiersIn('.card[data-variant="ghost"][aria-label="card"]', "card")).toEqual([
    { name: 'data-variant="ghost"', prop: "variant", value: "ghost" },
  ]);
});

test("derives concrete and wildcard class-attribute modifiers only when appropriate", () => {
  const matcher = new ModifierMatcher(resolveModifierConvention("rscss"));

  expect(
    matcher.modifiersIn(
      '.card[class*="-icon-"][class$="-end"][class~="-selected"][class^="-skip"][class*="layout"][class*="-"]',
      "card",
    ),
  ).toEqual([
    { name: "-icon-*", prop: "icon", pattern: true },
    { name: "*-end", prop: "-end", pattern: true },
    { name: "-selected", prop: "selected" },
  ]);
});

test("prefers non-empty separators before the empty-separator fallback", () => {
  const matcher = new ModifierMatcher({ structure: "chained", separator: ["", "-"] });

  expect(matcher.modifiersIn('.card[class*="-"][class*="word"]', "card")).toEqual([
    { name: "word*", prop: "word", pattern: true },
  ]);
});
