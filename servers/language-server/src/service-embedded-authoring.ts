import { resolveParser, type CssParse } from "@cssdoc/dialects";
import {
  detectEmbeddedHost,
  projectCss,
  projectionDialect,
  type EmbeddedHost,
} from "@cssdoc/embedded";

/** Language ids handled as CSS (the value/hygiene checks run on these). */
export const CSS_LANGUAGES: ReadonlySet<string> = new Set(["css", "scss", "less", "postcss"]);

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
  const parse = resolveParser(projectionDialect(text, { host }));
  return { text: projectCss(text, { host }), parse };
}
