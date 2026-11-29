import { expect, test } from "vite-plus/test";

import { hoverPlaintext } from "../src/plaintext.ts";

test("retains text, links, images, and line breaks in inline Markdown", () => {
  expect(hoverPlaintext("**Bold** `code` [Docs](https://example.com)\nnext  \nline")).toBe(
    "Bold code Docs (https://example.com)\nnext\nline",
  );
  expect(hoverPlaintext("![Alt text](image.png)")).toBe("Alt text");
});

test("renders headings, lists, blocks, and separators as plain text", () => {
  expect(hoverPlaintext("# Title\n\n- One\n- Two\n\n---\n\n```css\n.a {}\n```")).toBe(
    "Title\n- One\n- Two\n\n\n.a {}",
  );
  expect(hoverPlaintext("")).toBe("");
});
