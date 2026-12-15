import type { EmbeddedHost, EmbeddedOptions } from "@cssdoc/embedded";

import { DocumentCache } from "./document-cache.ts";
import type { LspDiagnostic } from "./types.ts";

/** Provides parser-backed options for a source path. */
export type EmbeddedOptionsProvider = (
  path: string,
) => Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">;

/** Options and any recoverable host parse error for one source version. */
interface EmbeddedOptionsResult {
  text: string;
  options: Pick<EmbeddedOptions, "scanJavaScript" | "resolveInterpolations">;
  error?: SyntaxError;
}

/** Keeps host parser state only for open documents. */
export class EmbeddedOptionsCache extends DocumentCache<EmbeddedOptionsResult> {
  private readonly provider?: EmbeddedOptionsProvider;

  constructor(provider?: EmbeddedOptionsProvider) {
    super();
    this.provider = provider;
  }

  /** Selects parser options, retaining scanner-only authoring during incomplete JavaScript edits. */
  forSource(text: string, path: string | undefined, host: EmbeddedHost): EmbeddedOptionsResult {
    if (!path || host !== "js" || !this.provider) return { text, options: {} };
    const cached = this.documents.get(path);
    if (cached?.text === text) return cached;
    const options = this.provider(path);
    let result: EmbeddedOptionsResult;
    try {
      options.scanJavaScript?.(text, []);
      result = { text, options };
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      result = { text, options: {}, error };
    }
    if (this.documents.has(path)) this.documents.set(path, result);
    return result;
  }
}

/** Reports scanner-only recovery rather than silently dropping parser-backed analysis. */
export function hostParserDiagnostic(error: SyntaxError): LspDiagnostic {
  return {
    range: { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } },
    severity: 2,
    code: "cssdoc-host-parser",
    message: `JavaScript parsing failed; using scanner-only CSS analysis: ${error.message}`,
  };
}
