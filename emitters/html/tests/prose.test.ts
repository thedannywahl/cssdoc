import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { renderPage } from "../src/index.ts";
import { renderProse } from "../src/prose.ts";

test("renders CommonMark prose while preventing unsafe links, images, and raw HTML", () => {
  const [entry] = parseCssDocs("/** @component button */ .button {}");
  entry.remarks = [
    "**bold** [safe](https://example.com) [relative](./docs) [mail](mailto:a@example.com)",
    "[bad](javascript:alert%281%29) [network](//evil.example) [reference][bad-ref]",
    "![safe](https://example.com/image.png) ![bad](mailto:a@example.com)",
    "",
    "[bad-ref]: data:text/html,alert",
    "",
    '<script>alert("x")</script>',
  ].join("\n");
  entry.parts.push({ name: "label", description: "*Label* [bad](javascript:alert%281%29)" });
  const html = renderPage(entry);

  expect(html).toContain("<strong>bold</strong>");
  expect(html).toContain('<a href="https://example.com">safe</a>');
  expect(html).toContain('<a href="./docs">relative</a>');
  expect(html).toContain('<a href="mailto:a@example.com">mail</a>');
  expect(html).toContain('<img src="https://example.com/image.png" alt="safe">');
  expect(html).toContain("<em>Label</em>");
  expect(html).not.toContain('href="javascript:');
  expect(html).not.toContain('href="//evil.example');
  expect(html).not.toContain('href="data:text/html');
  expect(html).not.toContain('src="mailto:');
  expect(html).not.toContain("<script>");
  expect(html).toContain("&#x3C;script>");
});

test("sanitizes decoded control characters and image-reference URLs", () => {
  const html = renderProse(
    "[control](jav&#x09;ascript:alert) [mail][shared] ![image][shared]\n\n[shared]: mailto:a@example.com",
  );

  expect(html).not.toContain("javascript:");
  expect(html).not.toContain('src="mailto:');
  expect(html).toContain('<a href="mailto:a@example.com">mail</a>');
});

test("renders GFM tables and strikethrough while keeping raw HTML and URLs safe", () => {
  const html = renderProse(
    "| Status | Note |\n| --- | --- |\n| ~~old~~ | <img src=x onerror=alert(1)> |\n\n<javascript:alert(1)>",
  );

  expect(html).toContain("<table>");
  expect(html).toContain("<del>old</del>");
  expect(html).not.toContain("<img");
  expect(html).not.toContain('href="javascript:');
});

test("sanitizes HAST without turning authored HTML into active elements", () => {
  const html = renderProse(
    "<img src=x onerror=alert(1)> <svg onload=alert(1)>\n\n```css\n.card { color: red }\n```",
  );

  expect(html).not.toContain("<img");
  expect(html).not.toContain("<svg");
  expect(html).toContain("&#x3C;img");
  expect(html).toContain('class="language-css"');
  expect(html).toContain(".card { color: red }");
});

test("escaped inline openers lose one backslash outside protected code", () => {
  const text = [
    String.raw`\{@link one} \\\{@link three} \\{@link even} ` +
      "`" +
      String.raw`\{@link inline}` +
      "`",
    "",
    String.raw`    \{@link indented}`,
    "",
    "```",
    String.raw`\{@link fenced}`,
    "```",
  ].join("\n");
  const markdown = renderProse(text);

  expect(markdown).toContain(String.raw`{@link one} \\{@link three}`);
  expect(markdown).toContain(String.raw`\{@link even}`);
  expect(markdown).toContain(String.raw`\{@link inline}`);
  expect(markdown).toContain(String.raw`\{@link indented}`);
  expect(markdown).toContain(String.raw`\{@link fenced}`);

  const plain = renderProse(text, false, "plain");

  expect(plain).toContain(String.raw`{@link one} \\{@link three}`);
  expect(plain).toContain(String.raw`\\{@link even}`);
  expect(plain).toContain(String.raw`{@link inline}`);
  expect(plain).toContain(String.raw`    {@link indented}`);
  expect(plain).toContain(String.raw`\{@link fenced}`);
});
