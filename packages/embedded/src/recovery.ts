import { parseCssDocs, type CssDocEntry, type ParseOptions } from "@cssdoc/core";
import type { CssDialect, CssParse } from "@cssdoc/dialects";

import { createDialectProjectionParser } from "./projection-parser.ts";

/** UTF-16 offsets for a source range. */
interface Range {
  start: number;
  end: number;
  incomplete?: boolean;
}

/** One region and any recovery applied to it. */
interface RecoveryRegion extends Range {
  dialect: CssDialect;
  trimmed?: number;
  discarded?: boolean;
}

/** A syntax error encountered while recovering an embedded CSS projection. */
export interface EmbeddedSyntaxDiagnostic {
  /** The parser's error message. */
  message: string;
  /** The parser's reason for the error. */
  reason: string;
  /** 1-based line in the host source. */
  line: number;
  /** 1-based UTF-16 column in the host source. */
  column: number;
  /** 0-based UTF-16 offset in the host source. */
  offset: number;
}

/** Records recovered from embedded CSS and the errors that made recovery necessary. */
export interface EmbeddedRecoveryResult {
  /** Records from regions that could be parsed safely. */
  entries: CssDocEntry[];
  /** Syntax errors; a nonempty array means the records may be incomplete. */
  diagnostics: EmbeddedSyntaxDiagnostic[];
  /** Offset-preserving projection with unrecoverable content masked. */
  projection: string;
  /** Parser for the recovered projection and its embedded dialects. */
  parse: CssParse;
}

/** Filters nested host detections, matching the projection parser's region ownership. */
function recoveryRegions(regions: readonly RecoveryRegion[]): RecoveryRegion[] {
  const selected: RecoveryRegion[] = [];
  for (const region of regions.toSorted((a, b) => a.start - b.start || b.end - a.end)) {
    const previous = selected.at(-1);
    if (previous && region.end <= previous.end) continue;
    if (previous && region.start < previous.end) {
      throw new TypeError("Embedded CSS regions overlap.");
    }
    selected.push({ ...region });
  }
  return selected;
}

/** Finds the closest preceding outer doc comment for an embedded region. */
export function nearestDocComment(comments: readonly Range[], start: number): Range | undefined {
  let nearest: Range | undefined;
  for (const comment of comments) {
    if (!comment.incomplete && comment.end <= start && (!nearest || comment.end > nearest.end)) {
      nearest = comment;
    }
  }
  return nearest;
}

/** Masks a range without changing source offsets or line endings. */
function blankRange(chars: string[], start: number, end: number): void {
  for (let i = start; i < end; i++) {
    if (chars[i] !== "\r" && chars[i] !== "\n") chars[i] = " ";
  }
}

/** Constructs a projection with unrecoverable region tails masked. */
function recoveredProjection(
  original: string,
  regions: readonly RecoveryRegion[],
  comments: readonly Range[],
): string {
  const chars = Array.from({ length: original.length }, (_, i) => original[i]);
  for (const region of regions) {
    if (region.discarded) {
      blankRange(chars, region.start, region.end);
      const comment = nearestDocComment(comments, region.start);
      const owner =
        comment &&
        regions.find((candidate) => nearestDocComment(comments, candidate.start) === comment);
      if (comment && owner === region) blankRange(chars, comment.start, comment.end);
    } else if (region.trimmed !== undefined) {
      blankRange(chars, region.trimmed, region.end);
    }
  }
  return chars.join("");
}

/** Narrows parser errors that have source positions. */
function isPositionedSyntaxError(
  error: unknown,
): error is Error & { reason: string; line: number; column: number } {
  return (
    error instanceof Error &&
    error.name === "CssSyntaxError" &&
    "reason" in error &&
    typeof error.reason === "string" &&
    "line" in error &&
    typeof error.line === "number" &&
    "column" in error &&
    typeof error.column === "number"
  );
}

/** Reads a PostCSS syntax error only when its position maps into the projection. */
function syntaxDiagnostic(
  error: unknown,
  projection: string,
): EmbeddedSyntaxDiagnostic | undefined {
  if (!isPositionedSyntaxError(error)) return undefined;
  if (!Number.isInteger(error.line) || !Number.isInteger(error.column)) return undefined;
  if (error.line < 1 || error.column < 1) return undefined;
  let offset = 0;
  for (let line = 1; line < error.line; line++) {
    const end = projection.indexOf("\n", offset);
    if (end === -1) return undefined;
    offset = end + 1;
  }
  offset += error.column - 1;
  if (offset >= projection.length) return undefined;
  return {
    message: error.message,
    reason: error.reason,
    line: error.line,
    column: error.column,
    offset,
  };
}

/** Applies one explicitly reported recovery step. */
function recoverRegion(
  region: RecoveryRegion,
  diagnostic: EmbeddedSyntaxDiagnostic,
  projection: string,
): boolean {
  if (
    diagnostic.reason.startsWith("Unclosed comment") &&
    projection.slice(diagnostic.offset, diagnostic.offset + 2) === "/*"
  ) {
    region.trimmed = diagnostic.offset;
    region.discarded = !projection.slice(region.start, diagnostic.offset).trim();
    return true;
  }
  if (diagnostic.reason.startsWith("Unclosed block") && region.trimmed !== undefined) {
    region.discarded = true;
    return true;
  }
  return false;
}

/** Identifies and applies a recoverable syntax error. */
function applyRecovery(
  error: unknown,
  projection: string,
  regions: readonly RecoveryRegion[],
): EmbeddedSyntaxDiagnostic | undefined {
  const diagnostic = syntaxDiagnostic(error, projection);
  if (!diagnostic) return undefined;
  const region = regions.find(
    (candidate) => candidate.start <= diagnostic.offset && diagnostic.offset < candidate.end,
  );
  return region && recoverRegion(region, diagnostic, projection) ? diagnostic : undefined;
}

/** Reports unfinished host-language doc comments without exposing them as CSS. */
function outerCommentDiagnostic(source: string, offset: number): EmbeddedSyntaxDiagnostic {
  let line = 1;
  let column = 1;
  for (let i = 0; i < offset; i++) {
    if (source[i] === "\r") {
      if (source[i + 1] === "\n" && i + 1 < offset) i++;
      line++;
      column = 1;
    } else if (source[i] === "\n") {
      line++;
      column = 1;
    } else {
      column++;
    }
  }
  const reason = "Unclosed JavaScript doc comment";
  return { message: `${line}:${column}: ${reason}`, reason, line, column, offset };
}

/** Finds unfinished host-language doc comments outside embedded CSS regions. */
function outerCommentDiagnostics(
  source: string,
  comments: readonly Range[],
  regions: readonly RecoveryRegion[],
): EmbeddedSyntaxDiagnostic[] {
  return comments
    .filter(
      (comment) =>
        comment.incomplete &&
        !regions.some((region) => region.start <= comment.start && comment.start < region.end),
    )
    .map((comment) => outerCommentDiagnostic(source, comment.start));
}

/** Recovers incomplete comments without treating other parser failures as successful parses. */
export function recoverCssDocs(
  source: string,
  original: string,
  inputRegions: readonly RecoveryRegion[],
  comments: readonly Range[],
  options: ParseOptions,
): EmbeddedRecoveryResult {
  const regions = recoveryRegions(inputRegions);
  const diagnostics = outerCommentDiagnostics(source, comments, regions);
  while (true) {
    const projection = recoveredProjection(original, regions, comments);
    const active = regions.filter((region) => !region.discarded);
    const parse = options.parse ?? createDialectProjectionParser(projection, active, "css");
    try {
      return {
        entries: parseCssDocs(projection, { ...options, parse }),
        diagnostics: diagnostics.toSorted((a, b) => a.offset - b.offset),
        projection,
        parse,
      };
    } catch (error) {
      const diagnostic = applyRecovery(error, projection, active);
      if (!diagnostic) throw error;
      diagnostics.push(diagnostic);
    }
  }
}
