import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { normalizeProseMarkdown, renderEntry } from "../src/index.ts";

test("normalizeProseMarkdown inserts a blank line before a list that follows a paragraph", () => {
  const input = "Use when:\n- First item\n- Second item";
  const out = normalizeProseMarkdown(input);
  expect(out).toBe("Use when:\n\n- First item\n- Second item");
});

test("normalizeProseMarkdown does not double-insert blank lines already present", () => {
  const input = "Use when:\n\n- First item\n- Second item";
  expect(normalizeProseMarkdown(input)).toBe(input);
});

test("normalizeProseMarkdown does not insert blanks between consecutive list items", () => {
  const input = "- First item\n- Second item\n- Third item";
  expect(normalizeProseMarkdown(input)).toBe(input);
});

test("normalizeProseMarkdown accepts only unindented markers followed by a literal space", () => {
  const input = "Intro\n* item\n+ item\n12. item\n\t- indented\n- item\n1.\ttab\n- item";
  expect(normalizeProseMarkdown(input)).toBe(
    "Intro\n\n* item\n+ item\n12. item\n\t- indented\n\n- item\n1.\ttab\n\n- item",
  );
});

test("multiline @remarks with bullet list renders list items as separate Markdown lines", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component wrapper - App-shell row.",
      " * @remarks",
      " * ✅ Use when:",
      " * - Building a full product page",
      " * - The page uses GlobalNav",
      " * 🚫 Don't use when:",
      " * - Building a Modal",
      " */",
      ".wrapper {}",
    ].join("\n"),
  );
  const md = renderEntry(entry);
  // The blank line must precede each list block so CommonMark recognises the items as a list.
  expect(md).toContain("✅ Use when:\n\n- Building a full product page");
  expect(md).toContain("🚫 Don't use when:\n\n- Building a Modal");
});

test("multiline accessibility remarks render list items as separate Markdown lines", () => {
  const [entry] = parseCssDocs(
    [
      "/**",
      " * @component wrapper - App-shell row.",
      " * @remarks a11y -",
      " * Guidance:",
      " * - Map the main area to a landmark",
      " * - Give ContentTabList role=navigation",
      " */",
      ".wrapper {}",
    ].join("\n"),
  );
  const md = renderEntry(entry);
  expect(md).toContain("Guidance:\n\n- Map the main area to a landmark");
});
