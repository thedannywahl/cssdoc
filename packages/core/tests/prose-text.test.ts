import { expect, test } from "vite-plus/test";

import { unclosedMarkdownFenceRange } from "../src/inline.ts";
import { literalMarkdownText } from "../src/prose-text.ts";

test("finds only the opener of an unclosed fenced code block", () => {
  expect(unclosedMarkdownFenceRange("Details.\n```css\n.x {}")).toEqual({
    start: 9,
    end: 15,
  });
  expect(unclosedMarkdownFenceRange("```\ncode\n```\n")).toBeUndefined();
  expect(unclosedMarkdownFenceRange("~~~\ncode\n```")).toEqual({
    start: 0,
    end: 3,
  });
});

test("escapes ASCII punctuation without changing prose, Unicode, or line endings", () => {
  expect(literalMarkdownText("Hi *there* [x] @user\né & 😀")).toBe(
    "Hi &#42;there&#42; &#91;x&#93; &#64;user\né &#38; 😀",
  );
  expect(literalMarkdownText("")).toBe("");
});
