import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { parseCssDocs } from "@cssdoc/core";
import { renderEntry } from "@cssdoc/markdown";

import { renderCodeBlock } from "./render-code-block.ts";

/** Authoritative button scenario used by the authoring guide. */
const source = fileURLToPath(new URL("../../../examples/button/button.css", import.meta.url));

/** Shiki-rendered Markdown shown in the authoring guide. */
export declare const data: string;

/**
 * Render the button scenario using the Markdown emitter.
 *
 * @param css - The scenario stylesheet.
 * @returns The generated Markdown page.
 */
export function renderButtonExample(css: string): string {
  const entries = parseCssDocs(css);
  if (entries.length !== 1) throw new Error("The button example must contain one record.");
  return renderEntry(entries[0]);
}

/** Render and highlight the scenario Markdown at build time. */
const loader: { watch: string; load: () => Promise<string> } = {
  watch: source,
  async load(): Promise<string> {
    const generated = renderButtonExample(readFileSync(source, "utf8"));
    const highlighted = await renderCodeBlock(generated, "markdown");
    return highlighted;
  },
};

export default loader;
