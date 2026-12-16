import { BACKSLASH_CHAR, BACKTICK_CHAR, CARRIAGE_RETURN_CHAR, LINE_FEED_CHAR } from "@cssdoc/regex";

/** Copies or masks a source range without changing offsets. */
export function writeProjectionRange(
  out: string[],
  source: string,
  range: { start: number; end: number },
  mask: boolean,
  decodeTemplateBackticks = false,
): void {
  for (let i = range.start; i < range.end && i < source.length; i++) {
    const char = source[i];
    if (decodeTemplateBackticks && isEscapedTemplateBacktick(source, i, range.end)) {
      i = writeEscapedTemplateBacktickRun(out, source, i, range.end) - 1;
      continue;
    }
    out[i] = mask && char !== LINE_FEED_CHAR && char !== CARRIAGE_RETURN_CHAR ? "a" : char;
  }
}

/** Returns whether an escaped backtick starts within the projection range. */
function isEscapedTemplateBacktick(source: string, index: number, limit: number): boolean {
  return (
    source[index] === BACKSLASH_CHAR && source[index + 1] === BACKTICK_CHAR && index + 1 < limit
  );
}

/** Compacts escaped backticks while padding to keep later offsets unchanged. */
function writeEscapedTemplateBacktickRun(
  out: string[],
  source: string,
  start: number,
  limit: number,
): number {
  let end = start;
  while (source[end] === BACKSLASH_CHAR && source[end + 1] === BACKTICK_CHAR && end + 1 < limit) {
    end += 2;
  }
  const count = (end - start) / 2;
  for (let offset = 0; offset < count; offset++) out[start + offset] = BACKTICK_CHAR;
  for (let offset = count; offset < count * 2; offset++) out[start + offset] = " ";
  return end;
}

/** Keeps line-break evidence for interpolation classification without shifting projection offsets. */
function projectWhitespaceEscape(
  out: string[],
  index: number,
  quote: string,
  lineBreaks: number[],
): void {
  const next = out[index + 1];
  if (quote || !["n", "r", "t", "f"].includes(next)) return;
  if (next === "n" || next === "r") lineBreaks.push(index);
  out[index] = " ";
  out[index + 1] = " ";
}

/** Restores projected line-break evidence only for classifying interpolations. */
export function templateInterpolationSource(
  source: string,
  out: string[],
  lineBreaks: readonly number[],
  interpolationCount: number,
): string {
  if (interpolationCount === 0) return source;
  const chars = [...out];
  for (const offset of lineBreaks) chars[offset] = LINE_FEED_CHAR;
  return chars.join("");
}

/** Replaces JavaScript whitespace escapes outside CSS strings and comments with offset-safe spaces. */
export function projectTemplateWhitespace(
  out: string[],
  range: { start: number; end: number },
  lineBreaks: number[],
): void {
  let quote = "";
  let comment = false;
  for (let i = range.start; i < range.end; i++) {
    const char = out[i];
    const next = out[i + 1];
    if (comment) {
      if (char === "*" && next === "/") {
        comment = false;
        i++;
      }
    } else if (char === BACKSLASH_CHAR && i + 1 < range.end) {
      projectWhitespaceEscape(out, i, quote, lineBreaks);
      i++;
    } else if (quote) {
      if (char === quote) quote = "";
    } else if (char === "/" && next === "*") {
      comment = true;
      i++;
    } else if (['"', "'"].includes(char)) {
      quote = char;
    }
  }
}
