import type { CssDocEntry, CssInterpolationRange } from "@cssdoc/core";
import { dialectForFilename, type CssDialect, type CssParse } from "@cssdoc/dialects";
import {
  detectEmbeddedHost,
  projectCssWithInterpolations,
  projectionRecordEnds,
  projectionParser,
  recoverCssDocsFromSource,
  resolveGeneratedRootOffsets,
  resolveInterpolationRanges,
  type EmbeddedRecoveryResult,
  type EmbeddedHost,
  type EmbeddedOptions,
  type CssProjection,
} from "@cssdoc/embedded";

import type { EmbeddedOptionsCache } from "./embedded-options.ts";

/** Language ids handled as CSS (the value/hygiene checks run on these). */
const CSS_LANGUAGES: ReadonlySet<string> = new Set(["css", "scss", "sass", "less", "postcss"]);

/** Checks whether an editor language uses stylesheet authoring. */
export function isCssLanguage(languageId: string | undefined): boolean {
  return languageId !== undefined && CSS_LANGUAGES.has(languageId);
}

/** Defers host ownership analysis until a parsed source index is available. */
export function generatedRootResolver(
  source: string,
  projection: CssProjection,
  options: EmbeddedOptions,
): ((entries: CssDocEntry[]) => readonly number[]) | undefined {
  return options.applyTemplateMetadata
    ? (entries) => resolveGeneratedRootOffsets(source, projection, entries, options)
    : undefined;
}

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

/** Selects cached parser options for an embedded editor source. */
export function embeddedSourceOptions(
  text: string,
  path: string | undefined,
  languageId: string | undefined,
  cache: EmbeddedOptionsCache,
): EmbeddedOptions | undefined {
  const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
  return host ? { ...cache.forSource(text, path, host).options, host } : undefined;
}

/** Keeps authoring available in valid regions while diagnostics report incomplete comments. */
export function embeddedAuthoringParser(
  source: string,
  host: EmbeddedHost,
  projection: string,
  options: EmbeddedOptions = {},
): CssParse {
  const parse = projectionParser(source, { ...options, host });
  let recovered: EmbeddedRecoveryResult | undefined;
  return (css) => {
    if (css !== projection) return parse(css);
    if (recovered) return recovered.parse(recovered.projection);
    try {
      return parse(css);
    } catch (error) {
      if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
      const result = recoverCssDocsFromSource(source, { ...options, host });
      if (result.diagnostics.length === 0) throw error;
      recovered = result;
      return recovered.parse(recovered.projection);
    }
  };
}

/** Projects embedded CSS and selects its parser for authoring requests. */
export function embeddedAuthoring(
  text: string,
  path: string | undefined,
  languageId: string | undefined,
  cache: EmbeddedOptionsCache,
):
  | {
      text: string;
      parse: CssParse;
      interpolations: readonly CssInterpolationRange[];
      recordEndOffsets: readonly number[];
      generatedRoots?: (entries: CssDocEntry[]) => readonly number[];
    }
  | undefined {
  const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
  if (!host) return undefined;
  const embeddedOptions = { ...cache.forSource(text, path, host).options, host };
  const projection = projectCssWithInterpolations(text, embeddedOptions);
  return {
    text: projection.css,
    parse: embeddedAuthoringParser(text, host, projection.css, embeddedOptions),
    interpolations: resolveInterpolationRanges(text, projection, embeddedOptions),
    recordEndOffsets: projectionRecordEnds(projection),
    generatedRoots: generatedRootResolver(text, projection, embeddedOptions),
  };
}
