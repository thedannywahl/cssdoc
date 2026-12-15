import type { EmbeddedOptions } from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { createEstreeInterpolationResolver } from "./index.ts";
import { createEstreeJavaScriptScanner } from "./javascript-scanner.ts";

/** Parser result needed for template scanning and interpolation resolution. */
interface ParsedHost {
  program: EstreeProgram;
  comments: readonly unknown[];
}

/** Creates matching scanner and resolver callbacks with a one-source parser cache. */
export function createHostAdapter(
  parse: (source: string) => ParsedHost,
): Required<Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">> {
  let cachedSource: string | undefined;
  let cached:
    | Required<Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">>
    | undefined;
  const callbacks = (source: string) => {
    if (source !== cachedSource || !cached) {
      const { program, comments } = parse(source);
      cached = {
        scanJavaScript: createEstreeJavaScriptScanner(program, comments),
        resolveInterpolations: createEstreeInterpolationResolver(program),
      };
      cachedSource = source;
    }
    return cached;
  };
  return {
    scanJavaScript: (source, tags) => callbacks(source).scanJavaScript(source, tags),
    resolveInterpolations: (source, projection) =>
      callbacks(source).resolveInterpolations(source, projection),
  };
}
