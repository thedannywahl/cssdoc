import { expect, test } from "vite-plus/test";

import { ampStaysAtScope } from "../../src/parse/scope.ts";

test.each([
  ['&[data-mode="a > b"]', true],
  ["&:is(:not(.a, .b), .c)", true],
  [":scope:not(.a > .b)", true],
  ["&:is(.a, .b) > .child", false],
  [".child &", false],
  [":scope-other", false],
])("scope-root tracking classifies %s", (selector, expected) => {
  expect(ampStaysAtScope(selector)).toBe(expected);
});
