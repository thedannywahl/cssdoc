import { expect, test } from "vite-plus/test";

import { fencedProseRanges, unclosedMarkdownFenceRange } from "../../src/inline.ts";
import { literalMarkdownText } from "../../src/prose/text.ts";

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

test("fences end with their containers and later openers retain their own ranges", () => {
  const text = "> ```\n> code\noutside\n```\nnew code";

  expect(fencedProseRanges(text).map(({ start, end }) => text.slice(start, end))).toEqual([
    "> ```",
    "> code",
    "```",
    "new code",
  ]);
  expect(unclosedMarkdownFenceRange(text)).toEqual({ start: 21, end: 24 });
});

test("escapes ASCII punctuation without changing prose, Unicode, or line endings", () => {
  expect(literalMarkdownText("Hi *there* [x] @user\né & 😀")).toBe(
    "Hi &#42;there&#42; &#91;x&#93; &#64;user\né &#38; 😀",
  );
  expect(literalMarkdownText("")).toBe("");
});
