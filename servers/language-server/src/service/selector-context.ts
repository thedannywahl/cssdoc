import type { CssInterpolationRange } from "@cssdoc/core";
import { detectEmbeddedHost } from "@cssdoc/embedded";
import { selectorContextTarget, type SelectorContextTarget } from "@cssdoc/providers";

import type { EmbeddedOptionsCache } from "./embedded-options.ts";
import { localSelectorTarget } from "./local-selector-context.ts";
import type { ConfigScope } from "./types.ts";

/** Finds a uniquely linked target in the current document's interpolation. */
export function selectorTarget(
  text: string,
  offset: number,
  path: string | undefined,
  interpolations: readonly CssInterpolationRange[],
  scope: ConfigScope,
  cache: EmbeddedOptionsCache,
): SelectorContextTarget | undefined {
  if (!path || !interpolations.some(({ start, end }) => start <= offset && offset < end)) {
    return undefined;
  }
  if (scope.selectorIndexes) {
    const sources = [...scope.selectorIndexes(path, text)];
    const origins = sources.filter((index) => index.file === path);
    if (origins.length === 1) return selectorContextTarget(origins[0], offset, sources);
  }
  return detectEmbeddedHost(path) === "js"
    ? localSelectorTarget(text, offset, path, scope, cache)
    : undefined;
}
