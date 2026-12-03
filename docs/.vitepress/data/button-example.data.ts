import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { parseCssDocs } from "@cssdoc/core";
import { renderEntry } from "@cssdoc/markdown";

/** Authoritative button scenario used by the authoring guide. */
const source = fileURLToPath(new URL("../../../examples/button/button.css", import.meta.url));

/** Generated Markdown shown in the authoring guide. */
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

/** Render the scenario with the Markdown emitter. */
const loader: { watch: string; load: () => string } = {
  watch: source,
  load(): string {
    return renderButtonExample(readFileSync(source, "utf8"));
  },
};

export default loader;
