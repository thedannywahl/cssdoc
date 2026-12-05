import { LINE_FEED_CHAR } from "@cssdoc/regex";

// Comment forms to blank before scanning, so commented-out markup isn't read as a usage. The `//`
// form guards against `://` (URLs) so a `href="http://…"` isn't mistaken for a line comment.
/** Matches host comment forms to exclude from class-usage scanning. */
const COMMENT_RES = [/<!--[\s\S]*?-->/gu, /\/\*[\s\S]*?\*\//gu, /(?<![:/])\/{2}[^\n]*/gu];

/** Collects source offsets for all recognized host comments. */
function commentRanges(source: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const re of COMMENT_RES) {
    for (const match of source.matchAll(re)) {
      const start = match.index ?? 0;
      ranges.push([start, start + match[0].length]);
    }
  }
  return ranges;
}

/** Blanks a comment range while preserving its newlines and offsets. */
function maskCommentRange(out: string[], source: string, start: number, end: number): void {
  for (let index = start; index < end && index < source.length; index++) {
    if (out[index] !== LINE_FEED_CHAR) out[index] = " ";
  }
}

/** Blank every comment's characters to spaces (newlines kept), preserving length and offsets. */
export function maskComments(source: string): string {
  const ranges = commentRanges(source);
  if (ranges.length === 0) return source;
  const out = Array.from({ length: source.length }, (_, i) => source[i]);
  for (const [start, end] of ranges) maskCommentRange(out, source, start, end);
  return out.join("");
}
