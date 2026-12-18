import {
  ASTERISK_CHAR,
  BACKSLASH_CHAR,
  BACKTICK_CHAR,
  BRACE_CLOSE_CHAR,
  BRACE_OPEN_CHAR,
  CARRIAGE_RETURN_CHAR,
  DOLLAR_CHAR,
  FORWARD_SLASH_CHAR,
  LINE_FEED_CHAR,
  QUOTE_DOUBLE_CHAR,
  QUOTE_SINGLE_CHAR,
} from "@cssdoc/regex";

/** Skip a JS `${ … }` interpolation starting at `start` (the `$`). Returns the index just past the `}`. */
export function skipInterpolation(src: string, start: number): number {
  let depth = 0;
  let i = start + 1; // past '$'
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === BRACE_OPEN_CHAR) depth++;
    else if (c === BRACE_CLOSE_CHAR) {
      depth--;
      if (depth === 0) return i + 1;
    } else i = skipInterpolationLexeme(src, i);
  }
  return Math.min(i, src.length);
}

/** Skips strings, templates, and comments that can contain non-structural braces. */
function skipInterpolationLexeme(src: string, start: number): number {
  const c = src[start];
  if (c === QUOTE_SINGLE_CHAR || c === QUOTE_DOUBLE_CHAR) return skipString(src, start, c);
  if (c === BACKTICK_CHAR) return skipTemplate(src, start);
  return c === FORWARD_SLASH_CHAR ? skipComment(src, start) : start;
}

/** Skips a JavaScript comment, or leaves an ordinary slash in place. */
function skipComment(src: string, start: number): number {
  if (src[start + 1] === FORWARD_SLASH_CHAR) return skipLineComment(src, start);
  if (src[start + 1] === ASTERISK_CHAR) return skipBlockComment(src, start);
  return start;
}

/** Returns the newline or end of source after a JavaScript line comment. */
export function skipLineComment(src: string, start: number): number {
  let end = start;
  while (end < src.length && src[end] !== LINE_FEED_CHAR && src[end] !== CARRIAGE_RETURN_CHAR) {
    end++;
  }
  return end;
}

/** Returns the closing slash or end of source after a JavaScript block comment. */
export function skipBlockComment(src: string, start: number): number {
  let end = start + 2;
  while (end < src.length && !(src[end] === ASTERISK_CHAR && src[end + 1] === FORWARD_SLASH_CHAR)) {
    end++;
  }
  return Math.min(end + 1, src.length);
}

/** Skip a quoted string starting at `start` (the quote). Returns the index of the closing quote. */
export function skipString(src: string, start: number, quote: string): number {
  let i = start + 1;
  for (; i < src.length; i++) {
    if (src[i] === BACKSLASH_CHAR) i++;
    else if (src[i] === quote) return i;
  }
  return i;
}

/** Skip a (non-CSS) template literal starting at `start` (the backtick). Returns the closing backtick index. */
export function skipTemplate(src: string, start: number): number {
  let i = start + 1;
  for (; i < src.length; i++) {
    if (src[i] === BACKSLASH_CHAR) i++;
    else if (src[i] === BACKTICK_CHAR) return i;
    else if (src[i] === DOLLAR_CHAR && src[i + 1] === BRACE_OPEN_CHAR) {
      i = skipInterpolation(src, i) - 1;
    }
  }
  return i;
}
