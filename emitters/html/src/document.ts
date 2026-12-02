import {
  AMPERSAND_CHAR,
  GREATER_THAN_CHAR,
  LESS_THAN_CHAR,
  QUOTE_DOUBLE_CHAR,
} from "@cssdoc/regex";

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

/** Defines the inline styles included in every generated page. */
const STYLE = `
:root { color-scheme: light dark; }
body { font: 16px/1.5 system-ui, sans-serif; max-width: 60rem; margin: 2rem auto; padding: 0 1rem; }
h1 { margin-bottom: 0.25rem; } h2 { margin-top: 2rem; border-bottom: 1px solid #8884; padding-bottom: 0.2rem; }
code { font-family: ui-monospace, monospace; background: #8881; padding: 0.1em 0.3em; border-radius: 3px; }
table { border-collapse: collapse; width: 100%; margin: 0.5rem 0; }
th, td { text-align: left; padding: 0.4rem 0.6rem; border-bottom: 1px solid #8883; vertical-align: top; }
.badge { font-size: 0.75rem; border: 1px solid #8886; border-radius: 999px; padding: 0.05em 0.5em; }
.warn { background: #f5a5; border-left: 3px solid #d80; padding: 0.5rem 0.75rem; border-radius: 3px; }
pre { background: #8881; padding: 0.75rem; border-radius: 4px; overflow: auto; }
a { color: inherit; }
.prose-plain { white-space: pre-wrap; }
`;

/** Wraps page content in a self-contained HTML document. */
export function renderDocument(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title><link rel="icon" href="${FAVICON}"><link rel="icon" media="(prefers-color-scheme: dark)" href="${FAVICON_DARK}"><style>${STYLE}</style></head>
<body>
${body}
</body>
</html>
`;
}
