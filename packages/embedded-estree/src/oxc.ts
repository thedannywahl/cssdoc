/**
 * Oxc parser adapter for embedded CSS interpolation resolution.
 *
 * @module \@cssdoc/embedded-estree/oxc
 */
import type {
  EmbeddedOptions,
  InterpolationResolver,
  JavaScriptCssScanner,
} from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";

import { createHostAdapter } from "./host-adapter.ts";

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
  return createOxcEmbeddedOptions(filename).resolveInterpolations;
}

/**
 * Create a parser-backed JavaScript CSS scanner.
 *
 * @param filename - Host filename used to select the Oxc syntax.
 * @returns A scanner suitable for `scanJavaScript`.
 */
export function createOxcJavaScriptScanner(filename: string): JavaScriptCssScanner {
  return createOxcEmbeddedOptions(filename).scanJavaScript;
}

/**
 * Create matching scanner and resolver callbacks that share a parsed host source.
 *
 * @param filename - Host filename used to select the Oxc syntax.
 * @returns Parser-backed embedded source options.
 */
export function createOxcEmbeddedOptions(
  filename: string,
): Required<Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">> {
  return createHostAdapter((source) => parseSource(filename, source));
}
