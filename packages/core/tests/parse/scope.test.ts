import { expect, test } from "vite-plus/test";

import {
  ampStaysAtScope,
  neutralizeAmp,
  scopeMatchesBase,
  scopePreludeBase,
} from "../../src/parse/scope.ts";

test.each([
  ['&[data-mode="a > b"]', true],
  ["&:is(:not(.a, .b), .c)", true],
  [":scope:not(.a > .b)", true],
  ["&:is(.a, .b) > .child", false],
  [".child &", false],
  [":scope-other", false],
  ["&:is(", false],
])("scope-root tracking classifies %s", (selector, expected) => {
  expect(ampStaysAtScope(selector)).toBe(expected);
});

test("resolves only simple scope roots and their compound record bases", () => {
  expect(scopePreludeBase(" (.card) ")).toBe("card");
  expect(scopePreludeBase("(.card, .other)")).toBeUndefined();
  expect(scopeMatchesBase("card", "card.selected")).toBe(true);
  expect(scopeMatchesBase("card", "card-other")).toBe(false);
  expect(scopeMatchesBase(undefined, "card")).toBe(false);
  expect(neutralizeAmp("&:scope > .part")).toBe(" > .part");
});
