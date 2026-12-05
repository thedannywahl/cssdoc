import {
  BACKTICK_CHAR,
  CARRIAGE_RETURN_CHAR,
  GREATER_THAN_CHAR,
  LINE_ENDING,
  TILDE_CHAR,
} from "@cssdoc/regex";

/** Represents a block quote or list container around Markdown content. */
type Container = { kind: "quote" } | { kind: "list"; indent: number };

/** State for recognizing code blocks in framing-free documentation text. */
export interface CodeBoundaryState {
  /** Active Markdown containers, from outermost to innermost. */
  containers: Container[];
  /** An open fenced code block. */
  fence?: { marker: string; length: number; containers: Container[]; info: string };
  /** Whether an indented code block is active. */
  indented: boolean;
  /** Whether a paragraph is active in the current container. */
  paragraph: boolean;
}

/** Finds a matching backtick run of the same length as the opener. */
function closingBackticks(text: string, start: number, openingLength: number): number | undefined {
  let end = start + openingLength;
  while (end < text.length) {
    if (text[end] !== BACKTICK_CHAR) {
      end++;
      continue;
    }
    let closingLength = 1;
    while (text[end + closingLength] === BACKTICK_CHAR) closingLength++;
    if (closingLength === openingLength) return end + closingLength;
    end += closingLength;
  }
  return undefined;
}

/** Finds the next backtick that isn't escaped by an odd run of backslashes. */
function nextOpeningBacktick(text: string, from: number): number {
  let backslashes = 0;
  for (let index = from; index < text.length; index++) {
    if (text[index] === "\\") {
      backslashes++;
      continue;
    }
    if (text[index] === BACKTICK_CHAR && backslashes % 2 === 0) return index;
    backslashes = 0;
  }
  return text.length;
}

/** Find complete inline-backtick code spans without carrying unmatched openers across lines. */
export function inlineCodeRanges(text: string): Array<{
  /** Inclusive UTF-16 offset of the opening backticks in the supplied text. */
  start: number;
  /** Exclusive UTF-16 offset after the closing backticks in the supplied text. */
  end: number;
}> {
  const ranges: Array<{ start: number; end: number }> = [];
  let start = 0;
  while (start < text.length) {
    start = nextOpeningBacktick(text, start);
    if (start === text.length) break;
    let openingLength = 1;
    while (text[start + openingLength] === BACKTICK_CHAR) openingLength++;
    const end = closingBackticks(text, start, openingLength);
    if (end === undefined) break;
    ranges.push({ start, end });
    start = end;
  }
  return ranges;
}

/** Tracks source index, visual column, and pending tab width. */
type Cursor = { index: number; column: number; virtual: number };

/** Checks whether a line contains only spaces, tabs, or carriage returns. */
function isBlank(text: string): boolean {
  for (const char of text) {
    if (char !== " " && char !== "\t" && char !== CARRIAGE_RETURN_CHAR) return false;
  }
  return true;
}

/** Consumes indentation up to a visual-column limit, accounting for tabs. */
function whitespace(line: string, cursor: Cursor, limit: number): number {
  const start = cursor.column;
  while (cursor.column - start < limit) {
    if (cursor.virtual > 0) {
      const width = Math.min(cursor.virtual, limit - (cursor.column - start));
      cursor.virtual -= width;
      cursor.column += width;
      continue;
    }
    const char = line[cursor.index];
    if (char !== " " && char !== "\t") break;
    const width = char === "\t" ? 4 - (cursor.column % 4) : 1;
    cursor.index++;
    cursor.virtual = width;
  }
  return cursor.column - start;
}

/** Consumes one block-quote marker after allowed indentation. */
function quotePrefix(line: string, cursor: Cursor): boolean {
  const saved = { ...cursor };
  whitespace(line, cursor, 3);
  if (cursor.virtual > 0 || line[cursor.index] !== GREATER_THAN_CHAR) {
    Object.assign(cursor, saved);
    return false;
  }
  cursor.index++;
  cursor.column++;
  whitespace(line, cursor, 1);
  return true;
}

/** Parses one list marker and its indentation when present. */
function listPrefix(line: string, cursor: Cursor, allowEmpty: boolean): number | undefined {
  const saved = { ...cursor };
  whitespace(line, cursor, 3);
  if (cursor.virtual > 0 || !listMarker(line, cursor)) {
    Object.assign(cursor, saved);
    return undefined;
  }
  return finishListPrefix(line, cursor, saved, allowEmpty);
}

/** Consumes list-marker padding and computes the container indentation. */
function finishListPrefix(
  line: string,
  cursor: Cursor,
  saved: Cursor,
  allowEmpty: boolean,
): number | undefined {
  if (line[cursor.index] !== " " && line[cursor.index] !== "\t") {
    if (allowEmpty && isBlank(line.slice(cursor.index))) return cursor.column - saved.column + 1;
    Object.assign(cursor, saved);
    return undefined;
  }
  const paddingStart = { ...cursor };
  whitespace(line, cursor, 4);
  if (isBlank(line.slice(cursor.index))) {
    return finishBlankListPrefix(line, cursor, saved, paddingStart, allowEmpty);
  }
  if (cursor.virtual > 0 || line[cursor.index] === " " || line[cursor.index] === "\t") {
    Object.assign(cursor, paddingStart);
    whitespace(line, cursor, 1);
  }
  return cursor.column - saved.column;
}

/** Handles optional list padding on an otherwise blank line. */
function finishBlankListPrefix(
  line: string,
  cursor: Cursor,
  saved: Cursor,
  paddingStart: Cursor,
  allowEmpty: boolean,
): number | undefined {
  if (!allowEmpty) {
    Object.assign(cursor, saved);
    return undefined;
  }
  Object.assign(cursor, paddingStart);
  whitespace(line, cursor, 1);
  return cursor.column - saved.column;
}

/** Consumes a bullet or ordered-list marker. */
function listMarker(line: string, cursor: Cursor): boolean {
  const markerStart = cursor.index;
  const char = line[cursor.index];
  if (char === "-" || char === "+" || char === "*") {
    cursor.index++;
    cursor.column++;
  } else {
    while (
      cursor.index - markerStart < 9 &&
      line[cursor.index] >= "0" &&
      line[cursor.index] <= "9"
    ) {
      cursor.index++;
      cursor.column++;
    }
    if (
      cursor.index === markerStart ||
      (line[cursor.index] !== "." && line[cursor.index] !== ")")
    ) {
      return false;
    }
    cursor.index++;
    cursor.column++;
  }
  return true;
}

/** Adds successive quote and list containers from the current line. */
function appendContainers(
  line: string,
  cursor: Cursor,
  containers: Container[],
  allowEmpty: boolean,
): void {
  while (true) {
    if (quotePrefix(line, cursor)) {
      containers.push({ kind: "quote" });
      continue;
    }
    const content = { ...cursor };
    whitespace(line, content, 3);
    if (content.virtual === 0 && isThematicBreak(line.slice(content.index))) break;
    const indent = listPrefix(line, cursor, allowEmpty);
    if (indent === undefined) break;
    containers.push({ kind: "list", indent });
  }
}

/** Matches existing containers and optionally parses nested containers. */
function containerPrefix(
  line: string,
  previous: readonly Container[],
  addContainers: boolean,
  allowEmpty = false,
): { cursor: Cursor; containers: Container[]; matched: boolean } {
  const cursor: Cursor = { index: 0, column: 0, virtual: 0 };
  const containers: Container[] = [];
  for (const container of previous) {
    if (!matchContainerPrefix(line, cursor, container)) {
      return { cursor, containers, matched: false };
    }
    containers.push(container);
  }
  if (addContainers) appendContainers(line, cursor, containers, allowEmpty);
  return { cursor, containers, matched: true };
}

/** Consumes the prefix for one previously opened container. */
function matchContainerPrefix(line: string, cursor: Cursor, container: Container): boolean {
  if (container.kind === "quote") return quotePrefix(line, cursor);
  const saved = { ...cursor };
  if (whitespace(line, cursor, container.indent) >= container.indent) return true;
  if (isBlank(line.slice(cursor.index))) return true;
  Object.assign(cursor, saved);
  return false;
}

/** Parses a Markdown fence opener or closer at the current cursor. */
function fenceAt(
  line: string,
  cursor: Cursor,
): { marker: string; length: number; rest: string } | undefined {
  const at = { ...cursor };
  whitespace(line, at, 3);
  if (at.virtual > 0) return undefined;
  const marker = line[at.index];
  if (marker !== BACKTICK_CHAR && marker !== TILDE_CHAR) return undefined;
  const start = at.index;
  while (line[at.index] === marker) at.index++;
  const length = at.index - start;
  if (length < 3) return undefined;
  return { marker, length, rest: line.slice(at.index) };
}

/** Checks whether a line consists of a valid thematic-break marker. */
function isThematicBreak(line: string): boolean {
  const marker = line[0];
  if (marker !== "-" && marker !== "*" && marker !== "_") return false;
  let count = 0;
  for (const char of line) {
    if (char === marker) count++;
    else if (char !== " " && char !== "\t" && char !== CARRIAGE_RETURN_CHAR) return false;
  }
  return count >= 3;
}

/** Checks whether a heading, thematic break, or underline ends a paragraph. */
function endsParagraph(line: string): boolean {
  let index = 0;
  while (line[index] === "#") index++;
  if (
    index > 0 &&
    index <= 6 &&
    (index === line.length ||
      line[index] === " " ||
      line[index] === "\t" ||
      line[index] === CARRIAGE_RETURN_CHAR)
  ) {
    return true;
  }

  if (isThematicBreak(line)) return true;
  return isSetextUnderline(line);
}

/** Checks whether a line is a valid setext heading underline. */
function isSetextUnderline(line: string): boolean {
  const marker = line[0];
  if (marker !== "=" && marker !== "-") return false;
  return validSetextUnderline(line, marker);
}

/** Validates a sequence of underline markers and trailing whitespace. */
function validSetextUnderline(line: string, marker: string): boolean {
  let seenSpace = false;
  for (const char of line) {
    if (char === marker && !seenSpace) continue;
    if (char === " " || char === "\t" || char === CARRIAGE_RETURN_CHAR) {
      seenSpace = true;
      continue;
    }
    return false;
  }
  return true;
}

/** Tests whether a line remains inside the active fence's containers. */
function fenceContinues(line: string, state: CodeBoundaryState): boolean {
  return state.fence !== undefined && containerPrefix(line, state.fence.containers, false).matched;
}

/** A half-open source range for one line in a fenced code block. */
interface CodeFenceRange {
  /** Inclusive UTF-16 offset of the line. */
  start: number;
  /** Exclusive UTF-16 offset of the line. */
  end: number;
}

/** Selects the code-bearing content of a line before boundary scanning. */
type CodeFenceLine = (line: string, first: boolean) => { text: string; offset: number } | undefined;

/** Scanned fenced lines and the opener of an unclosed fence, when present. */
interface CodeFenceScan {
  /** Lines that belong to fenced code blocks. */
  ranges: CodeFenceRange[];
  /** Opener range when a fence remains open at end of input. */
  unclosed?: CodeFenceRange;
}

/** Mutable state used while collecting fence ranges. */
interface CodeFenceScannerState extends CodeFenceScan {
  boundary: CodeBoundaryState;
}

/** Adds one prepared line to the shared fence scan. */
function scanCodeFenceLine(
  lineStart: number,
  end: number,
  prepared: { text: string; offset: number },
  state: CodeFenceScannerState,
): void {
  const previousFence = state.boundary.fence;
  const wasFenced = fenceContinues(prepared.text, state.boundary);
  scanCodeBoundaryLine(prepared.text, state.boundary);
  const range = { start: lineStart + prepared.offset, end };
  if ((wasFenced || state.boundary.fence) && range.end > range.start) state.ranges.push(range);
  if (previousFence !== state.boundary.fence) {
    state.unclosed = state.boundary.fence ? range : undefined;
  }
}

/**
 * Scan Markdown lines once for fenced-code ranges and an optional unclosed opener.
 *
 * @param text - Framing-free Markdown text.
 * @param prepareLine - Optional line projection that excludes non-prose prefixes.
 * @returns Fenced line ranges and the opener of any unclosed fence.
 */
export function scanCodeFences(text: string, prepareLine?: CodeFenceLine): CodeFenceScan {
  const endingPattern = new RegExp(LINE_ENDING, "gu");
  const state: CodeFenceScannerState = {
    boundary: { containers: [], indented: false, paragraph: false },
    ranges: [],
  };
  let start = 0;
  let first = true;
  for (const ending of [...text.matchAll(endingPattern), undefined]) {
    const end = ending?.index ?? text.length;
    const line = text.slice(start, end);
    const prepared =
      prepareLine?.(line, first) ?? (prepareLine ? undefined : { text: line, offset: 0 });
    if (prepared) scanCodeFenceLine(start, end, prepared, state);
    start = end + (ending?.[0].length ?? 0);
    first = false;
  }
  return {
    ranges: state.ranges,
    ...(state.boundary.fence && state.unclosed ? { unclosed: state.unclosed } : {}),
  };
}

/** Returns the container prefix length of a line inside the active fence. */
export function fenceContentOffset(line: string, state: CodeBoundaryState): number | undefined {
  if (!state.fence) return undefined;
  const prefix = containerPrefix(line, state.fence.containers, false);
  return prefix.matched ? prefix.cursor.index : undefined;
}

/** Closes an active fence when a matching container-aligned marker appears. */
function scanFencedLine(
  line: string,
  state: CodeBoundaryState,
  open: NonNullable<CodeBoundaryState["fence"]>,
): boolean | undefined {
  const prefix = containerPrefix(line, open.containers, false);
  if (!prefix.matched) {
    state.fence = undefined;
    state.paragraph = false;
    return undefined;
  }
  const fence = fenceAt(line, prefix.cursor);
  if (fence && fence.marker === open.marker && fence.length >= open.length && isBlank(fence.rest)) {
    state.fence = undefined;
    state.paragraph = false;
  }
  return true;
}

/** Matches current containers or resets state for a new container context. */
function resolveContainerPrefix(
  line: string,
  state: CodeBoundaryState,
): ReturnType<typeof containerPrefix> | undefined {
  let prefix = containerPrefix(line, state.containers, true, !state.paragraph);
  if (prefix.matched) return prefix;
  const continuation = { ...prefix.cursor };
  if (
    state.paragraph &&
    whitespace(line, continuation, 4) === 4 &&
    !isBlank(line.slice(continuation.index))
  ) {
    return undefined;
  }
  prefix = containerPrefix(line, prefix.containers, true, true);
  state.paragraph = false;
  state.indented = false;
  return prefix;
}

/** Updates code-block and paragraph state for a non-blank content line. */
function scanContentLine(
  line: string,
  prefix: ReturnType<typeof containerPrefix>,
  state: CodeBoundaryState,
): boolean {
  if (prefix.containers.length !== state.containers.length) state.paragraph = false;
  state.containers = prefix.containers;
  const content = line.slice(prefix.cursor.index);
  if (isBlank(content)) {
    state.paragraph = false;
    return state.indented;
  }
  const indentation = { ...prefix.cursor };
  const indent = whitespace(line, indentation, 4);
  if (state.indented && indent >= 4) return true;
  state.indented = false;
  if (!state.paragraph && indent >= 4) {
    state.indented = true;
    return true;
  }
  return scanParagraphLine(line, indentation.index, indent, prefix, state);
}

/** Detects fence openers and updates paragraph continuation state. */
function scanParagraphLine(
  line: string,
  contentStart: number,
  indent: number,
  prefix: ReturnType<typeof containerPrefix>,
  state: CodeBoundaryState,
): boolean {
  const fence = fenceAt(line, prefix.cursor);
  if (fence && (fence.marker !== BACKTICK_CHAR || !fence.rest.includes(BACKTICK_CHAR))) {
    state.fence = {
      marker: fence.marker,
      length: fence.length,
      containers: [...state.containers],
      info: fence.rest,
    };
    state.paragraph = false;
    return true;
  }
  state.paragraph = indent > 3 || !endsParagraph(line.slice(contentStart));
  return false;
}

/**
 * Advance Markdown code-block state for one framing-free line.
 *
 * @param line - The line, without its line feed.
 * @param state - Mutable state for the current documentation block.
 * @returns Whether this line belongs to a fenced or indented code block.
 */
export function scanCodeBoundaryLine(line: string, state: CodeBoundaryState): boolean {
  if (state.fence) {
    const fenced = scanFencedLine(line, state, state.fence);
    if (fenced !== undefined) return fenced;
  }
  const prefix = resolveContainerPrefix(line, state);
  return prefix === undefined ? false : scanContentLine(line, prefix, state);
}
