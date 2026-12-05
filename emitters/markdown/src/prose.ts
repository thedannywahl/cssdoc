import type { CssDocEntry, CssDocProseLink } from "@cssdoc/core";
import { literalMarkdownText } from "@cssdoc/core/lite";
import { sanitizeMarkdownLinks as sanitizeLinks, unescapeInlineOpeners } from "@cssdoc/core/prose";
import {
  linkedProseBody,
  mapProseReferences,
  markdownReference,
  type ReferenceRenderContext,
} from "@cssdoc/index";
import {
  LINE_ENDING as REGEX_LINE_ENDING,
  BACKTICK_CHAR,
  AT_CHAR,
  BRACE_OPEN_CHAR,
  LESS_THAN_CHAR,
  LINE_FEED_CHAR,
  PIPE_CHAR,
  TILDE_CHAR,
} from "@cssdoc/regex";
import { toHtml } from "hast-util-to-html";
import { fromMarkdown } from "mdast-util-from-markdown";

/** Minimal Markdown AST shape needed to preserve source ranges and code values. */
type Node = {
  type: string;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: readonly Node[];
  value?: string;
};

/** Stores a source replacement when generated Markdown needs Vue-safe code markup. */
type Edit = { start: number; end: number; text: string };

/** Renders code as Vue-protected HTML while escaping Markdown table separators and line feeds. */
export function vueSafeCode(value: string, inline: boolean): string {
  const LINE_ENDING: RegExp = new RegExp(REGEX_LINE_ENDING, "gu");
  const code = {
    type: "element" as const,
    tagName: "code",
    properties: inline ? { "v-pre": "" } : {},
    children: [
      { type: "text" as const, value: inline ? value.replaceAll(LINE_ENDING, " ") : `${value}\n` },
    ],
  };
  const html = inline
    ? toHtml(code)
    : toHtml({ type: "element", tagName: "pre", properties: { "v-pre": "" }, children: [code] });
  return html.replaceAll(PIPE_CHAR, "&#124;").replaceAll(LINE_FEED_CHAR, "&#10;");
}

/**
 * Render plain prose as literal text in Markdown, preserving line breaks.
 *
 * @param text - Authored text.
 * @returns Markdown-safe literal prose.
 */
export function plainProse(text: string): string {
  const LINE_ENDING: RegExp = new RegExp(REGEX_LINE_ENDING, "gu");
  return literalMarkdownText(unescapeInlineOpeners(text, "plain")).replaceAll(
    LINE_ENDING,
    `<br>${LINE_FEED_CHAR}`,
  );
}

/** Renders projected structured links without rescanning their authored prose. */
export function linkedProse(
  body: { text: string; mode: "plain" | "markdown"; links?: readonly CssDocProseLink[] },
  context: ReferenceRenderContext,
  normalize: (text: string) => string = (text) => text,
): string {
  const text = mapProseReferences(
    body.text,
    body.links ?? [],
    body.mode === "plain" ? plainProse : (fragment) => fragment,
    (link) => markdownReference(link, context),
  );
  return body.mode === "plain" ? text : safeMarkdownBlock(normalize(text));
}

/** Escapes Vue interpolation and tag-like syntax outside protected code spans. */
function escapeFree(text: string): string {
  return text
    .replaceAll(LESS_THAN_CHAR, "&lt;")
    .replaceAll(BRACE_OPEN_CHAR.repeat(2), "&#123;&#123;")
    .replaceAll(`${BRACE_OPEN_CHAR}${AT_CHAR}`, "&#123;@");
}

/**
 * Escape Vue-sensitive prose and remove unsafe CommonMark link destinations.
 *
 * @param text - Authored Markdown.
 * @returns Safe Markdown with code regions preserved.
 */
function safeMarkdownProse(text: string): string {
  return escapeMarkdown(sanitizeLinks(unescapeInlineOpeners(text, "markdown")));
}

/**
 * Keep an unclosed authored fence from consuming subsequent generated blocks.
 *
 * @param text - Authored Markdown rendered as a standalone block.
 * @returns Safe Markdown with any document-spanning fence closed.
 */
export function safeMarkdownBlock(text: string): string {
  const safe = safeMarkdownProse(text);
  const probe = `${safe}\n\n# cssdoc-boundary`;
  const node: Node | undefined = fromMarkdown(probe).children.at(-1);
  const start = node?.position?.start.offset;
  if (
    node?.type !== "code" ||
    start === undefined ||
    start >= safe.length ||
    node.position?.end.offset !== probe.length
  ) {
    return safe;
  }
  const marker = safe[start];
  if (marker !== BACKTICK_CHAR && marker !== TILDE_CHAR) {
    throw new Error("Unclosed Markdown code block has no opening fence");
  }
  let end = start;
  while (safe[end] === marker) end++;
  return `${safe}\n${marker.repeat(end - start)}`;
}

/**
 * Remove unsafe destinations from a complete generated Markdown document.
 *
 * @param text - Generated Markdown, including trusted emitter markup.
 * @returns Markdown with unsafe destinations removed.
 */
export function sanitizeMarkdownLinks(text: string): string {
  return sanitizeLinks(text);
}

/** Reads a Markdown node's source offsets when both are available. */
function markdownRange(node: Node): { start: number; end: number } | undefined {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  return start === undefined || end === undefined ? undefined : { start, end };
}

/** Identifies inline and fenced code nodes. */
function isMarkdownCode(node: Node): boolean {
  return node.type === "code" || node.type === "inlineCode";
}

/** Builds an edit that renders Vue-sensitive Markdown code as protected HTML. */
function markdownCodeEdit(text: string, node: Node): Edit | undefined {
  const range = markdownRange(node);
  if (!range || !isMarkdownCode(node)) return undefined;
  const { start, end } = range;
  const source = text.slice(start, end);
  const fenced = source.startsWith(BACKTICK_CHAR) || source.startsWith(TILDE_CHAR);
  const protect = markdownCodeNeedsProtection(node, fenced);
  return {
    start,
    end,
    text:
      protect && node.value !== undefined
        ? vueSafeCode(node.value, node.type === "inlineCode")
        : source,
  };
}

/** Determines whether code needs Vue protection based on its content and fence type. */
function markdownCodeNeedsProtection(node: Node, fenced: boolean): boolean {
  return (
    (node.type === "inlineCode" || !fenced) &&
    node.value?.includes(BRACE_OPEN_CHAR.repeat(2)) === true
  );
}

/** Keeps safe CommonMark autolinks for Markdown to render as links rather than Vue tags. */
function markdownAutolinkEdit(text: string, node: Node): Edit | undefined {
  if (node.type !== "link") return undefined;
  const range = markdownRange(node);
  if (!range) return undefined;
  const source = text.slice(range.start, range.end);
  if (
    !source.startsWith(LESS_THAN_CHAR) ||
    !source.endsWith(">") ||
    source.includes(BRACE_OPEN_CHAR.repeat(2)) ||
    source.includes(`${BRACE_OPEN_CHAR}${AT_CHAR}`)
  ) {
    return undefined;
  }
  return { ...range, text: source };
}

/** Collects source edits for code nodes and sanitized autolinks in a Markdown tree. */
function collectMarkdownEdits(text: string, tree: Node): Edit[] {
  const edits: Edit[] = [];
  const visit = (node: Node): void => {
    const edit = markdownCodeEdit(text, node) ?? markdownAutolinkEdit(text, node);
    if (edit) {
      edits.push(edit);
      return;
    }
    for (const child of node.children ?? []) visit(child);
  };
  visit(tree);
  return edits;
}

/** Applies sorted source edits and escapes the remaining prose. */
function applyMarkdownEdits(text: string, edits: Edit[]): string {
  let result = "";
  let cursor = 0;
  for (const edit of edits.toSorted((a, b) => a.start - b.start)) {
    const before = text.slice(cursor, edit.start);
    result += escapeFree(before) + edit.text;
    cursor = edit.end;
  }
  const after = text.slice(cursor);
  return result + escapeFree(after);
}

/** Protects code containing Vue interpolation and escapes prose outside code regions. */
function escapeMarkdown(text: string): string {
  const tree: Node = fromMarkdown(text);
  return applyMarkdownEdits(text, collectMarkdownEdits(text, tree));
}

/** Recognizes unordered and ordered Markdown list markers. */
const LIST_ITEM_PREFIX: RegExp = /^(?:[-*+]|\d+\.) /u;

/**
 * Escape prose for VitePress markdown (which compiles through Vue's SFC parser): a raw `<tag>` reads as
 * an HTML element and `{{ }}` as interpolation. Code stays literal, including in Vue templates.
 */
export function escProse(text: string): string {
  return safeMarkdownProse(text);
}

/** A GFM table-cell-safe rendering of prose (escape pipes + Vue-unsafe chars; empty → em dash). */
export function cell(text: string | undefined): string {
  return text ? escProse(text).replaceAll(PIPE_CHAR, String.raw`\|`) : "—";
}

/** Renders a model field with its unambiguous structured source links. */
export function linkedDescription(
  entry: CssDocEntry,
  text: string,
  references: ReferenceRenderContext,
  origin?: CssDocEntry["inheritedFrom"] | null,
): string {
  const body = linkedProseBody(entry, text, origin);
  return body ? linkedProse(body, references) : escProse(text);
}

/** Uses a source body when matching descriptions agree on structured links. */
export function proseCell(
  entry: CssDocEntry,
  text: string | undefined,
  references: ReferenceRenderContext,
  origin?: CssDocEntry["inheritedFrom"] | null,
): string {
  if (!text) return cell(text);
  const body = linkedProseBody(entry, text, origin);
  if (!body) return cell(text);
  return linkedProse(body, references)
    .replaceAll(PIPE_CHAR, String.raw`\|`)
    .replaceAll("<br>\n", "<br>")
    .replaceAll("\n", "<br>");
}

/**
 * Normalize block-level prose for CommonMark: insert a blank line before any list marker (`- `, `* `,
 * `+ `, or `\d+. `) when the preceding non-empty line is not already a list item. Without this,
 * CommonMark treats the list items as paragraph continuation text.
 */
export function normalizeProseMarkdown(text: string): string {
  const lines = text.split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if (LIST_ITEM_PREFIX.exec(line) !== null && out.length > 0) {
      const prev = out.at(-1)!;
      // Only insert a blank line when the previous non-empty line is not itself a list item.
      if (prev !== "" && LIST_ITEM_PREFIX.exec(prev) === null) out.push("");
    }
    out.push(line);
  }
  return out.join("\n");
}
