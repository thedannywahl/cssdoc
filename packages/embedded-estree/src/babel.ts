/**
 * Babel parser adapter for embedded CSS interpolation resolution.
 *
 * @module \@cssdoc/embedded-estree/babel
 */
import { parse, type ParserPlugin } from "@babel/parser";
import type {
  EmbeddedOptions,
  InterpolationResolver,
  JavaScriptCssScanner,
} from "@cssdoc/embedded";

import { createHostAdapter } from "./host-adapter.ts";

/** Selects Babel plugins from the host filename. */
function parserPlugins(filename: string): ParserPlugin[] {
  const typescript = [".ts", ".tsx", ".mts", ".cts"].some((suffix) => filename.endsWith(suffix));
  const jsx = !typescript || filename.endsWith(".tsx");
  const plugins: ParserPlugin[] = ["estree"];
  if (typescript) plugins.push("typescript");
  if (jsx) plugins.push("jsx");
  return plugins;
}

/**
 * Parse each source with Babel and resolve supported interpolations.
 *
 * @param filename - Host filename; its extension selects JavaScript, JSX, TypeScript, or TSX.
 * @returns A resolver suitable for `resolveInterpolations`.
 */
export function createBabelInterpolationResolver(filename: string): InterpolationResolver {
  return createBabelEmbeddedOptions(filename).resolveInterpolations;
}

/**
 * Create a parser-backed JavaScript CSS scanner.
 *
 * @param filename - Host filename used to select Babel syntax.
 * @returns A scanner suitable for `scanJavaScript`.
 */
export function createBabelJavaScriptScanner(filename: string): JavaScriptCssScanner {
  return createBabelEmbeddedOptions(filename).scanJavaScript;
}

/**
 * Create matching scanner and resolver callbacks that share a parsed host source.
 *
 * @param filename - Host filename used to select Babel syntax.
 * @returns Parser-backed embedded source options.
 */
export function createBabelEmbeddedOptions(
  filename: string,
): Required<Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">> {
  const plugins = parserPlugins(filename);
  return createHostAdapter((source) => {
    const { program, comments } = parse(source, {
      sourceFilename: filename,
      sourceType: "unambiguous",
      plugins,
    });
    return { program, comments: comments ?? [] };
  });
}
