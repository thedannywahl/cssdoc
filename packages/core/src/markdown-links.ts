import { fromMarkdown } from "mdast-util-from-markdown";

import { literalMarkdownText } from "./prose-text.ts";
import { safeProseUrl } from "./prose-url.ts";

type Node = {
  type: string;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: readonly Node[];
  url?: string;
  identifier?: string;
  alt?: string | null;
};

type Edit = { start: number; end: number; text: string };

function isImage(node: Node): boolean {
  return node.type === "image" || node.type === "imageReference";
}

function isReference(node: Node): boolean {
  return node.type === "linkReference" || node.type === "imageReference";
}

function linkDestination(node: Node, definitions: Map<string, string>): string | undefined {
  if (isReference(node)) {
    return node.identifier === undefined ? undefined : definitions.get(node.identifier);
  }
  return node.type === "link" || node.type === "image" ? node.url : undefined;
}

function unsafeLinkLabel(node: Node, text: string, image: boolean): string {
  const first = node.children?.[0]?.position?.start.offset;
  const last = node.children?.at(-1)?.position?.end.offset;
  if (image || first === undefined || last === undefined) {
    return literalMarkdownText(node.alt ?? "");
  }
  return sanitizeMarkdownLinks(text.slice(first, last));
}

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

function unsafeDefinitionEdit(node: Node, start: number, end: number): Edit | undefined {
  if (node.type !== "definition" || node.url === undefined || safeProseUrl(node.url)) {
    return undefined;
  }
  return { start, end, text: "" };
}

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

function collectEdits(
  node: Node,
  text: string,
  definitions: Map<string, string>,
  edits: Edit[],
): void {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start !== undefined && end !== undefined) {
    if (node.type === "code" || node.type === "inlineCode") return;
    const edit = nodeEdit(node, text, definitions, start, end);
    if (edit) {
      edits.push(edit);
      return;
    }
  }
  for (const child of node.children ?? []) collectEdits(child, text, definitions, edits);
}

/**
 * Remove unsafe CommonMark link and image destinations without changing protected code.
 *
 * @param text - Markdown source.
 * @returns Markdown with unsafe destinations removed.
 */
export function sanitizeMarkdownLinks(text: string): string {
  const tree: Node = fromMarkdown(text);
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
