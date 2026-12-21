import { fromMarkdown } from "mdast-util-from-markdown";

import { literalMarkdownText } from "./prose/text.ts";
import { safeProseUrl } from "./prose/url.ts";

/** Minimal Markdown AST shape needed to inspect links and source ranges. */
type Node = {
  type: string;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: readonly Node[];
  url?: string;
  identifier?: string;
  alt?: string | null;
};

/** Stores a source replacement for an unsafe Markdown construct. */
type Edit = { start: number; end: number; text: string };

/** A source range for an unsafe Markdown link, image, or definition. */
export interface MarkdownLinkRange {
  /** Inclusive UTF-16 offset in the Markdown source. */
  start: number;
  /** Exclusive UTF-16 offset in the Markdown source. */
  end: number;
}

/** Reads a complete source range from a Markdown node. */
function markdownNodeRange(node: Node): MarkdownLinkRange | undefined {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  return start !== undefined && end !== undefined ? { start, end } : undefined;
}

/** Selects an autolink whose destination and syntax are safe to retain. */
function safeAutolinkRange(node: Node, text: string): MarkdownLinkRange | undefined {
  const range = markdownNodeRange(node);
  if (node.type !== "link" || node.url === undefined || !range) return undefined;
  const source = text.slice(range.start, range.end);
  return source.startsWith("<") &&
    source.endsWith(">") &&
    !source.includes("{{") &&
    !source.includes("{@") &&
    safeProseUrl(node.url)
    ? range
    : undefined;
}

/** Finds safe CommonMark autolinks that can stay literal in escaped prose. */
export function markdownAutolinkRanges(text: string): MarkdownLinkRange[] {
  const ranges: MarkdownLinkRange[] = [];
  const visit = (node: Node): void => {
    const range = safeAutolinkRange(node, text);
    if (range) {
      ranges.push(range);
      return;
    }
    for (const child of node.children ?? []) visit(child);
  };
  visit(fromMarkdown(text));
  return ranges;
}

/** Checks whether a node represents an image or image reference. */
function isImage(node: Node): boolean {
  return node.type === "image" || node.type === "imageReference";
}

/** Checks whether a node resolves its destination through a reference definition. */
function isReference(node: Node): boolean {
  return node.type === "linkReference" || node.type === "imageReference";
}

/** Resolves a direct or reference-style link destination. */
function linkDestination(node: Node, definitions: Map<string, string>): string | undefined {
  if (isReference(node)) {
    return node.identifier === undefined ? undefined : definitions.get(node.identifier);
  }
  return node.type === "link" || node.type === "image" ? node.url : undefined;
}

/** Produces safe literal text for a link whose destination must be removed. */
function unsafeLinkLabel(node: Node, text: string, image: boolean): string {
  const first = node.children?.[0]?.position?.start.offset;
  const last = node.children?.at(-1)?.position?.end.offset;
  if (image || first === undefined || last === undefined) {
    return literalMarkdownText(node.alt ?? "");
  }
  return sanitizeMarkdownLinks(text.slice(first, last));
}

/** Creates an edit that replaces a link or image with its safe label. */
function unsafeLinkEdit(
  node: Node,
  text: string,
  definitions: Map<string, string>,
  start: number,
  end: number,
): Edit | undefined {
  const destination = linkDestination(node, definitions);
  const image = isImage(node);
  if (destination === undefined || safeProseUrl(destination, image)) return undefined;
  return { start, end, text: unsafeLinkLabel(node, text, image) };
}

/** Creates an edit that removes an unsafe reference-definition node. */
function unsafeDefinitionEdit(node: Node, start: number, end: number): Edit | undefined {
  if (node.type !== "definition" || node.url === undefined || safeProseUrl(node.url)) {
    return undefined;
  }
  return { start, end, text: "" };
}

/** Selects the required sanitizing edit for one positioned Markdown node. */
function nodeEdit(
  node: Node,
  text: string,
  definitions: Map<string, string>,
  start: number,
  end: number,
): Edit | undefined {
  return (
    unsafeLinkEdit(node, text, definitions, start, end) ?? unsafeDefinitionEdit(node, start, end)
  );
}

/** Collects sanitizing edits recursively while leaving code nodes untouched. */
function collectEdits(
  node: Node,
  text: string,
  definitions: Map<string, string>,
  edits: Edit[],
): void {
  const range = markdownNodeRange(node);
  if (range) {
    if (node.type === "code" || node.type === "inlineCode") return;
    const edit = nodeEdit(node, text, definitions, range.start, range.end);
    if (edit) {
      edits.push(edit);
      return;
    }
  }
  for (const child of node.children ?? []) collectEdits(child, text, definitions, edits);
}

/** Collects unsafe link ranges recursively while leaving code nodes untouched. */
function collectUnsafeRanges(
  node: Node,
  definitions: Map<string, string>,
  ranges: MarkdownLinkRange[],
): void {
  if (node.type === "code" || node.type === "inlineCode") return;
  const range = unsafeNodeRange(node, definitions);
  if (range) {
    ranges.push(range);
    return;
  }
  for (const child of node.children ?? []) collectUnsafeRanges(child, definitions, ranges);
}

/** Returns the unsafe link or definition range represented by one Markdown node. */
function unsafeNodeRange(
  node: Node,
  definitions: Map<string, string>,
): MarkdownLinkRange | undefined {
  const range = markdownNodeRange(node);
  if (!range) return undefined;
  const destination = linkDestination(node, definitions);
  if (destination !== undefined && !safeProseUrl(destination, isImage(node))) {
    return range;
  }
  if (node.type === "definition" && node.url !== undefined && !safeProseUrl(node.url)) {
    return range;
  }
  return undefined;
}

/** Collects the first definition for each CommonMark reference identifier. */
function markdownDefinitions(tree: Node): Map<string, string> {
  const definitions = new Map<string, string>();
  const collect = (node: Node): void => {
    if (
      node.type === "definition" &&
      node.identifier !== undefined &&
      node.url !== undefined &&
      !definitions.has(node.identifier)
    ) {
      definitions.set(node.identifier, node.url);
    }
    for (const child of node.children ?? []) collect(child);
  };
  collect(tree);
  return definitions;
}

/**
 * Find unsafe CommonMark link destinations without changing protected code.
 *
 * @param text - Markdown source.
 * @returns Unsafe link, image, and reference-definition ranges in source order.
 */
export function unsafeMarkdownLinkRanges(text: string): MarkdownLinkRange[] {
  const tree: Node = fromMarkdown(text);
  const definitions = markdownDefinitions(tree);
  const ranges: MarkdownLinkRange[] = [];
  collectUnsafeRanges(tree, definitions, ranges);
  return ranges.toSorted((left, right) => left.start - right.start || left.end - right.end);
}

/**
 * Remove unsafe CommonMark link and image destinations without changing protected code.
 *
 * @param text - Markdown source.
 * @returns Markdown with unsafe destinations removed.
 */
export function sanitizeMarkdownLinks(text: string): string {
  const tree: Node = fromMarkdown(text);
  const definitions = markdownDefinitions(tree);
  const edits: Edit[] = [];
  collectEdits(tree, text, definitions, edits);
  let result = "";
  let cursor = 0;
  for (const edit of edits.toSorted((a, b) => a.start - b.start)) {
    result += text.slice(cursor, edit.start) + edit.text;
    cursor = edit.end;
  }
  return result + text.slice(cursor);
}
