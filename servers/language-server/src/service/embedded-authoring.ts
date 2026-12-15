import type { CssInterpolationRange } from "@cssdoc/core";
import { dialectForFilename, type CssDialect, type CssParse } from "@cssdoc/dialects";
import {
  detectEmbeddedHost,
  projectCssWithInterpolations,
  projectionRecordEnds,
  projectionParser,
  recoverCssDocsFromSource,
  type EmbeddedRecoveryResult,
  type EmbeddedHost,
} from "@cssdoc/embedded";

/** Language ids handled as CSS (the value/hygiene checks run on these). */
export const CSS_LANGUAGES: ReadonlySet<string> = new Set([
  "css",
  "scss",
  "sass",
  "less",
  "postcss",
]);

/** Uses the editor's preprocessor language when a document has no matching filename. */
export function stylesheetDialect(path?: string, languageId?: string): CssDialect {
  const dialect = dialectForFilename(path);
  if (dialect !== "css") return dialect;
  return languageId === "scss" || languageId === "sass" || languageId === "less"
    ? languageId
    : dialect;
}

/** Map an editor `languageId` to an embedded host, for docs whose path extension isn't decisive. */
export const hostForLanguageId = (languageId?: string): EmbeddedHost | undefined => {
  switch (languageId) {
    case "javascript":
    case "javascriptreact":
    case "typescript":
    case "typescriptreact":
      return "js";
    case "html":
    case "vue":
    case "svelte":
    case "astro":
      return "html";
    case "markdown":
    case "mdx":
      return "markdown";
    default:
      return undefined;
  }
};

/** Keeps authoring available in valid regions while diagnostics report incomplete comments. */
export function embeddedAuthoringParser(
  source: string,
  host: EmbeddedHost,
  projection: string,
): CssParse {
  const parse = projectionParser(source, { host });
  let recovered: EmbeddedRecoveryResult | undefined;
  return (css) => {
    if (css !== projection) return parse(css);
    if (recovered) return recovered.parse(recovered.projection);
    try {
      return parse(css);
    } catch (error) {
      if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
      const result = recoverCssDocsFromSource(source, { host });
      if (result.diagnostics.length === 0) throw error;
      recovered = result;
      return recovered.parse(recovered.projection);
    }
  };
}

/** Projects embedded CSS and selects its parser for authoring requests. */
export function embeddedAuthoring(
  text: string,
  path?: string,
  languageId?: string,
):
  | {
      text: string;
      parse: CssParse;
      interpolations: readonly CssInterpolationRange[];
      recordEndOffsets: readonly number[];
    }
  | undefined {
  const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
  if (!host) return undefined;
  const projection = projectCssWithInterpolations(text, { host });
  return {
    text: projection.css,
    parse: embeddedAuthoringParser(text, host, projection.css),
    interpolations: projection.interpolations,
    recordEndOffsets: projectionRecordEnds(projection),
  };
}
