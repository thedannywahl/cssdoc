import { mdnUrlForType } from "@cssdoc/providers";
import { expect, test } from "vite-plus/test";

import {
  block,
  inline,
  syntaxHtml as renderSyntax,
} from "../../../../.vitepress/theme/playground/model/playground-prose.ts";

const syntaxHtml = (syntax: string): string => renderSyntax(syntax, mdnUrlForType);

test("formats Markdown and escapes raw HTML in inline and block prose", () => {
  expect(inline()).toBe("");
  expect(block()).toBe("");
  expect(inline("**Bold** <script>alert(1)</script>")).toContain(
    "<strong>Bold</strong> &lt;script&gt;",
  );
  expect(block("**Bold** <script>alert(1)</script>")).toContain(
    "<p><strong>Bold</strong> &lt;script&gt;",
  );
});

test("escapes syntax and links CSS value types to MDN", () => {
  const rendered = syntaxHtml("<length> | <color> & custom");

  expect(rendered).toContain("&lt;length&gt;</a>");
  expect(rendered).toContain("&lt;color&gt;</a>");
  expect(rendered).toContain("&amp; custom");
  expect(rendered).toContain('target="_blank" rel="noopener noreferrer"');
  expect(syntaxHtml("<SCRIPT>")).toBe("&lt;SCRIPT&gt;");
  expect(syntaxHtml("<length><color>").match(/<a href=/gu)).toHaveLength(2);
  expect(syntaxHtml("&lt;length&gt;")).toBe("&amp;lt;length&amp;gt;");
});
