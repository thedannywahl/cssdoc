import { MarkdownExit } from "markdown-exit";
import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer } from "vitepress";

import config from "./config.ts";

const headFor = (page) =>
  config.transformHead({
    pageData: {
      relativePath: "guide/setup.md",
      title: "Setup",
      description: "Page description",
      frontmatter: {},
      ...page,
    },
    siteData: { title: "Site", description: "Site description" },
  });

test("per-page metadata uses canonical clean URLs and page-specific content", () => {
  expect(headFor({})).toContainEqual([
    "link",
    { rel: "canonical", href: "https://cssdoc.dev/guide/setup" },
  ]);
  expect(
    headFor({ relativePath: "guide/index.md", frontmatter: { title: "Custom" } }),
  ).toContainEqual(["meta", { property: "og:title", content: "Custom" }]);
  expect(headFor({ relativePath: "index.md", frontmatter: { layout: "home" } })).toContainEqual([
    "link",
    { rel: "canonical", href: "https://cssdoc.dev/" },
  ]);
  expect(headFor({ title: "", description: "" })).toContainEqual([
    "meta",
    { property: "og:description", content: "Site description" },
  ]);
  expect(headFor({ title: "", description: "" })).toContainEqual([
    "meta",
    { property: "og:title", content: "Site" },
  ]);
  expect(() => headFor({ frontmatter: { title: 1 } })).toThrow("title must be a string");
  expect(() => headFor({ frontmatter: { description: false } })).toThrow(
    "description must be a string",
  );
});

test("Shiki applies diagnostic highlights and grammar production anchors", async () => {
  const markdown = await createMarkdownRenderer(process.cwd(), config.markdown);
  await expect(
    markdown.renderAsync('```css diagnostic-warning=".card"\n.card {}\n```'),
  ).resolves.toContain("cssdoc-example-warning");
  await expect(
    markdown.renderAsync('```css diagnostic-error=".missing"\n.card {}\n```'),
  ).rejects.toThrow("Diagnostic target missing");
  await expect(markdown.renderAsync("```grammarkdown\nIdentifier : Name\n```")).resolves.toContain(
    'id="production-identifier"',
  );
});

test("the configured Markdown plugin renders Mermaid fences", () => {
  const markdown = new MarkdownExit();
  config.markdown.config(markdown);
  expect(markdown.render("```mermaid\nflowchart LR\n A --> B\n```")).toContain("vitepress-mermaid");
});
