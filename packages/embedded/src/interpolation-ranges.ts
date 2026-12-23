import { type CssInterpolationRange, validateInterpolationRanges } from "@cssdoc/core";

import type { EmbeddedCssRegion } from "./host-types.ts";

/** A projected interpolation's host-source range. */
export type InterpolationRange = CssInterpolationRange;

/** CSS projection and the host ranges masked in it. */
export interface CssProjection {
  /** Projected CSS with the same length and line endings as the host source. */
  css: string;
  /** Interpolations in source order. */
  interpolations: InterpolationRange[];
  /** Embedded region ranges in scanner order, when supplied by the projection. */
  regions?: EmbeddedCssRegion[];
}

/** Finds the scanner-owned interpolation containing a source span. */
export function containingInterpolation(
  projection: CssProjection,
  span: { start: number; end: number },
): CssInterpolationRange | undefined {
  const { interpolations } = projection;
  let low = 0;
  let high = interpolations.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (interpolations[middle].start <= span.start) low = middle + 1;
    else high = middle;
  }
  if (low === 0) return undefined;
  const range = interpolations[low - 1];
  return range.end >= span.end ? range : undefined;
}

/** Rejects region coordinates outside the source projection. */
function validateRegion(region: EmbeddedCssRegion, length: number): void {
  if (
    !Number.isSafeInteger(region.start) ||
    !Number.isSafeInteger(region.end) ||
    region.start < 0 ||
    region.end < region.start ||
    region.end > length
  ) {
    throw new TypeError("Embedded CSS region offsets must be valid source ranges.");
  }
}

/** Returns the exclusive ends of independent embedded regions in source order. */
export function projectionRecordEnds(projection: CssProjection): number[] {
  const regions = (projection.regions ?? []).toSorted((a, b) => a.start - b.start || b.end - a.end);
  const ends: number[] = [];
  for (const region of regions) {
    validateRegion(region, projection.css.length);
    const previous = ends.at(-1);
    if (previous !== undefined && region.end <= previous) continue;
    if (previous !== undefined && region.start < previous) {
      throw new TypeError("Embedded CSS regions overlap.");
    }
    ends.push(region.end);
  }
  return ends;
}

/** Resolves interpolations using host information without changing source offsets. */
export type InterpolationResolver = (
  source: string,
  projection: CssProjection,
) => readonly CssInterpolationRange[];

/** Merges scanner masks, resolver results, and caller-supplied ranges. */
export function resolveInterpolationRanges(
  source: string,
  projection: CssProjection,
  options: {
    resolveInterpolations?: InterpolationResolver;
    interpolations?: readonly CssInterpolationRange[];
  },
): CssInterpolationRange[] {
  if (!options.resolveInterpolations) {
    return mergeInterpolationRanges(source, projection.interpolations, options.interpolations);
  }
  const resolved = options.resolveInterpolations(source, projection);
  validateInterpolationRanges(source, resolved);
  const scannedRanges = new Set(
    projection.interpolations.map(({ start, end }) => `${start}:${end}`),
  );
  for (const range of resolved) {
    if (!scannedRanges.has(`${range.start}:${range.end}`)) {
      throw new TypeError("Resolved interpolation ranges must match scanner ranges exactly.");
    }
  }
  const detected = mergeInterpolationRanges(source, projection.interpolations, resolved);
  return mergeInterpolationRanges(source, detected, options.interpolations);
}

/** More specific caller resolutions override scanner masks at the same range. */
const INTERPOLATION_PRECEDENCE: Record<CssInterpolationRange["kind"], number> = {
  statement: 0,
  dynamic: 1,
  literals: 2,
  literal: 3,
};

/** Retains scanner masks when callers add their own interpolation ranges. */
function mergeInterpolationRanges(
  source: string,
  scanned: readonly CssInterpolationRange[],
  supplied: readonly CssInterpolationRange[] | undefined,
): CssInterpolationRange[] {
  validateInterpolationRanges(source, supplied);
  const merged: CssInterpolationRange[] = [];
  for (const range of [...scanned, ...(supplied ?? [])].sort((a, b) => a.start - b.start)) {
    const previous = merged.at(-1);
    if (!previous || range.start >= previous.end) {
      merged.push({ ...range });
      continue;
    }
    if (range.start !== previous.start || range.end !== previous.end) {
      throw new TypeError("Caller interpolation ranges must not partially overlap scanned ranges.");
    }
    merged[merged.length - 1] = preferredInterpolation(previous, range);
  }
  return merged;
}

/** Checks two finite resolutions before choosing the more specific result. */
function compatibleLiterals(previous: CssInterpolationRange, next: CssInterpolationRange): boolean {
  if (previous.kind !== "literal" && previous.kind !== "literals") return true;
  if (next.kind !== "literal" && next.kind !== "literals") return true;
  if (previous.kind === "literal") {
    return next.kind === "literal"
      ? previous.value === next.value
      : next.values.includes(previous.value);
  }
  if (next.kind === "literal") return previous.values.includes(next.value);
  const first = new Set(previous.values);
  const second = new Set(next.values);
  return first.size === second.size && [...first].every((value) => second.has(value));
}

/** Rejects contradictory literal resolutions before selecting the more specific range. */
function preferredInterpolation(
  previous: CssInterpolationRange,
  next: CssInterpolationRange,
): CssInterpolationRange {
  if (!compatibleLiterals(previous, next)) {
    throw new TypeError("Conflicting literal interpolation values for the same source range.");
  }
  return INTERPOLATION_PRECEDENCE[next.kind] > INTERPOLATION_PRECEDENCE[previous.kind]
    ? { ...next }
    : previous;
}
