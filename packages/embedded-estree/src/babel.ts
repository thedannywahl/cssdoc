/**
 * Babel parser adapter for embedded CSS interpolation resolution.
 *
 * @module \@cssdoc/embedded-estree/babel
 */
import { parse, type ParserPlugin } from "@babel/parser";
import type { InterpolationResolver, JavaScriptCssScanner } from "@cssdoc/embedded";

import { createEstreeInterpolationResolver, createEstreeJavaScriptScanner } from "./index.ts";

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
  const plugins = parserPlugins(filename);

  return (source, projection) => {
    const { program } = parse(source, {
      sourceFilename: filename,
      sourceType: "unambiguous",
      plugins,
    });
    return createEstreeInterpolationResolver(program)(source, projection);
  };
}

/**
 * Create a parser-backed JavaScript CSS scanner.
 *
 * @param filename - Host filename used to select Babel syntax.
 * @returns A scanner suitable for `scanJavaScript`.
 */
export function createBabelJavaScriptScanner(filename: string): JavaScriptCssScanner {
  const plugins = parserPlugins(filename);
  let cachedSource: string | undefined;
  let cachedScanner: JavaScriptCssScanner | undefined;
  return (source, tags) => {
    if (source !== cachedSource || !cachedScanner) {
      const { program, comments } = parse(source, {
        sourceFilename: filename,
        sourceType: "unambiguous",
        plugins,
      });
      cachedScanner = createEstreeJavaScriptScanner(program, comments ?? []);
      cachedSource = source;
    }
    return cachedScanner(source, tags);
  };
}
