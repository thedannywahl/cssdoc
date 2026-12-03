import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, sep } from "node:path";

import { fromMarkdown } from "mdast-util-from-markdown";
import { isMap, isSeq, parseDocument } from "yaml";

/** Source positions needed to remove Markdown links without reformatting pages. */
type MarkdownNode = {
  type: string;
  children?: MarkdownNode[];
  url?: string;
  identifier?: string;
  value?: string;
  position?: { start: { offset?: number }; end: { offset?: number } };
};
/** A source interval to remove. */
type Edit = { start: number; end: number };

/** Recognizes either playground layout in links local to an archived version. */
function isPlaygroundLink(href: string, page: string, version: string): boolean {
  if (href.startsWith("//") || href.includes(":") || href.startsWith("#")) return false;
  const path = href.split("#", 1)[0].split("?", 1)[0];
  if (!path) return false;
  let resolved = path.startsWith("/")
    ? posix.normalize(path)
    : posix.resolve("/", posix.dirname(page), path);
  if (resolved.startsWith(`/${version}/`)) resolved = resolved.slice(version.length + 1);
  if (resolved.endsWith(".html")) resolved = resolved.slice(0, -5);
  if (resolved.endsWith(".md")) resolved = resolved.slice(0, -3);
  if (resolved.endsWith("/")) resolved = resolved.slice(0, -1);
  return resolved === "/playground" || resolved === "/guide/playground";
}

/** Finds a block-style YAML action pointing at a playground. */
function actionEdit(
  item: unknown,
  source: string,
  offset: number,
  page: string,
  version: string,
): Edit | undefined {
  if (!isMap(item)) return undefined;
  const link = item.get("link");
  if (typeof link !== "string" || !isPlaygroundLink(link, page, version)) return undefined;
  if (!item.range) throw new Error(`Missing frontmatter action location in ${page}`);
  const start = source.lastIndexOf("\n", item.range[0] + offset - 1) + 1;
  if (
    !source
      .slice(start, item.range[0] + offset)
      .trimStart()
      .startsWith("- ")
  ) {
    throw new Error(`Unsupported playground action layout in ${page}`);
  }
  return { start, end: item.range[2] + offset };
}

/** Removes playground actions without reserializing the rest of the frontmatter. */
function frontmatterEdits(
  source: string,
  page: string,
  version: string,
): { end: number; edits: Edit[] } {
  const newline = source.startsWith("---\r\n") ? "\r\n" : "\n";
  const opening = `---${newline}`;
  if (!source.startsWith(opening)) return { end: 0, edits: [] };
  const closingMarker = `${newline}---${newline}`;
  const closing = source.indexOf(closingMarker, opening.length);
  if (closing === -1) throw new Error(`Unclosed frontmatter in ${page}`);
  const document = parseDocument(source.slice(opening.length, closing + newline.length));
  if (document.errors.length > 0) {
    throw new Error(`Invalid frontmatter in ${page}: ${document.errors[0].message}`);
  }
  const edits: Edit[] = [];
  function visit(node: unknown): void {
    if (isSeq(node)) {
      for (const item of node.items) {
        const edit = actionEdit(item, source, opening.length, page, version);
        if (edit) edits.push(edit);
        else visit(item);
      }
      return;
    }
    if (!isMap(node)) return;
    assertSupportedFrontmatter(node.get("link"), page, version);
    for (const pair of node.items) visit(pair.value);
  }
  visit(document.contents);
  return { end: closing + closingMarker.length, edits };
}

/** Rejects playground links that aren't removable action entries. */
function assertSupportedFrontmatter(link: unknown, page: string, version: string): void {
  if (typeof link === "string" && isPlaygroundLink(link, page, version)) {
    throw new Error(`Unsupported playground link in frontmatter of ${page}`);
  }
}

/** Visits all nodes without altering the Markdown tree. */
function walk(node: MarkdownNode, visit: (node: MarkdownNode) => void): void {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}

/** Refuses unsupported playground references rather than publishing broken links. */
function assertSupportedNode(
  node: MarkdownNode,
  definitions: Map<string, string>,
  page: string,
  version: string,
): void {
  if (node.type === "html" && node.value?.includes("playground")) {
    throw new Error(`Unsupported HTML playground link in ${page}`);
  }
  if (node.type === "image" || node.type === "imageReference") {
    const imageUrl = node.type === "image" ? node.url : definitions.get(node.identifier ?? "");
    if (imageUrl && isPlaygroundLink(imageUrl, page, version)) {
      throw new Error(`Unsupported playground image in ${page}`);
    }
  }
}

/** Finds the removable range of a playground Markdown link or definition. */
function linkEdit(
  node: MarkdownNode,
  definitions: Map<string, string>,
  source: string,
  offset: number,
  page: string,
  version: string,
): Edit | undefined {
  const url = markdownLinkUrl(node, definitions);
  if (!url || !isPlaygroundLink(url, page, version)) return undefined;
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) {
    throw new Error(`Missing link location in ${page}`);
  }
  let absoluteStart = offset + start;
  if (node.type !== "definition") {
    const conjunction = [" or ", " and "].find(
      (word) => source.slice(absoluteStart - word.length, absoluteStart) === word,
    );
    if (conjunction) absoluteStart -= conjunction.length;
  }
  return { start: absoluteStart, end: offset + end };
}

/** Resolves inline and reference-style links to their destination. */
function markdownLinkUrl(node: MarkdownNode, definitions: Map<string, string>): string | undefined {
  if (node.type === "link" || node.type === "definition") return node.url;
  if (node.type === "linkReference" && node.identifier) return definitions.get(node.identifier);
  return undefined;
}

/** Finds Markdown links by syntax tree so code examples and unrelated prose stay unchanged. */
function markdownEdits(source: string, offset: number, page: string, version: string): Edit[] {
  const root = fromMarkdown(source.slice(offset));
  const definitions = new Map<string, string>();
  const edits: Edit[] = [];
  walk(root, (node) => {
    if (node.type === "definition" && node.identifier && node.url) {
      definitions.set(node.identifier, node.url);
    }
  });
  walk(root, (node) => {
    assertSupportedNode(node, definitions, page, version);
    const edit = linkEdit(node, definitions, source, offset, page, version);
    if (edit) edits.push(edit);
  });
  return edits;
}

/** Removes links to playgrounds from a frozen sidebar while keeping other entries. */
function stripSidebar(value: unknown, version: string): unknown {
  if (Array.isArray(value)) {
    return value
      .filter(
        (entry: unknown) =>
          !(
            entry !== null &&
            typeof entry === "object" &&
            "link" in entry &&
            typeof entry.link === "string" &&
            isPlaygroundLink(entry.link, "index.md", version)
          ),
      )
      .map((entry: unknown) => stripSidebar(entry, version));
  }
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !isPlaygroundLink(key, "index.md", version))
      .map(([key, entry]) => [key, stripSidebar(entry, version)]),
  );
}

/** Calculates the modified text of a Markdown page, retaining its original formatting. */
function cleanMarkdown(source: string, file: string, version: string): string {
  const frontmatter = frontmatterEdits(source, file, version);
  const edits = [...frontmatter.edits, ...markdownEdits(source, frontmatter.end, file, version)];
  let content = source;
  let previousStart = source.length;
  for (const edit of edits.toSorted((a, b) => b.start - a.start)) {
    if (edit.end > previousStart) throw new Error(`Overlapping playground edits in ${file}`);
    content = content.slice(0, edit.start) + content.slice(edit.end);
    previousStart = edit.start;
  }
  return content;
}

/** Calculates the content to write for a frozen source file, if it changes. */
function cleanedFile(archive: string, file: string, version: string): string | undefined {
  if (file !== "snapshot/sidebar.json" && !file.endsWith(".md")) return undefined;
  const source = readFileSync(join(archive, file), "utf8");
  if (file !== "snapshot/sidebar.json") {
    const content = cleanMarkdown(source, file, version);
    return content === source ? undefined : content;
  }
  const original: unknown = JSON.parse(source);
  const cleaned = stripSidebar(original, version);
  return JSON.stringify(original) === JSON.stringify(cleaned)
    ? undefined
    : `${JSON.stringify(cleaned, null, 2)}\n`;
}

/** Retires playground pages and links, retaining originals for promotion rollback. */
export function retireArchivedPlayground(
  archive: string,
  version: string,
  backup: string,
  moved: string[],
): void {
  const files = readdirSync(archive, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(archive, join(entry.parentPath, entry.name)).split(sep).join("/"));
  const changes = new Map<string, string | undefined>();
  for (const file of files) {
    if (file === "playground.md" || file === "guide/playground.md") {
      changes.set(file, undefined);
      continue;
    }
    const content = cleanedFile(archive, file, version);
    if (content !== undefined) changes.set(file, content);
  }
  for (const [file, content] of changes) {
    const source = join(archive, file);
    const saved = join(backup, file);
    mkdirSync(dirname(saved), { recursive: true });
    renameSync(source, saved);
    moved.push(file);
    if (content !== undefined) writeFileSync(source, content);
  }
}

/** Restores every file changed before an unsuccessful promotion. */
export function restoreArchivedPlayground(archive: string, backup: string, moved: string[]): void {
  for (const file of moved.toReversed()) {
    const destination = join(archive, file);
    rmSync(destination, { force: true });
    renameSync(join(backup, file), destination);
  }
}
