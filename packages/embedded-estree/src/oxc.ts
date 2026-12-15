/**
 * Oxc parser adapter for embedded CSS interpolation resolution.
 *
 * @module \@cssdoc/embedded-estree/oxc
 */
import type { InterpolationResolver, JavaScriptCssScanner } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";

import { createEstreeInterpolationResolver, createEstreeJavaScriptScanner } from "./index.ts";

/** Parses one host source and rejects reported errors. */
function parseSource(filename: string, source: string) {
  const result = parseSync(filename, source, { sourceType: "unambiguous" });
  if (result.errors.length > 0) {
    throw new SyntaxError(result.errors.map(({ message }) => message).join("\n"));
  }
  return result;
}

/**
 * Parse each source with Oxc and resolve supported interpolations.
 *
 * @param filename - Host filename; its extension selects the parser syntax.
 * @returns A resolver suitable for `resolveInterpolations`.
 */
export function createOxcInterpolationResolver(filename: string): InterpolationResolver {
  return (source, projection) => {
    const result = parseSource(filename, source);
    return createEstreeInterpolationResolver(result.program)(source, projection);
  };
}

/**
 * Create a parser-backed JavaScript CSS scanner.
 *
 * @param filename - Host filename used to select the Oxc syntax.
 * @returns A scanner suitable for `scanJavaScript`.
 */
export function createOxcJavaScriptScanner(filename: string): JavaScriptCssScanner {
  let cachedSource: string | undefined;
  let cachedScanner: JavaScriptCssScanner | undefined;
  return (source, tags) => {
    if (source !== cachedSource || !cachedScanner) {
      const { program, comments } = parseSource(filename, source);
      cachedScanner = createEstreeJavaScriptScanner(program, comments);
      cachedSource = source;
    }
    return cachedScanner(source, tags);
  };
}
