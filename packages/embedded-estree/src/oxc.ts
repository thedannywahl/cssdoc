/**
 * Oxc parser adapter for embedded CSS interpolation resolution.
 *
 * @module \@cssdoc/embedded-estree/oxc
 */
import type { InterpolationResolver } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";

import { createEstreeInterpolationResolver } from "./index.ts";

/**
 * Parse each source with Oxc and resolve supported interpolations.
 *
 * @param filename - Host filename; its extension selects the parser syntax.
 * @returns A resolver suitable for `resolveInterpolations`.
 */
export function createOxcInterpolationResolver(filename: string): InterpolationResolver {
  return (source, projection) => {
    const result = parseSync(filename, source, { sourceType: "unambiguous" });
    if (result.errors.length > 0) {
      throw new SyntaxError(result.errors.map(({ message }) => message).join("\n"));
    }
    return createEstreeInterpolationResolver(result.program)(source, projection);
  };
}
