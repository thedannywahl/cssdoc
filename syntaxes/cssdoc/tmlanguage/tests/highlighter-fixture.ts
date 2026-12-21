import { createHighlighter } from "shiki";

import cssdocGrammar from "../src/index.ts";

export async function createCssdocHighlighter(): ReturnType<typeof createHighlighter> {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  return highlighter;
}

export async function withCssdocHighlighter(
  run: (highlighter: Awaited<ReturnType<typeof createCssdocHighlighter>>) => void | Promise<void>,
): Promise<void> {
  const highlighter = await createCssdocHighlighter();
  try {
    await run(highlighter);
  } finally {
    highlighter.dispose();
  }
}
