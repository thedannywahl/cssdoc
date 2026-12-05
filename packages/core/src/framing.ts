import { CARRIAGE_RETURN_CHAR, LINE_FEED_CHAR } from "@cssdoc/regex";

/** Matches indentation and an optional conventional asterisk on a comment line. */
const FRAMED_COMMENT_LINE_PREFIX: RegExp = /^[ \t]*\* ?/u;
/** Matches a block-comment opener at the beginning of the input. */
const COMMENT_OPENING: RegExp = /^\/\*\*?/u;

/** One comment line after optional framing removal, with offsets into the original input. */
export interface FramedCommentLine {
  /** Line text, excluding the line break but retaining a carriage return preceding a line feed. */
  text: string;
  /** Inclusive UTF-16 offset of the line text in the original input. */
  start: number;
  /** Exclusive UTF-16 offset of the line text in the original input. */
  end: number;
  /** The source character terminating the line, if any. */
  ending: typeof LINE_FEED_CHAR | typeof CARRIAGE_RETURN_CHAR | "";
}

/** Finds the end of one source line, treating CRLF as a single line ending. */
function framedLineEnd(raw: string, cursor: number, end: number): number {
  let lineEnd = cursor;
  while (
    lineEnd < end &&
    raw[lineEnd] !== CARRIAGE_RETURN_CHAR &&
    raw[lineEnd] !== LINE_FEED_CHAR
  ) {
    lineEnd++;
  }
  if (
    lineEnd < end &&
    raw[lineEnd] === CARRIAGE_RETURN_CHAR &&
    raw[lineEnd + 1] === LINE_FEED_CHAR
  ) {
    lineEnd++;
  }
  return lineEnd;
}

/** Returns the source line-ending character at a line boundary. */
function commentLineEnding(raw: string, lineEnd: number, end: number): FramedCommentLine["ending"] {
  if (lineEnd >= end) return "";
  return raw[lineEnd] === LINE_FEED_CHAR ? LINE_FEED_CHAR : CARRIAGE_RETURN_CHAR;
}

/** Computes the length of a conventional comment prefix to remove. */
function commentPrefixLength(rawLine: string, prefixes: "framed" | "none"): number {
  if (prefixes === "none") return 0;
  return FRAMED_COMMENT_LINE_PREFIX.exec(rawLine)?.[0].length ?? 0;
}

/** Determines whether the first nonempty continuation line uses comment framing. */
function hasCommentFraming(raw: string, start: number, end: number): boolean {
  const firstLineEnd = framedLineEnd(raw, start, end);
  let cursor = firstLineEnd < end ? firstLineEnd + 1 : end;
  while (cursor < end) {
    const lineEnd = framedLineEnd(raw, cursor, end);
    const line = raw.slice(cursor, lineEnd);
    if (line.trim()) return FRAMED_COMMENT_LINE_PREFIX.test(line);
    cursor = lineEnd + 1;
  }
  return false;
}

/** Excludes the closing delimiter and adjacent framing asterisks. */
function commentContentEnd(raw: string, start: number): number {
  if (start === 0 || !raw.endsWith("*/")) return raw.length;
  let end = raw.length - 2;
  while (end > start && raw[end - 1] === "*") end--;
  return end;
}

/**
 * Remove comment delimiters and optionally remove leading comment markers without losing offsets.
 *
 * @param raw - A block comment or its inner text.
 * @param prefixes - Remove conventional markers or retain unframed text.
 * @returns The untrimmed lines and their ranges relative to `raw`.
 */
export function frameCommentLines(raw: string, prefixes: "framed" | "none"): FramedCommentLine[] {
  const start = COMMENT_OPENING.exec(raw)?.[0].length ?? 0;
  const end = commentContentEnd(raw, start);
  const framing = start > 0 && hasCommentFraming(raw, start, end) ? prefixes : "none";
  const lines: FramedCommentLine[] = [];

  for (let cursor = start; cursor <= end;) {
    const lineEnd = framedLineEnd(raw, cursor, end);
    const ending = commentLineEnding(raw, lineEnd, end);
    const rawLine = raw.slice(cursor, lineEnd);
    const prefixLength = commentPrefixLength(rawLine, framing);
    const lineStart = cursor + prefixLength;
    lines.push({ text: raw.slice(lineStart, lineEnd), start: lineStart, end: lineEnd, ending });
    if (lineEnd === end) break;
    cursor = lineEnd + 1;
  }
  return lines;
}
