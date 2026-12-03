import { dialectForFilename, type CssDialect, type CssParse } from "@cssdoc/dialects";
import {
  detectEmbeddedHost,
  projectCss,
  projectionParser,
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

/** Projects embedded CSS and selects its parser for authoring requests. */
export function embeddedAuthoring(
  text: string,
  path?: string,
  languageId?: string,
): { text: string; parse: CssParse } | undefined {
  const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
  if (!host) return undefined;
  const parse = projectionParser(text, { host });
  return { text: projectCss(text, { host }), parse };
}
