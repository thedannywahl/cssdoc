import { expect, test } from "vite-plus/test";

import { literalMarkdownText } from "../src/prose-text.ts";

test("escapes ASCII punctuation without changing prose, Unicode, or line endings", () => {
  expect(literalMarkdownText("Hi *there* [x] @user\né & 😀")).toBe(
    "Hi &#42;there&#42; &#91;x&#93; &#64;user\né &#38; 😀",
  );
  expect(literalMarkdownText("")).toBe("");
});
