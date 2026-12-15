import type { EmbeddedOptions } from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { createEstreeInterpolationResolver } from "./index.ts";
import { createEstreeJavaScriptScanner } from "./javascript-scanner.ts";

/** Parser result needed for template scanning and interpolation resolution. */
interface ParsedHost {
  program: EstreeProgram;
  comments: readonly unknown[];
}

/** Parser-backed embedded options and access to their shared ESTree program. */
export interface EstreeHostOptions extends Required<
  Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">
> {
  /** Parse this exact source or reuse its last successful program. */
  getProgram: (source: string) => EstreeProgram;
}

/** Creates matching scanner and resolver callbacks with a one-source parser cache. */
export function createHostAdapter(parse: (source: string) => ParsedHost): EstreeHostOptions {
  let cachedSource: string | undefined;
  let cached:
    | (Required<Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">> & {
        program: EstreeProgram;
      })
    | undefined;
  const callbacks = (source: string) => {
    if (source !== cachedSource || !cached) {
      const { program, comments } = parse(source);
      cached = {
        program,
        scanJavaScript: createEstreeJavaScriptScanner(program, comments),
        resolveInterpolations: createEstreeInterpolationResolver(program),
      };
      cachedSource = source;
    }
    return cached;
  };
  return {
    getProgram: (source) => callbacks(source).program,
    scanJavaScript: (source, tags) => callbacks(source).scanJavaScript(source, tags),
    resolveInterpolations: (source, projection) =>
      callbacks(source).resolveInterpolations(source, projection),
  };
}
