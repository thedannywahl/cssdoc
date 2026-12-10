import { join } from "node:path";

import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer, disposeMdItInstance } from "vitepress";

import cssdocGrammar from "../../../syntaxes/cssdoc/tmlanguage/src/index.ts";
import { docsAuthoringSource } from "../../.vitepress/versions/authoring-source.ts";

test("highlights suppression directives and rules without highlighting reasons or prose", async () => {
  const markdown = await createMarkdownRenderer(process.cwd(), { languages: [cssdocGrammar] });
  const source = [
    "```css",
    "/* cssdoc-disable-next-line undocumented-surface - documented upstream */",
    "/*",
    "cssdoc-enable missing-summary, undocumented-surface",
    "- reason",
    "*/",
    "/* prose cssdoc-disable missing-summary */",
    "```",
  ].join("\n");
  const html = await markdown.renderAsync(source);
  const color = (text: string) => {
    const SPAN_COLOR = new RegExp(`<span style="([^"]+)">${text}</span>`, "u");
    return SPAN_COLOR.exec(html)?.[1];
  };

  expect(color("cssdoc-disable-next-line")).toBeDefined();
  expect(color("cssdoc-enable")).toBe(color("cssdoc-disable-next-line"));
  expect(color("undocumented-surface")).toBeDefined();
  expect(color("undocumented-surface")).not.toBe(color("cssdoc-disable-next-line"));
  expect(color("- reason")).toBeDefined();
  expect(color("- reason")).not.toBe(color("undocumented-surface"));
  expect(html).toContain("prose cssdoc-disable missing-summary");
  expect(html).not.toContain('">cssdoc-disable</span>');
});

test("renders imported lint examples with the site's diagnostic decorations", async () => {
  const { readFileSync } = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const { markdown: options } = await import("../../.vitepress/config/markdown.ts");
  const docs = fileURLToPath(new URL("../../", import.meta.url));
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const file = join(docs, docsAuthoringSource(root), "reference/project/lint.md");
  disposeMdItInstance();
  const renderer = await createMarkdownRenderer(docs, options);
  const html = await renderer.renderAsync(readFileSync(file, "utf8"), { path: file });

  expect(html).toContain("cssdoc-example-warning");
  expect(html).toContain("cssdoc-example-error");
});
