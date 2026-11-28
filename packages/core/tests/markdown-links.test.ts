import { expect, test } from "vite-plus/test";

import { sanitizeMarkdownLinks } from "../src/markdown-links.ts";

test("removes unsafe inline destinations while keeping link and image labels", () => {
  expect(sanitizeMarkdownLinks("[safe](https://example.com) [bad](javascript:alert)")).toBe(
    "[safe](https://example.com) bad",
  );
  expect(sanitizeMarkdownLinks("![bad](mailto:bad@example.com)")).toBe("bad");
});

test("removes unsafe reference links and definitions", () => {
  expect(sanitizeMarkdownLinks("[label][bad]\n\n[bad]: javascript:alert")).toBe("label\n\n");
});

test("leaves unsafe-looking links inside code untouched", () => {
  const code = "`[bad](javascript:alert)`";
  expect(sanitizeMarkdownLinks(code)).toBe(code);
});
