import { createHighlighter } from "shiki";

import cssdocGrammar from "../src/index.ts";

export async function createCssdocHighlighter(): ReturnType<typeof createHighlighter> {
  const highlighter = await createHighlighter({
    langs: [cssdocGrammar, "css"],
    themes: ["github-light"],
  });
  return highlighter;
}
