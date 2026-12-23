import { expect, test } from "vite-plus/test";

import {
  markdownAutolinkRanges,
  sanitizeMarkdownLinks,
  unsafeMarkdownLinkRanges,
} from "../src/markdown-links.ts";

test("finds safe autolinks but not ordinary links, unsafe schemes, or code", () => {
  const source =
    "<https://example.com> <user@example.com> <javascript:alert> [link](https://example.com) `<https://example.org>`";

  expect(markdownAutolinkRanges(source).map(({ start, end }) => source.slice(start, end))).toEqual([
    "<https://example.com>",
    "<user@example.com>",
  ]);
});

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

test("finds unsafe destinations and reference definitions outside code", () => {
  const source =
    "[bad](javascript:alert) [label][unsafe]\n\n[unsafe]: data:text/html,hi\n`[code](javascript:alert)`";

  expect(
    unsafeMarkdownLinkRanges(source).map(({ start, end }) => source.slice(start, end)),
  ).toEqual(["[bad](javascript:alert)", "[label][unsafe]", "[unsafe]: data:text/html,hi"]);
});
