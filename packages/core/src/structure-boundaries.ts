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
  WHITESPACE_RUN,
} from "@cssdoc/regex";

import type { FramedCommentLine } from "./framing.ts";

/** Matches an inline tag at the start of structure metadata. */
const INLINE_TAG: RegExp = /^\{@\w+\b[^}]*\}?/u;
/** Matches a 1.0 description divider. */
const DESCRIPTION_SEPARATOR: RegExp = /^(?:—|-)(?=\s|$)/u;
/** Closing delimiter for each nested CSS construct. */
const STRUCTURE_DELIMITERS = new Map([
  [BRACE_OPEN_CHAR, BRACE_CLOSE_CHAR],
  [BRACKET_OPEN_CHAR, BRACKET_CLOSE_CHAR],
  [PAREN_OPEN_CHAR, PAREN_CLOSE_CHAR],
]);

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
 * @param cssSubject - Whether top-level quotes delimit CSS strings.
 * @returns Shared header ranges, or undefined when no top-level divider is present.
 */
export function analyzeDocCommentHeader(
  line: string,
  argumentStart: number,
  cssSubject = true,
): DocCommentHeaderAnalysis | undefined {
  const result = scanStructure(
    line,
    { stack: [], comment: false, escaped: false },
    true,
    cssSubject,
  );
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

/** Determines whether a following line can continue an at-rule header. */
function continuesAtRuleHeader(
  index: number,
  lineIndex: number,
  text: string,
  state: StructureBoundaryState,
): boolean {
  if (index === lineIndex || state.stack.length > 0 || state.comment || state.quote !== undefined) {
    return true;
  }
  const trimmed = text.trim();
  return !trimmed || trimmed.startsWith(BRACE_OPEN_CHAR);
}

/** Distinguishes a CSS block opener from braces inside inline metadata. */
function isAtRuleCssBlock(text: string, openAt: number): boolean {
  const tag = INLINE_TAG.exec(text.slice(openAt))?.[0];
  return !(tag?.endsWith(BRACE_CLOSE_CHAR) && !tag.includes(BRACE_OPEN_CHAR, 1));
}

/** Classifies the first CSS block or statement boundary on a scanned line. */
function isAtRuleBoundary(text: string, result: StructureScanResult): boolean | undefined {
  if (result.statementAt !== undefined && result.statementAt < (result.openAt ?? Infinity)) {
    return true;
  }
  return result.openAt === undefined ? undefined : isAtRuleCssBlock(text, result.openAt);
}

/**
 * Check whether a top-level at-rule has a CSS block or statement terminator.
 *
 * @param line - The potential at-rule line.
 * @param lines - The framed comment lines.
 * @param lineIndex - The index of the potential at-rule line.
 * @returns Whether it has a CSS block or statement terminator.
 */
export function opensStructureAtRule(
  line: string,
  lines: readonly FramedCommentLine[],
  lineIndex: number,
): boolean {
  const state: StructureBoundaryState = { stack: [], comment: false, escaped: false };
  for (let index = lineIndex; index < lines.length; index++) {
    const text = index === lineIndex ? line : lines[index].text;
    if (!continuesAtRuleHeader(index, lineIndex, text, state)) return false;
    const result = scanStructure(text, state, false);
    const boundary = isAtRuleBoundary(text, result);
    if (boundary !== undefined) return boundary;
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

/** Updates nested CSS delimiters and reports a newly opened top-level block. */
function updateStructureNesting(char: string, state: StructureBoundaryState): boolean {
  if (STRUCTURE_DELIMITERS.has(char)) {
    const opened = char === BRACE_OPEN_CHAR && state.stack.length === 0;
    state.stack.push(char);
    return opened;
  }
  const top = state.stack.at(-1);
  if (top !== undefined && STRUCTURE_DELIMITERS.get(top) === char) {
    state.stack.pop();
  }
  return false;
}

/**
 * Find the final top-level selector compound without splitting strings or nested CSS functions.
 *
 * @param selector - A CSS selector or selector chain.
 * @returns The last compound as authored.
 */
export function finalSelectorCompound(selector: string): string {
  const state: StructureBoundaryState = { stack: [], comment: false, escaped: false };
  let start = 0;
  for (let index = 0; index < selector.length; index++) {
    const consumed = consumeCssLexical(selector, index, state);
    if (consumed) {
      index += consumed - 1;
      continue;
    }
    const started = startCssQuoteOrComment(selector, index, state);
    if (started) {
      index += started - 1;
      continue;
    }
    const char = selector[index];
    if (
      state.stack.length === 0 &&
      (WHITESPACE_RUN.test(char) || char === ">" || char === "+" || char === "~" || char === ",")
    ) {
      start = index + 1;
    }
    updateStructureNesting(char, state);
  }
  return selector.slice(start).trim();
}

/** Finds a description divider outside nested CSS constructs. */
function structureDivider(
  line: string,
  index: number,
  state: StructureBoundaryState,
): string | undefined {
  if (state.stack.length > 0 || index === 0) return undefined;
  if (line[index - 1] !== " " && line[index - 1] !== "\t") return undefined;
  return DESCRIPTION_SEPARATOR.exec(line.slice(index))?.[0];
}

/** Accumulates nesting, at-rule, and optional description-divider results. */
interface StructureScanResult {
  opened: boolean;
  divider: boolean;
  openAt?: number;
  statementAt?: number;
  dividerAt?: number;
  dividerLength?: number;
}

/** Records a top-level statement terminator outside strings and nested constructs. */
function recordStatementBoundary(
  char: string,
  index: number,
  state: StructureBoundaryState,
  result: StructureScanResult,
): void {
  if (char === ";" && state.stack.length === 0) result.statementAt ??= index;
}

/** Scans one structure character and updates the shared boundary result. */
function scanStructureCharacter(
  line: string,
  index: number,
  state: StructureBoundaryState,
  findDivider: boolean,
  result: StructureScanResult,
  cssSubject: boolean,
): number {
  const consumed = consumeCssLexical(line, index, state);
  if (consumed) return consumed - 1;
  if (findDivider) {
    const match = structureDivider(line, index, state);
    if (match) {
      result.divider = true;
      result.dividerAt = index;
      result.dividerLength = match.length;
      return 0;
    }
  }
  const started =
    cssSubject || state.stack.length > 0 || line[index] === FORWARD_SLASH_CHAR
      ? startCssQuoteOrComment(line, index, state)
      : 0;
  if (started) return started - 1;
  recordStatementBoundary(line[index], index, state, result);
  if (updateStructureNesting(line[index], state)) {
    result.opened = true;
    result.openAt ??= index;
  }
  return 0;
}

/** Scans structure text for CSS boundaries and an optional top-level divider. */
function scanStructure(
  input: string,
  state: StructureBoundaryState,
  findDivider: boolean,
  cssSubject = true,
): StructureScanResult {
  const line = input.endsWith(CARRIAGE_RETURN_CHAR) ? input.slice(0, -1) : input;
  const result: StructureScanResult = { opened: false, divider: false };
  for (let i = 0; i < line.length; i++) {
    const skipped = scanStructureCharacter(line, i, state, findDivider, result, cssSubject);
    if (result.divider) break;
    i += skipped;
  }
  if (state.escaped) state.escaped = false;
  else state.quote = undefined;
  return result;
}
