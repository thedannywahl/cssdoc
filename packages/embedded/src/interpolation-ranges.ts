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

/** More specific caller resolutions override scanner masks at the same range. */
const INTERPOLATION_PRECEDENCE: Record<CssInterpolationRange["kind"], number> = {
  statement: 0,
  dynamic: 1,
  literal: 2,
};

/** Retains scanner masks when callers add their own interpolation ranges. */
export function mergeInterpolationRanges(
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
    if (INTERPOLATION_PRECEDENCE[range.kind] > INTERPOLATION_PRECEDENCE[previous.kind]) {
      merged[merged.length - 1] = { ...range };
    }
  }
  return merged;
}
