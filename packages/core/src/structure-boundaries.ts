import {
  ASTERISK_CHAR,
  BACKSLASH_CHAR,
  BRACE_CLOSE_CHAR,
  BRACE_OPEN_CHAR,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  FORWARD_SLASH_CHAR,
  PAREN_CLOSE_CHAR,
  PAREN_OPEN_CHAR,
  QUOTE_DOUBLE_CHAR,
  QUOTE_SINGLE_CHAR,
  CARRIAGE_RETURN_CHAR,
} from "@cssdoc/regex";

import type { FramedCommentLine } from "./framing.ts";

const INLINE_TAG: RegExp = /^\{@\w+\b[^}]*\}?/u;
const DESCRIPTION_SEPARATOR: RegExp = /^(?!-{2})(?:—|-{1,2})(?=\s|$)/u;

/** CSS string, comment, and escape state for source scanners. */
export interface CssLexicalState {
  /** Open CSS string delimiter, if any. */
  quote?: string;
  /** Whether a CSS comment is open. */
  comment: boolean;
  /** Whether the previous character escaped the next character. */
  escaped: boolean;
}

/** CSS lexical state carried between lines of a structure block. */
export interface StructureBoundaryState extends CssLexicalState {
  /** Open CSS blocks, brackets, and functions, in nesting order. */
  stack: string[];
}

/** One tag-line header analysis, shared by block collection and prose/example parsing. */
export interface DocCommentHeaderAnalysis {
  /** End of the tag name and start of its argument/header text. */
  argumentStart: number;
  /** End of the argument/header text before the divider. */
  argumentEnd: number;
  /** Start of the description divider. */
  dividerStart: number;
  /** Exclusive end of the description divider. */
  dividerEnd: number;
  /** Start of framing-free prose after the divider and optional space. */
  proseStart: number;
}

/**
 * Analyze a tag header once, outside the block collector, prose extractor, and examples.
 *
 * @param line - The framing-free first line of one block.
 * @param argumentStart - Offset immediately after the matched tag name.
 * @returns Shared header ranges, or undefined when no top-level divider is present.
 */
export function analyzeDocCommentHeader(
  line: string,
  argumentStart: number,
): DocCommentHeaderAnalysis | undefined {
  const result = scanStructure(line, { stack: [], comment: false, escaped: false }, true);
  if (result.dividerAt === undefined || result.dividerLength === undefined) return undefined;
  const dividerEnd = result.dividerAt + result.dividerLength;
  let start = argumentStart;
  while (start < line.length && (line[start] === " " || line[start] === "\t")) {
    start++;
  }
  return {
    argumentStart: start,
    argumentEnd: result.dividerAt,
    dividerStart: result.dividerAt,
    dividerEnd,
    proseStart: line[dividerEnd] === " " ? dividerEnd + 1 : dividerEnd,
  };
}

/**
 * Advance the CSS lexical state over one framed structure line.
 *
 * @param line - The structure line, excluding its line feed.
 * @param state - Mutable state from earlier lines.
 * @returns Whether the line opened a top-level CSS block.
 */
export function scanStructureLine(line: string, state: StructureBoundaryState): boolean {
  return scanStructure(line, state, false).opened;
}

/**
 * Check for a documentation divider outside CSS strings and nested constructs.
 *
 * @param line - A potential at-rule or documentation tag line.
 * @returns Whether the line has a top-level description divider.
 */
export function hasStructureDocDivider(line: string): boolean {
  return scanStructure(line, { stack: [], comment: false, escaped: false }, true).divider;
}

/**
 * Find the text following a top-level documentation divider.
 *
 * @param line - The documentation tag line.
 * @returns The offset after the divider and its optional formatting space.
 */
export function docProseStart(line: string): number | undefined {
  const result = analyzeDocCommentHeader(line, 0);
  return result?.proseStart;
}

/**
 * Check whether a top-level at-rule opens a CSS block rather than header metadata.
 *
 * @param line - The potential at-rule line.
 * @param lines - The framed comment lines.
 * @param lineIndex - The index of the potential at-rule line.
 * @returns Whether it opens a CSS block.
 */
export function opensStructureAtRule(
  line: string,
  lines: readonly FramedCommentLine[],
  lineIndex: number,
): boolean {
  const state: StructureBoundaryState = { stack: [], comment: false, escaped: false };
  for (let index = lineIndex; index < lines.length; index++) {
    const text = index === lineIndex ? line : lines[index].text;
    if (index > lineIndex && state.stack.length === 0 && !state.comment && !state.quote) {
      const trimmed = text.trim();
      if (!trimmed) continue;
      if (!trimmed.startsWith(BRACE_OPEN_CHAR)) return false;
    }
    const result = scanStructure(text, state, false);
    if (result.openAt !== undefined) {
      const tag = INLINE_TAG.exec(text.slice(result.openAt))?.[0];
      return !(tag?.endsWith(BRACE_CLOSE_CHAR) && !tag.includes(BRACE_OPEN_CHAR, 1));
    }
  }
  return false;
}

/** Consume an escape, comment body, or existing string; return the number of source characters. */
export function consumeCssLexical(
  line: string,
  index: number,
  state: CssLexicalState,
  inQuote = true,
): number {
  const char = line[index];
  if (state.comment) {
    if (char === ASTERISK_CHAR && line[index + 1] === FORWARD_SLASH_CHAR) {
      state.comment = false;
      return 2;
    }
    return 1;
  }
  if (state.escaped) {
    state.escaped = false;
    return 1;
  }
  if (char === BACKSLASH_CHAR) {
    state.escaped = true;
    return 1;
  }
  if (inQuote && state.quote) {
    if (char === state.quote) state.quote = undefined;
    return 1;
  }
  return 0;
}

/** Start a CSS string or comment when the caller's grammar permits one. */
export function startCssQuoteOrComment(
  line: string,
  index: number,
  state: CssLexicalState,
): number {
  const char = line[index];
  if (char === QUOTE_SINGLE_CHAR || char === QUOTE_DOUBLE_CHAR) {
    state.quote = char;
    return 1;
  }
  if (char === FORWARD_SLASH_CHAR && line[index + 1] === ASTERISK_CHAR) {
    state.comment = true;
    return 2;
  }
  return 0;
}

function updateStructureNesting(char: string, state: StructureBoundaryState): boolean {
  if (char === BRACE_OPEN_CHAR || char === BRACKET_OPEN_CHAR || char === PAREN_OPEN_CHAR) {
    const opened = char === BRACE_OPEN_CHAR && state.stack.length === 0;
    state.stack.push(char);
    return opened;
  } else if (
    (char === BRACE_CLOSE_CHAR && state.stack.at(-1) === BRACE_OPEN_CHAR) ||
    (char === BRACKET_CLOSE_CHAR && state.stack.at(-1) === BRACKET_OPEN_CHAR) ||
    (char === PAREN_CLOSE_CHAR && state.stack.at(-1) === PAREN_OPEN_CHAR)
  ) {
    state.stack.pop();
  }
  return false;
}

function structureDivider(
  line: string,
  index: number,
  state: StructureBoundaryState,
): string | undefined {
  if (state.stack.length > 0 || index === 0) return undefined;
  if (line[index - 1] !== " " && line[index - 1] !== "\t") return undefined;
  return DESCRIPTION_SEPARATOR.exec(line.slice(index))?.[0];
}

function scanStructure(
  input: string,
  state: StructureBoundaryState,
  findDivider: boolean,
): {
  opened: boolean;
  divider: boolean;
  openAt?: number;
  dividerAt?: number;
  dividerLength?: number;
} {
  const line = input.endsWith(CARRIAGE_RETURN_CHAR) ? input.slice(0, -1) : input;
  let opened = false;
  let openAt: number | undefined;
  let divider = false;
  let dividerAt: number | undefined;
  let dividerLength: number | undefined;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const consumed = consumeCssLexical(line, i, state);
    if (consumed) {
      i += consumed - 1;
      continue;
    }
    const match = findDivider ? structureDivider(line, i, state) : undefined;
    if (match) {
      divider = true;
      dividerAt = i;
      dividerLength = match.length;
      break;
    }
    const started = startCssQuoteOrComment(line, i, state);
    if (started) {
      i += started - 1;
    } else if (updateStructureNesting(char, state)) {
      opened = true;
      openAt ??= i;
    }
  }
  if (state.escaped) state.escaped = false;
  else state.quote = undefined;
  return { opened, divider, openAt, dividerAt, dividerLength };
}
