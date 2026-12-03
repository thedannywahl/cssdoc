import type { CssDocConfiguration } from "@cssdoc/core";
import { highlightDirectives, highlightDocComment } from "@cssdoc/providers";
import { LINE_ENDING as REGEX_LINE_ENDING, type NamedRegExp } from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import type { LspSemanticToken } from "./service-types.ts";
import { positionAt, requiredCapture } from "./service-utils.ts";

export type { LspSemanticToken } from "./service-types.ts";

const SEMANTIC_TOKENS_LINE_ENDING: RegExp = REGEX_LINE_ENDING;
const SEMANTIC_DOC_COMMENT: RegExp = /\/\*\*[\s\S]*?(?:\*\/|$)/gu;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures a documentation tag name and its inline value. */
const SEMANTIC_TAG =
  /@(?<name>[\w-]+)(?:\s+(?<text>\S(?:[^*]*?[^\s*])?))?(?=\s*(?:\*|$))/gu as NamedRegExp<
    LocalCaptureNames["service-semantic.SEMANTIC_TAG"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** Aliases a syntax highlight produced for a documentation comment. */
type DocHighlight = ReturnType<typeof highlightDocComment>[number];

/** Maps semantic token roles to their LSP legend indexes. */
const SEMANTIC_TYPES = { keyword: 0, variable: 1, type: 2, comment: 3, decorator: 4 };
/** Maps semantic token modifiers to their LSP legend bit indexes. */
const SEMANTIC_MODIFIERS = { deprecated: 0, modification: 1, optional: 2 };

/** Builds semantic token modifier bits for a documentation tag. */
function semanticModifierFlags(tagName: string): number {
  let flags = 0;
  if (tagName === "deprecated") flags |= 1 << SEMANTIC_MODIFIERS.deprecated;
  if (tagName === "modifier") flags |= 1 << SEMANTIC_MODIFIERS.modification;
  if (tagName.startsWith("css")) flags |= 1 << SEMANTIC_MODIFIERS.optional;
  return flags;
}

/** Maps a comment highlight role to its semantic token type. */
function semanticHighlightType(role: DocHighlight["role"]): number {
  switch (role) {
    case "inlineTag":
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
  return highlight.tag.startsWith("css") ? 1 << SEMANTIC_MODIFIERS.optional : 0;
}

/** Converts one documentation highlight into an LSP semantic token. */
function semanticHighlightToken(
  text: string,
  blockStart: number,
  highlight: DocHighlight,
): LspSemanticToken | undefined {
  if (highlight.role === "code") return undefined;
  const isTag = highlight.role === "inlineTag";
  const position = positionAt(text, blockStart + highlight.start + (isTag ? 1 : 0));
  return {
    line: position.line,
    startCharacter: position.character,
    length: highlight.end - highlight.start - (isTag ? 1 : 0),
    tokenType: semanticHighlightType(highlight.role),
    tokenModifiers: semanticHighlightModifiers(highlight),
  };
}

/** Creates semantic tokens for unhighlighted content within a tag value. */
function semanticValueTokens(
  text: string,
  blockStart: number,
  valueStart: number,
  valueEnd: number,
  flags: number,
  highlights: DocHighlight[],
): LspSemanticToken[] {
  const tokens: LspSemanticToken[] = [];
  let cursor = valueStart;
  const blockers = highlights.filter(
    (item) => item.role !== "blockTag" && item.start < valueEnd && item.end > valueStart,
  );
  for (const blocker of [...blockers, { start: valueEnd, end: valueEnd }]) {
    const end = Math.min(valueEnd, blocker.start);
    if (end > cursor) {
      const position = positionAt(text, blockStart + cursor);
      tokens.push({
        line: position.line,
        startCharacter: position.character,
        length: end - cursor,
        tokenType: SEMANTIC_TYPES.variable,
        tokenModifiers: flags,
      });
    }
    cursor = Math.max(cursor, blocker.end);
  }
  return tokens;
}

/** Creates semantic tokens for a block tag and its value. */
function semanticBlockTagTokens(
  text: string,
  blockText: string,
  blockStart: number,
  highlight: DocHighlight,
  highlights: DocHighlight[],
): LspSemanticToken[] {
  const line = blockText.slice(highlight.start).split(SEMANTIC_TOKENS_LINE_ENDING, 1)[0];
  SEMANTIC_TAG.lastIndex = 0;
  const match = SEMANTIC_TAG.exec(line);
  SEMANTIC_TAG.lastIndex = 0;
  if (!match || match.index !== 0) return [];
  const tagName = requiredCapture(match.groups.name);
  const tagValue = match.groups.text;
  const position = positionAt(text, blockStart + highlight.start + 1);
  const tokens: LspSemanticToken[] = [
    {
      line: position.line,
      startCharacter: position.character,
      length: tagName.length,
      tokenType: SEMANTIC_TYPES.decorator,
      tokenModifiers: 0,
    },
  ];
  if (tagValue) {
    const start = highlight.start + match[0].indexOf(tagValue, tagName.length + 1);
    tokens.push(
      ...semanticValueTokens(
        text,
        blockStart,
        start,
        start + Math.min(tagValue.length, 50),
        semanticModifierFlags(tagName),
        highlights,
      ),
    );
  }
  return tokens;
}

/** Converts cssdoc directive highlights into semantic tokens. */
export function semanticDirectiveTokens(text: string, projected: string): LspSemanticToken[] {
  return highlightDirectives(projected, true).flatMap((directive) =>
    semanticDirectiveRange(text, directive),
  );
}

/** Splits a directive highlight into line-relative semantic tokens. */
function semanticDirectiveRange(
  text: string,
  directive: ReturnType<typeof highlightDirectives>[number],
): LspSemanticToken[] {
  const tokenType = semanticDirectiveType(directive.role);
  const tokens: LspSemanticToken[] = [];
  for (let cursor = directive.start; cursor < directive.end;) {
    const newline = text.indexOf("\n", cursor);
    const end = newline === -1 ? directive.end : Math.min(newline, directive.end);
    const position = positionAt(text, cursor);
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
  text: string,
  blockText: string,
  blockStart: number,
  configuration: CssDocConfiguration | undefined,
): LspSemanticToken[] {
  const tokens: LspSemanticToken[] = [];
  const highlights = highlightDocComment(blockText, configuration);
  for (const highlight of highlights) {
    if (highlight.role === "blockTag") {
      tokens.push(...semanticBlockTagTokens(text, blockText, blockStart, highlight, highlights));
      continue;
    }
    const token = semanticHighlightToken(text, blockStart, highlight);
    if (token) tokens.push(token);
  }
  return tokens;
}

/** Collects semantic tokens from every doc comment in a document. */
export function semanticDocCommentTokens(
  text: string,
  projected: string,
  configuration: CssDocConfiguration | undefined,
): LspSemanticToken[] {
  const tokens: LspSemanticToken[] = [];
  for (const block of projected.matchAll(SEMANTIC_DOC_COMMENT)) {
    tokens.push(...semanticCommentTokens(text, block[0], block.index ?? 0, configuration));
  }
  return tokens;
}
