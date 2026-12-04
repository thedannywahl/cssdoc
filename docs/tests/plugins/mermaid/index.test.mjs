import { MarkdownExit } from "markdown-exit";
import { expect, test } from "vite-plus/test";
import { createMarkdownRenderer } from "vitepress";

import { mermaidPlugin } from "../../../.vitepress/plugins/mermaid/index.js";

test("turns Mermaid fences into encoded components and preserves other code fences", () => {
  const markdown = new MarkdownExit().use(mermaidPlugin);
  const graph = "flowchart LR\n  a-->b";

  expect(markdown.render(`\`\`\`mermaid\n${graph}\n\`\`\``)).toBe(
    `<vitepress-mermaid graph="${encodeURIComponent(graph)}" :enable-export="true"></vitepress-mermaid>\n`,
  );
  expect(markdown.render("```mermaid\nsequenceDiagram\n  A->>B: hi\n```")).toBe(
    `<vitepress-mermaid graph="${encodeURIComponent("sequenceDiagram\n  A->>B: hi")}"></vitepress-mermaid>\n`,
  );
  expect(markdown.render("```css\n.button {}\n```")).toContain(
    '<code class="language-css">.button {}\n</code>',
  );
});

test("leaves a renderer without a fence rule unchanged", async () => {
  const markdown = await createMarkdownRenderer(process.cwd());
  delete markdown.renderer.rules.fence;
  mermaidPlugin(markdown);

  expect(markdown.renderer.rules.fence).toBeUndefined();
});
