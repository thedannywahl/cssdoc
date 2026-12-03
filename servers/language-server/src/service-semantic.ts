import type { CssDocConfiguration } from "@cssdoc/core";
import { highlightDirectives, highlightDocComment } from "@cssdoc/providers";

import type { LspPosition, LspSemanticToken } from "./service-types.ts";

export type { LspSemanticToken } from "./service-types.ts";

/** Matches documentation comments, including an unfinished comment. */
const SEMANTIC_DOC_COMMENT: RegExp = /\/\*\*[\s\S]*?(?:\*\/|$)/gu;

/** Aliases a syntax highlight produced for a documentation comment. */
type DocHighlight = ReturnType<typeof highlightDocComment>[number];

/** Maps semantic token roles to their LSP legend indexes. */
const SEMANTIC_TYPES = { keyword: 0, variable: 1, type: 2, comment: 3, decorator: 4 };
/** Maps semantic token modifiers to their LSP legend bit indexes. */
const SEMANTIC_MODIFIERS = { modification: 1 };

/** Maps a comment highlight role to its semantic token type. */
function semanticHighlightType(role: DocHighlight["role"]): number {
  switch (role) {
    case "inlineTag":
    case "blockTag":
    case "structureAtRule":
      return SEMANTIC_TYPES.decorator;
    case "inlineContent":
    case "argument":
    case "property":
    case "structureSelector":
      return SEMANTIC_TYPES.variable;
    case "markdown":
      return SEMANTIC_TYPES.comment;
    default:
      return SEMANTIC_TYPES.keyword;
  }
}

/** Maps a comment highlight to semantic token modifier bits. */
function semanticHighlightModifiers(highlight: DocHighlight): number {
  if (highlight.role !== "argument") return 0;
  if (highlight.tag === "modifier") return 1 << SEMANTIC_MODIFIERS.modification;
  return 0;
}

/** Converts one documentation highlight into an LSP semantic token. */
function semanticHighlightToken(
  positionAt: (offset: number) => LspPosition,
  blockStart: number,
  highlight: DocHighlight,
): LspSemanticToken | undefined {
  if (highlight.role === "code") return undefined;
  const isTag = highlight.role === "inlineTag" || highlight.role === "blockTag";
  const position = positionAt(blockStart + highlight.start + (isTag ? 1 : 0));
  return {
    line: position.line,
    startCharacter: position.character,
    length: highlight.end - highlight.start - (isTag ? 1 : 0),
    tokenType: semanticHighlightType(highlight.role),
    tokenModifiers: semanticHighlightModifiers(highlight),
  };
}

/** Converts cssdoc directive highlights into semantic tokens. */
export function semanticDirectiveTokens(
  text: string,
  projected: string,
  positionAt: (offset: number) => LspPosition,
): LspSemanticToken[] {
  return highlightDirectives(projected, true).flatMap((directive) =>
    semanticDirectiveRange(text, directive, positionAt),
  );
}

/** Splits a directive highlight into line-relative semantic tokens. */
function semanticDirectiveRange(
  text: string,
  directive: ReturnType<typeof highlightDirectives>[number],
  positionAt: (offset: number) => LspPosition,
): LspSemanticToken[] {
  const tokenType = semanticDirectiveType(directive.role);
  const tokens: LspSemanticToken[] = [];
  for (let cursor = directive.start; cursor < directive.end;) {
    const newline = text.indexOf("\n", cursor);
    const end = newline === -1 ? directive.end : Math.min(newline, directive.end);
    const position = positionAt(cursor);
    const length = end - cursor - (end > cursor && text[end - 1] === "\r" ? 1 : 0);
    if (length > 0) {
      tokens.push({
        line: position.line,
        startCharacter: position.character,
        length,
        tokenType,
        tokenModifiers: 0,
      });
    }
    cursor = end + 1;
  }
  return tokens;
}

/** Maps directive highlight roles to their semantic token categories. */
function semanticDirectiveType(
  role: ReturnType<typeof highlightDirectives>[number]["role"],
): number {
  if (role === "directive") return SEMANTIC_TYPES.keyword;
  return role === "directiveTag" ? SEMANTIC_TYPES.decorator : SEMANTIC_TYPES.variable;
}

/** Converts all highlights in one comment into semantic tokens. */
function semanticCommentTokens(
  positionAt: (offset: number) => LspPosition,
  blockText: string,
  blockStart: number,
  configuration: CssDocConfiguration | undefined,
): LspSemanticToken[] {
  const tokens: LspSemanticToken[] = [];
  const highlights = highlightDocComment(blockText, configuration);
  for (const highlight of highlights) {
    const token = semanticHighlightToken(positionAt, blockStart, highlight);
    if (token) tokens.push(token);
  }
  return tokens;
}

/** Collects semantic tokens from every doc comment in a document. */
export function semanticDocCommentTokens(
  positionAt: (offset: number) => LspPosition,
  projected: string,
  configuration: CssDocConfiguration | undefined,
): LspSemanticToken[] {
  const tokens: LspSemanticToken[] = [];
  for (const block of projected.matchAll(SEMANTIC_DOC_COMMENT)) {
    tokens.push(...semanticCommentTokens(positionAt, block[0], block.index ?? 0, configuration));
  }
  return tokens;
}
