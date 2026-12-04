import { CssDocConfiguration, parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer } from "vitepress";
import { compileTemplate } from "vue/compiler-sfc";

import { normalizeProseMarkdown, renderEntry, renderIndex } from "../src/index.ts";
import { plainProse, safeMarkdownBlock } from "../src/prose.ts";
import { cell, escProse } from "../src/render.ts";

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

test("escapes repeated Vue and table delimiters while preserving code spans", () => {
  const text = "<x> {{a}} | `<y> {{b}}` | <z>";

  expect(escProse(text)).toBe(
    '&lt;x> &#123;&#123;a}} | <code v-pre="">&#x3C;y> {{b}}</code> | &lt;z>',
  );
  expect(cell(text)).toBe(
    String.raw`&lt;x> &#123;&#123;a}} \| <code v-pre="">&#x3C;y> {{b}}</code> \| &lt;z>`,
  );
});

test("Vue-safe inline code stays literal inside prose and tables", async () => {
  const markdown = [
    safeMarkdownBlock("Before `` <tag>{{code}} | & `` after."),
    "",
    "| Code |",
    "| --- |",
    `| ${cell("`` {{table}} | & ``")} |`,
  ].join("\n");
  const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(html).toContain('<code v-pre="">');
  expect(html).toContain("{{code}}");
  expect(html).toContain("{{table}}");
  expect(html).toContain("&#124;");
  expect(html).toContain("&#x26;");
  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("_ctx.code");
  expect(compiled.code).not.toContain("_ctx.table");
});

test.each([
  "    {{code}}\n    <tag>",
  ">     {{code}}\n>     <tag>",
  "-     {{code}}\n      <tag>",
])("Vue-safe indented code preserves literal content: %s", async (source) => {
  const markdown = safeMarkdownBlock(source);
  const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(html).toContain('<pre v-pre=""><code>{{code}}&#10;&#x3C;tag>&#10;</code></pre>');
  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("_ctx.code");
  expect(compiled.code).toContain(JSON.stringify("{{code}}\n<tag>\n"));
});

test("plain prose preserves CRLF, CR, and LF as individual line breaks", () => {
  expect(plainProse("one\r\ntwo\rthree\nfour")).toBe("one<br>\ntwo<br>\nthree<br>\nfour");
});

test("escaped inline openers render literally while code keeps its source", async () => {
  const text = [
    String.raw`\{@link one} \\\{@link three}`,
    "",
    String.raw`    \{@link indented}`,
    "",
    "```",
    String.raw`\{@link fenced}`,
    "```",
  ].join("\n");
  const renderer = await createMarkdownRenderer(process.cwd());
  const markdown = await renderer.renderAsync(safeMarkdownBlock(text));

  expect(markdown).toContain("&#123;@link one} &#92;&#92;&#123;@link three}");
  expect(markdown).toContain(String.raw`\{@link indented}`);
  expect(markdown).toContain(String.raw`\{@link fenced}`);

  const plain = await renderer.renderAsync(plainProse(text));

  expect(plain).toContain("&#123;&#64;link one&#125;");
  expect(plain).toContain("&#92;&#92;&#123;&#64;link three&#125;");
  expect(plain).toContain("&#92;&#123;&#64;link fenced&#125;");
});

test("inline-shaped prose can't become VitePress attributes or Vue directives", async () => {
  const markdown = safeMarkdownBlock("Literal {@click=alert(1)}");
  const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(html).toContain("&#123;@click=alert(1)}");
  expect(html).not.toContain("<p @click");
  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("onClick");
});

test("escapes prose around empty, multiline, and unmatched backtick spans", () => {
  expect(escProse("<a> `` `<b>\n{{c}}` <d> `unclosed")).toBe(
    '&lt;a> `` <code v-pre="">&#x3C;b> {{c}}</code> &lt;d> `unclosed',
  );
});

test("sanitizes decoded unsafe URLs while preserving code and safe links", () => {
  const prose = [
    "[safe](https://example.com) [bad](jav&#x61;script:alert) ![image](mailto:x@example.com)",
    "[reference][danger] ![image-ref][mail] [mail][mail]",
    "",
    "[danger]: javascript:alert",
    "[mail]: mailto:x@example.com",
    "",
    "`` code `<tag>` {{value}} ``",
    "",
    "```html",
    "<tag>{{value}}</tag>",
    "```",
  ].join("\n");
  const result = escProse(prose);

  expect(result).toContain("[safe](https://example.com)");
  expect(result).not.toContain("javascript:alert");
  expect(result).not.toContain("jav&#x61;script");
  expect(result).toContain("bad image");
  expect(result).toContain("reference image&#45;ref [mail][mail]");
  expect(result).toContain('<code v-pre="">code `&#x3C;tag>` {{value}}</code>');
  expect(result).toContain("```html\n<tag>{{value}}</tag>\n```");
});

test("preserves blockquotes and protects their fenced code and surrounding Vue-sensitive prose", async () => {
  const source = [
    "> Intro",
    ">",
    "> ```html",
    "> <tag>{{code}}</tag>",
    "> ```",
    ">",
    "> {{danger}} <img src=x onerror=alert(1)>",
  ].join("\n");
  const markdown = safeMarkdownBlock(source);
  const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(markdown).toContain("> ```html");
  expect(html).toContain("<blockquote>");
  expect(html).toContain('v-pre=""');
  expect(html).not.toContain("{{danger}}");
  expect(html).not.toContain("<img");
  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("_ctx.code");
  expect(compiled.code).not.toContain("_ctx.danger");
});

test.each([
  ["```html\n<div>{{example}}</div>", "```"],
  ["   ````css\r\n.button {}\r\n```", "````"],
  ["~~~~css\n.button {}", "~~~~"],
])("closes document-spanning Markdown fences without changing code: %s", (source, close) => {
  expect(safeMarkdownBlock(source)).toBe(`${source}\n${close}`);
});

test.each(["```css\n.button {}\n```", "> ```css\n> .button {}", "- ```\n  example"])(
  "does not add fences when the next block already ends the code: %s",
  (source) => {
    expect(safeMarkdownBlock(source)).toBe(escProse(source));
  },
);

test("unclosed example fences cannot consume or bypass safety in later generated sections", async () => {
  const [entry] = parseCssDocs(`/** @component button
 * @remarks usage - [unsafe](javascript:alert) {{danger}} <x-tag>
 * @example docs -
 * \`\`\`\`html
 * <button>{{example}}</button>
 * \`\`\`
 */
.button {}
.button.-busy {}`);
  const markdown = renderEntry(entry);
  const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(markdown).toContain("<button>{{example}}</button>\n```\n````\n\n## Usage");
  expect(html).toContain("Usage");
  expect(html).toContain('v-pre=""');
  expect(html).toContain("{{example}}");
  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("_ctx.example");
  expect(compiled.code).not.toContain("_ctx.danger");
  expect(html).not.toContain('href="javascript:');
  expect(html).not.toContain("{{danger}}");
  expect(html).not.toContain("<x-tag>");
});

test("unclosed remarks and index introductions leave generated sections outside code", async () => {
  const [entry] = parseCssDocs(`/** @component button
 * @remarks - Introduction
 *
 * ~~~~
 * {{example}}
 */
.button {}`);
  const renderer = await createMarkdownRenderer(process.cwd());
  const page = renderEntry(entry, {
    resolveSource: () => ({ href: "javascript:alert", label: "source" }),
  });
  const index = renderIndex([entry], { intro: "```css\n.button {}" });
  const pageHtml = await renderer.renderAsync(page);
  const indexHtml = await renderer.renderAsync(index);

  expect(page).toContain(
    "**Source:** source\n\n## Remarks\n\nIntroduction\n\n~~~~\n{{example}}\n~~~~",
  );
  expect(pageHtml).toContain("<strong>Source:</strong>");
  expect(pageHtml).not.toContain('href="javascript:');
  expect(index).toContain(".button {}\n```\n\n## ");
  expect(indexHtml).toContain("<table");

  for (const html of [pageHtml, indexHtml]) {
    const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

    expect(compiled.errors).toEqual([]);
    expect(compiled.code).not.toContain("_ctx.example");
  }
});

test("VitePress renders 1.0 examples and prose safely in their effective modes", async () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({
    mode: "plain",
    remarkKinds: { usage: "markdown", compat: "plain" },
  });
  const [entry] = parseCssDocs(
    `/** @component button
 * @remarks usage - **Bold** [unsafe](javascript:alert) <x-tag> {{danger}}
 * @example docs - **Literal** [bad](javascript:alert)
 * @remarks compat - **Usage** <usage-tag>
 */
.button {}`,
    { configuration },
  );
  const markdown = renderEntry(entry);
  const renderer = await createMarkdownRenderer(process.cwd());
  const html = renderer.render(markdown);

  expect(html).toContain("<strong>Bold</strong>");
  expect(html).not.toContain('href="javascript:');
  expect(html).not.toContain("<x-tag>");
  expect(html).not.toContain("{{danger}}");
  expect(html).toContain("&#42;&#42;Literal&#42;&#42;");
  expect(html).not.toContain("<strong>Literal</strong>");
  expect(html).toContain("&#42;&#42;Usage&#42;&#42;");
  expect(html).not.toContain("<usage-tag>");
  expect(markdown).not.toContain("- **Usage**");
  expect(markdown).not.toContain("```css");
});

test("sanitizes unsafe generated links and table prose", async () => {
  const [entry] = parseCssDocs(`/** @component button
 * @part .icon — [bad](javascript:alert) | {{danger}}
 */
.button { & .icon {} }`);
  const markdown = renderEntry(entry, {
    resolveSource: () => ({ href: "javascript:alert", label: "source" }),
    members: [{ name: "child", href: "javascript:alert" }],
  });
  const html = (await createMarkdownRenderer(process.cwd())).render(markdown);

  expect(markdown).not.toContain("javascript:alert");
  expect(html).not.toContain("{{danger}}");
  expect(html).not.toContain('href="javascript:');
  expect(html).toContain("source");
  expect(html).toContain("child");
});

test("structure descriptions are safe before their generated diagrams", async () => {
  const [entry] = parseCssDocs(`/** @component button
 * @structure
 * .button { .label {} }
 */
.button {}`);
  entry.structureDescription = "{{danger}} <img src=x onerror=alert(1)> [bad](javascript:alert)";
  const markdown = renderEntry(entry);
  const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(markdown).toContain("## Structure");
  expect(html).not.toContain("<img");
  expect(html).not.toContain("{{danger}}");
  expect(html).not.toContain('href="javascript:');
  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("_ctx.danger");
});

test("generated fences keep backticks and Vue-sensitive snippet content inside code", async () => {
  const [entry] = parseCssDocs(`/** @component button */
.button {}`);
  const snippet = "```\n<img src=x onerror=alert(1)> {{danger}}\n````";
  const markdown = renderEntry(entry, { importSnippet: () => snippet });
  const html = await (await createMarkdownRenderer(process.cwd())).renderAsync(markdown);
  const compiled = compileTemplate({ source: html, filename: "entry.vue", id: "entry" });

  expect(markdown).toContain(`\`\`\`\`\`css\n${snippet}\n\`\`\`\`\``);
  expect(html).toContain('v-pre=""');
  expect(html).not.toContain("<img");
  expect(compiled.errors).toEqual([]);
  expect(compiled.code).not.toContain("_ctx.danger");
});
