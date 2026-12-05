import { PIPE_CHAR, WHITESPACE_RUN } from "@cssdoc/regex";

import { vueSafeCode } from "./prose.ts";

/** Matches whitespace runs when normalizing code spans. */
const WHITESPACE = new RegExp(WHITESPACE_RUN, "gu");

/**
 * Render a status marker as a styleable tag. When `cls` is a non-empty class (a
 * {@link RenderEntryOptions.classNames} hook), wrap just the `label` word in `<span class="cls">…</span>`
 * — a compact pill/tag — and leave any surrounding prose (the deprecation reason, etc.) outside it. When
 * no class is given, fall back to `fallback` (defaults to `label`) so the pure-markdown output is
 * unchanged. The span is built outside {@link escProse}, so it passes through while prose stays escaped.
 */
export function tag(cls: string | undefined, label: string, fallback: string = label): string {
  return cls ? `<span class="${cls}">${label}</span>` : fallback;
}

/** A code-span cell: collapse whitespace and escape pipes so it survives a GFM table row. */
export function code(text: string | undefined): string {
  if (!text) return "—";
  const normalized = text.replaceAll(WHITESPACE, " ").trim();
  if (normalized.includes("{{")) return vueSafeCode(normalized, true);
  return `\`${normalized.replaceAll(PIPE_CHAR, String.raw`\|`)}\``;
}

/** Render a GFM table from a header row and body rows (already-formatted cells). */
export function table(headers: string[], rows: string[][]): string[] {
  return [
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
    "",
  ];
}

/** Renders a documentation name alongside its selector when explicit. */
export function surfaceLabel(item: { name: string; selector?: string }): string {
  return item.selector ? `${code(item.name)} (${code(item.selector)})` : code(`.${item.name}`);
}
