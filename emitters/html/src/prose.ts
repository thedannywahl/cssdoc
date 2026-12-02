import { safeProseUrl } from "@cssdoc/core/lite";
import { unescapeInlineOpeners } from "@cssdoc/core/prose";
import { sanitize } from "hast-util-sanitize";
import { toHtml } from "hast-util-to-html";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { toHast } from "mdast-util-to-hast";
import { gfm } from "micromark-extension-gfm";

/** Minimal Markdown AST shape needed to neutralize raw HTML recursively. */
type MarkdownNode = {
  type: string;
  children?: MarkdownNode[];
};

/** Converts raw HTML nodes to text and applies the same conversion to descendants. */
function escapeRawHtml(node: MarkdownNode): void {
  if (node.type === "html") node.type = "text";
  for (const child of node.children ?? []) escapeRawHtml(child);
}

/** HAST node shape returned by the Markdown-to-HTML converter. */
type HtmlNode = ReturnType<typeof toHast>;

/** Removes unsafe href/src values from an HTML element destination. */
function sanitizeElementDestination(node: Extract<HtmlNode, { type: "element" }>): void {
  const property = node.tagName === "a" ? "href" : node.tagName === "img" ? "src" : undefined;
  if (!property) return;
  const value = node.properties[property];
  if (typeof value !== "string" || !safeProseUrl(value, property === "src")) {
    delete node.properties[property];
  }
}

/** Sanitizes URL-bearing elements recursively before HTML serialization. */
function sanitizeHtml(node: HtmlNode): void {
  if (node.type === "element") sanitizeElementDestination(node);
  if ("children" in node) {
    for (const child of node.children) sanitizeHtml(child);
  }
}

/**
 * Render GitHub-flavored Markdown with escaped raw HTML and restricted destinations.
 *
 * @param text - Authored prose.
 * @param inline - Omit the wrapping paragraph for a single paragraph.
 * @param mode - Effective interpretation of this prose.
 * @returns Safe HTML.
 */
export function renderProse(
  text: string,
  inline = false,
  mode: "plain" | "markdown" = "markdown",
): string {
  const prepared = unescapeInlineOpeners(text, mode);
  if (mode === "plain") {
    const escaped = toHtml({ type: "text", value: prepared });
    const tag = inline ? "span" : "p";
    return `<${tag} class="prose-plain">${escaped}</${tag}>`;
  }
  const tree = fromMarkdown(prepared, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  });
  escapeRawHtml(tree);
  const html = sanitize(toHast(tree));
  if (html.type !== "root") throw new Error("Expected a sanitized HTML root");
  sanitizeHtml(html);
  if (inline && html.type === "root" && html.children.length === 1) {
    const child = html.children[0];
    if (child.type === "element" && child.tagName === "p") {
      return toHtml(child.children, { allowDangerousHtml: false });
    }
  }
  return toHtml(html, { allowDangerousHtml: false });
}
