import type { CssInterpolationRange } from "@cssdoc/core";
import { selectorContextTarget, type SelectorContextTarget } from "@cssdoc/providers";

import type { ConfigScope } from "./types.ts";

/** Finds a uniquely linked target in the current document's interpolation. */
export function selectorTarget(
  text: string,
  offset: number,
  path: string | undefined,
  interpolations: readonly CssInterpolationRange[],
  scope: ConfigScope,
): SelectorContextTarget | undefined {
  if (!path || !interpolations.some(({ start, end }) => start <= offset && offset < end)) {
    return undefined;
  }
  if (!scope.selectorIndexes) return undefined;
  const sources = [...scope.selectorIndexes(path, text)];
  const origins = sources.filter((index) => index.file === path);
  return origins.length === 1 ? selectorContextTarget(origins[0], offset, sources) : undefined;
}
