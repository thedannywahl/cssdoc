import { safeProseUrl } from "@cssdoc/core";
import {
  AMPERSAND_CHAR,
  GREATER_THAN_CHAR,
  LESS_THAN_CHAR,
  QUOTE_DOUBLE_CHAR,
} from "@cssdoc/regex";

import { runHtmlHook } from "./hooks.ts";
import { resolveHtmlDocumentOptions, themeStylesheet, type HtmlDocumentOptions } from "./theme.ts";

/** Escapes text for safe inclusion in HTML text and attribute values. */
export const escapeHtml = (text: string | undefined): string =>
  (text ?? "")
    .replaceAll(AMPERSAND_CHAR, "&amp;")
    .replaceAll(LESS_THAN_CHAR, "&lt;")
    .replaceAll(GREATER_THAN_CHAR, "&gt;")
    .replaceAll(QUOTE_DOUBLE_CHAR, "&quot;")
    .replaceAll("{", "&#123;")
    .replaceAll("}", "&#125;");

// Base64 encode helper for TypeScript 6 compatibility (Uint8Array.toBase64 is ES2026)
/** Encodes SVG bytes as a base64 string. */
const toBase64 = (bytes: Uint8Array): string => Buffer.from(bytes).toString("base64");

// Embed the shared mark as a favicon data URI so generated pages stay self-contained.
/** Stores the shared vector mark embedded in generated pages. */
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><mask id="cut"><rect x="8" y="8" width="112" height="112" rx="24" fill="white"/><g fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="7"><path d="M 84 64 q -6 0 -6 6 l 0 11 q 0 6 -6 6 q 6 0 6 6 l 0 11 q 0 6 6 6"/><path d="M 100 64 q 6 0 6 6 l 0 11 q 0 6 6 6 q -6 0 -6 6 l 0 11 q 0 6 -6 6"/></g><g stroke-width="5"><path d="M 92 80 L 92 94"/><path d="M 86 83.5 L 98 90.5"/><path d="M 86 90.5 L 98 83.5"/></g></g></mask><rect x="8" y="8" width="112" height="112" rx="24" fill="#007352" mask="url(#cut)"/></svg>`;
/** Embeds the shared mark as a light-mode SVG data URI. */
const FAVICON = `data:image/svg+xml;base64,${toBase64(new TextEncoder().encode(ICON_SVG))}`;
/** Embeds the dark-mode color variant as an SVG data URI. */
const FAVICON_DARK = `data:image/svg+xml;base64,${toBase64(new TextEncoder().encode(ICON_SVG.replace("#007352", "#2BC692")))}`;

/** Location context needed by the document hook, without exposing project lookups. */
interface HtmlDocumentLocation {
  readonly kind: "record" | "index";
  readonly pageName: string;
  readonly baseHref: string;
  readonly extension: string;
}

/** Wraps page content in a self-contained HTML document. */
export function renderDocument(
  title: string,
  body: string,
  options: HtmlDocumentOptions | undefined,
  location: HtmlDocumentLocation,
): string {
  const { theme, language, hooks } = resolveHtmlDocumentOptions(options);
  const defaultHtml = `<!doctype html>
<html lang="${escapeHtml(language)}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark">
<title>${escapeHtml(title)}</title><link rel="icon" href="${FAVICON}"><link rel="icon" media="(prefers-color-scheme: dark)" href="${FAVICON_DARK}"><style>${themeStylesheet(theme)}</style></head>
<body class="cssdoc-page" data-cssdoc-theme="${escapeHtml(theme.id)}">
${body}
</body>
</html>
`;
  if (!hooks.document) return defaultHtml;
  return runHtmlHook(
    "document hook",
    Object.freeze({
      ...location,
      title,
      language,
      themeId: theme.id,
      body,
      defaultHtml,
      escapeHtml,
      isSafeUrl: (value: string) => safeProseUrl(value),
    }),
    hooks.document,
  );
}
