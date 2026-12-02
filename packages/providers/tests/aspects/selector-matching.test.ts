import { expect, test } from "vite-plus/test";

import { selectorDefines } from "../../src/index.ts";

test.each([
  ['[class~="button--busy"]', ".button--busy", true],
  ['[class="button--busy"]', ".button--busy", true],
  ['[class*="--busy"]', ".button--busy", true],
  ['[class$="busy"]', ".button--busy", true],
  ['[class^="button"]', ".button--busy", false],
  ['[class*="--busy"]', ".button--icon-*", false],
  ['[class*="--icon-"]', ".button--icon-*", true],
  ['[class$="icon-"]', ".button--icon-*", true],
  ['[class~="button--icon-search"]', ".button--icon-*", true],
  ["[class~='button--busy']", ".button--busy", true],
  ["[class~=button--busy]", ".button--busy", true],
  ['[class=""]', ".button--busy", false],
  ['[class*="button--icon-search"]', ".button--icon-*", true],
  ['[data-size="large"]', '[data-size="large"]', true],
] as const)("checks selector %s against %s", (source, selector, expected) => {
  expect(selectorDefines(source, selector)).toBe(expected);
});
