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
