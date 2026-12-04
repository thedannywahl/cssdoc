import type { MarkdownRenderer } from "vitepress";

/** Returns the width of a list marker followed by whitespace, if present. */
function listMarkerLength(prefix: string, index: number): number {
  let end = index;
  while (prefix[end] >= "0" && prefix[end] <= "9") end++;
  if (end > index && (prefix[end] === "." || prefix[end] === ")")) end++;
  else if ("-+*".includes(prefix[index])) end = index + 1;
  else return 0;
  return prefix[end] === " " || prefix[end] === "\t" ? end - index : 0;
}

/** Keeps container prefixes while turning list markers into continuation indentation. */
function continuationPrefix(prefix: string): string {
  let result = "";
  let index = 0;
  while (index < prefix.length) {
    const length = listMarkerLength(prefix, index);
    if (length > 0) {
      result += " ".repeat(length);
      index += length;
    } else {
      result += prefix[index];
      index++;
    }
  }
  return result;
}

/** Identifies the snippet fences created by VitePress rather than authored code fences. */
function isSnippet(type: string, meta: unknown): boolean {
  return (
    type === "fence" &&
    meta !== null &&
    typeof meta === "object" &&
    "src" in meta &&
    typeof meta.src === "string"
  );
}

/** Accounts for frontmatter stripped before VitePress assigns token line numbers. */
function sourceOffset(content: string, parsedContent: string, sourceFile: string): number {
  if (!content.endsWith(parsedContent)) {
    throw new Error(`Cannot map snippet locations to source in ${sourceFile}`);
  }
  return content.slice(0, content.length - parsedContent.length).split("\n").length - 1;
}

/** Finds the source prefix that places the snippet inside its Markdown containers. */
function snippetPrefix(line: string, sourceFile: string, lineNumber: number): string {
  const marker = line.indexOf("<<<");
  if (marker === -1) throw new Error(`Cannot locate snippet in ${sourceFile}:${lineNumber}`);
  return line.slice(0, marker);
}

/** Uses a fence longer than any backtick sequence in the snippet. */
function snippetFence(content: string): string {
  let fence = "```";
  while (content.includes(fence)) fence += "`";
  return fence;
}

/** Returns the end of a complete, single-line Markdown include comment. */
function includeEnd(content: string, index: number): number | undefined {
  let start = index + "<!--".length;
  while (start < content.length && content[start].trim() === "") start++;
  if (!content.startsWith("@include:", start)) return undefined;
  const lineEnd = content.indexOf("\n", start);
  const close = content.indexOf("-->", start);
  const target = content.slice(start + "@include:".length, close).trim();
  return close !== -1 && (lineEnd === -1 || close < lineEnd) && target !== ""
    ? close + "-->".length
    : undefined;
}

/** Finds the first VitePress Markdown include, matching the forms its include plugin expands. */
function findInclude(content: string): string | undefined {
  for (
    let index = content.indexOf("<!--");
    index !== -1;
    index = content.indexOf("<!--", index + 1)
  ) {
    const end = includeEnd(content, index);
    if (end !== undefined) return content.slice(index, end);
  }
  return undefined;
}

/**
 * Rejects Markdown includes, which VitePress expands from the working tree at render time. It expands
 * them anywhere in the source, including inside code fences, so the check scans the raw text.
 */
function rejectIncludes(sourceFile: string, content: string): void {
  const include = findInclude(content);
  if (include !== undefined) {
    throw new Error(
      `Release snapshots can't freeze Markdown includes; inline the content instead: ${include} in ${sourceFile}`,
    );
  }
}

/** Throws when VitePress would still read a snippet from the working tree. */
export function assertSnippetsFrozen(
  markdown: MarkdownRenderer,
  sourceFile: string,
  content: string,
): void {
  const tokens = markdown.parse(content, { path: sourceFile });
  const snippet = tokens.find((token) => isSnippet(token.type, token.meta));
  if (snippet !== undefined) {
    const line = snippet.map ? `:${snippet.map[0] + 1}` : "";
    throw new Error(`Unresolved working-tree snippet in release snapshot: ${sourceFile}${line}`);
  }
}

/** Replaces VitePress snippet tokens with equivalent self-contained fenced blocks. */
export function freezeSnippets(
  markdown: MarkdownRenderer,
  sourceFile: string,
  content: string,
): string {
  rejectIncludes(sourceFile, content);
  const env: { path: string; content?: string } = { path: sourceFile };
  const tokens = markdown.parse(content, env);
  const offset = sourceOffset(content, env.content ?? content, sourceFile);
  const lines = content.split("\n");
  const fenceRenderer = markdown.renderer.rules.fence;
  if (!fenceRenderer) throw new Error("VitePress snippet renderer is unavailable");
  // The snippet renderer loads the file into token.content before it renders the fence. Without a
  // highlighter, that render stays synchronous instead of queueing a Shiki job nobody awaits.
  const options = { ...markdown.options, highlight: null };
  for (const [index, token] of [...tokens.entries()].reverse()) {
    if (!isSnippet(token.type, token.meta)) continue;
    if (!token.map) throw new Error(`Missing snippet location in ${sourceFile}`);
    const { info } = token;
    fenceRenderer(tokens, index, options, env, markdown.renderer);
    const fence = snippetFence(token.content);
    const [mappedStart, mappedEnd] = token.map;
    const start = mappedStart + offset;
    const end = mappedEnd + offset;
    const indentation = snippetPrefix(lines[start], sourceFile, start + 1);
    const continuation = continuationPrefix(indentation);
    const body = token.content.endsWith("\n") ? token.content.slice(0, -1) : token.content;
    const block = [
      `${indentation}${fence}${info}`,
      ...body.split("\n").map((line) => continuation + line),
      `${continuation}${fence}`,
    ];
    lines.splice(start, end - start, ...block);
  }
  return lines.join("\n");
}
