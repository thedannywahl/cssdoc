import { expect, test } from "vite-plus/test";

import { matchSelectorSubject } from "../src/selectors.ts";

test.each([
  [".icon", [String.raw`.button > .\69 con:hover`], "part", "found"],
  ['[data-size="big"]', [".button[data-size = big]"], "modifier", "found"],
  [".button > .icon", [".button>.icon:hover"], "part", "found"],
  [":is(.small, .large)", [".button:is(.small,.large)"], "part", "found"],
  [".icon", ['.button[data-label=".icon"]'], "part", "missing"],
  [".button .icon", [".button>.icon"], "part", "missing"],
  ["[broken=", [".button"], "part", "unavailable"],
  [".icon", [".button["], "part", "unavailable"],
] as const)("matches %s against CSS selector ASTs", (subject, selectors, kind, expected) => {
  expect(matchSelectorSubject(subject, selectors, kind)).toBe(expected);
});
