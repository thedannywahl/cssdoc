import { createMarkdownRenderer } from "vitepress";

/** Shared VitePress renderer promise for code examples. */
let markdownRenderer: ReturnType<typeof createMarkdownRenderer> | undefined;

/** Render and highlight a code example using VitePress's configured Markdown renderer. */
export async function renderCodeBlock(source: string, language: string): Promise<string> {
  const renderer = await (markdownRenderer ??= createMarkdownRenderer(process.cwd()));
  const longestBacktickRun = Math.max(
    0,
    ...Array.from(source.matchAll(/`+/gu), ([run]) => run.length),
  );
  const fence = "`".repeat(Math.max(3, longestBacktickRun + 1));
  return renderer.renderAsync(`${fence}${language}\n${source}\n${fence}`);
}
