/**
 * Babel parser adapter for embedded CSS interpolation resolution.
 *
 * @module \@cssdoc/embedded-estree/babel
 */
import { parse, type ParserPlugin } from "@babel/parser";
import type { InterpolationResolver } from "@cssdoc/embedded";

import { createEstreeInterpolationResolver } from "./index.ts";

/**
 * Parse each source with Babel and resolve supported interpolations.
 *
 * @param filename - Host filename; its extension selects JavaScript, JSX, TypeScript, or TSX.
 * @returns A resolver suitable for `resolveInterpolations`.
 */
export function createBabelInterpolationResolver(filename: string): InterpolationResolver {
  const typescript = [".ts", ".tsx", ".mts", ".cts"].some((suffix) => filename.endsWith(suffix));
  const jsx = !typescript || filename.endsWith(".tsx");
  const plugins: ParserPlugin[] = ["estree"];
  if (typescript) plugins.push("typescript");
  if (jsx) plugins.push("jsx");

  return (source, projection) => {
    const { program } = parse(source, {
      sourceFilename: filename,
      sourceType: "unambiguous",
      plugins,
    });
    return createEstreeInterpolationResolver(program)(source, projection);
  };
}
