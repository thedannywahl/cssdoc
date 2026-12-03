import { expect, test } from "vite-plus/test";

import { createSelectorSubjectMatcher } from "../src/selector-normalization.ts";
import { matchSelectorSubject, selectorKey } from "../src/selectors.ts";

test.each([
  [".icon", [String.raw`.button > .\69 con:hover`], "part", "found"],
  ['[data-size="big"]', [".button[data-size = big]"], "modifier", "found"],
  [".button > .icon", [".button>.icon:hover"], "part", "found"],
  [".button:is(.small, .large)", [".button:is(.small,.large)"], "part", "found"],
  [".icon", ['.button[data-label=".icon"]'], "part", "missing"],
  [".icon", [".button:not(.icon)"], "part", "missing"],
  [".icon", [".button:is(.active, :not(.icon))"], "part", "missing"],
  [".icon", [".button:not(.other):is(.icon)"], "part", "found"],
  [".button .icon", [".button>.icon"], "part", "missing"],
  ["[broken=", [".button"], "part", "unavailable"],
  [".icon", [".button["], "part", "unavailable"],
] as const)("matches %s against CSS selector ASTs", (subject, selectors, kind, expected) => {
  expect(matchSelectorSubject(subject, selectors, kind)).toBe(expected);
});

test("indexed matching preserves selector and unsupported-syntax semantics", () => {
  const selectors = [
    ".button:not(.hidden):is(.active, .ready)",
    ".button > .icon:hover",
    ".button[data-size=big]",
    ".broken[",
  ];
  const indexed = createSelectorSubjectMatcher(selectors);
  for (const [subject, kind] of [
    [".hidden", "part"],
    [".active", "part"],
    [".button > .icon", "part"],
    ['[data-size="big"]', "modifier"],
    [".absent", "part"],
    ["[broken=", "modifier"],
  ] as const) {
    expect(indexed(subject, kind)).toBe(matchSelectorSubject(subject, selectors, kind));
  }
});

test("cached selector identities retain kind and aren't changed by callers", () => {
  const first = selectorKey(".button .icon", "part");
  expect(first).toEqual({ status: "valid", key: ".button .icon" });
  if (first.status !== "valid") throw new Error("Expected a valid selector");
  first.key = "changed";
  expect(selectorKey(".button .icon", "part")).toEqual({
    status: "valid",
    key: ".button .icon",
  });
  expect(selectorKey(".button .icon", "modifier")).toEqual({ status: "invalid" });
});
