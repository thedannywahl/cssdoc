import type { EmbeddedCssRegion } from "./host-types.ts";

/** A half-open UTF-16 range in a JavaScript source. */
export interface JavaScriptSourceRange {
  /** Inclusive start offset. */
  start: number;
  /** Exclusive end offset. */
  end: number;
}

/** Source ranges supplied by a parser-backed JavaScript scanner. */
export interface JavaScriptCssScan {
  /** CSS template contents, excluding the enclosing backticks. */
  regions: EmbeddedCssRegion[];
  /** Complete `${...}` ranges inside those templates. */
  masks: JavaScriptSourceRange[];
  /** Complete JavaScript doc comments outside template contents. */
  comments: JavaScriptSourceRange[];
}

/** Discovers JavaScript CSS templates without adding a parser dependency to embedded. */
export type JavaScriptCssScanner = (source: string, tags: readonly string[]) => JavaScriptCssScan;

/** Verifies an injected scanner's ranges before using them to project source text. */
export function validateJavaScriptCssScan(source: string, scan: JavaScriptCssScan): void {
  validateRegions(source, scan.regions);
  validateMasks(source, scan.regions, scan.masks);
  validateComments(source, scan.comments);
}

/** Validates the ordered template content ranges. */
function validateRegions(source: string, regions: readonly EmbeddedCssRegion[]): void {
  let end = 0;
  for (const region of regions) {
    validateRange(source, region, true);
    if (
      region.host !== "js" ||
      region.dialect !== "css" ||
      region.start < end ||
      source[region.start - 1] !== "`" ||
      source[region.end] !== "`"
    ) {
      throw new TypeError("JavaScript scanner returned invalid or overlapping CSS regions.");
    }
    end = region.end;
  }
}

/** Validates the ordered interpolation ranges against their containing templates. */
function validateMasks(
  source: string,
  regions: readonly EmbeddedCssRegion[],
  masks: readonly JavaScriptSourceRange[],
): void {
  let end = 0;
  let regionIndex = 0;
  for (const mask of masks) {
    validateRange(source, mask);
    while (regionIndex < regions.length && regions[regionIndex].end <= mask.start) regionIndex++;
    const region = regions.at(regionIndex);
    if (
      mask.start < end ||
      hasInvalidDelimiters(source, mask, "${", "}") ||
      region === undefined ||
      region.start > mask.start ||
      mask.end > region.end
    ) {
      throw new TypeError("JavaScript scanner returned invalid interpolation ranges.");
    }
    end = mask.end;
  }
}

/** Validates the ordered outer comment ranges. */
function validateComments(source: string, comments: readonly JavaScriptSourceRange[]): void {
  let end = 0;
  for (const comment of comments) {
    validateRange(source, comment);
    if (comment.start < end || hasInvalidDelimiters(source, comment, "/**", "*/")) {
      throw new TypeError("JavaScript scanner returned invalid doc-comment ranges.");
    }
    end = comment.end;
  }
}

/** Checks a scanner range's opening and closing source delimiters. */
function hasInvalidDelimiters(
  source: string,
  range: JavaScriptSourceRange,
  opening: string,
  closing: string,
): boolean {
  return (
    !source.startsWith(opening, range.start) ||
    source.slice(range.end - closing.length, range.end) !== closing
  );
}

/** Rejects non-integer, empty, or out-of-bounds source ranges. */
function validateRange(source: string, range: JavaScriptSourceRange, allowEmpty = false): void {
  if (
    !Number.isSafeInteger(range.start) ||
    !Number.isSafeInteger(range.end) ||
    range.start < 0 ||
    (allowEmpty ? range.start > range.end : range.start >= range.end) ||
    range.end > source.length
  ) {
    throw new TypeError("JavaScript scanner ranges must be valid UTF-16 source ranges.");
  }
}
