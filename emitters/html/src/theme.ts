import { resolveHtmlRenderHooks, type HtmlRenderHooks } from "./hooks.ts";

/** A versioned, trusted stylesheet extension for standalone HTML output. */
export interface HtmlTheme {
  /** Stable identifier emitted in `data-cssdoc-theme`. */
  readonly id: string;
  /** Version of the supported class, token, and anchor contract. */
  readonly contractVersion: 1;
  /** Trusted CSS appended after the built-in stylesheet. */
  readonly css: string;
}

/** Optional document-wide settings shared by the pure renderers and filesystem builder. */
export interface HtmlDocumentOptions {
  /** Theme CSS is validated before rendering or writing output. */
  readonly theme?: HtmlTheme;
  /** BCP 47 document language; defaults to `en`. */
  readonly language?: string;
  /** Trusted build-time callbacks for the shell, index, and record sections. */
  readonly hooks?: HtmlRenderHooks;
}

/** Validated document settings passed to the shell. */
export interface ResolvedHtmlDocumentOptions {
  readonly theme: HtmlTheme;
  readonly language: string;
  readonly hooks: HtmlRenderHooks;
}

/** Default tokens and styles shared by every standalone page. */
const DEFAULT_THEME: HtmlTheme = Object.freeze({
  id: "default",
  contractVersion: 1,
  css: `
:root {
  color-scheme: light dark;
  --cssdoc-color-text: CanvasText;
  --cssdoc-color-background: Canvas;
  --cssdoc-color-link: inherit;
  --cssdoc-color-border: #8884;
  --cssdoc-color-badge-border: #8886;
  --cssdoc-color-code-background: #8881;
  --cssdoc-color-table-border: #8883;
  --cssdoc-color-warning-background: #f5a5;
  --cssdoc-color-warning-border: #d80;
  --cssdoc-font-family-body: system-ui, sans-serif;
  --cssdoc-font-family-code: ui-monospace, monospace;
  --cssdoc-content-width: 60rem;
  --cssdoc-page-spacing: 2rem;
  --cssdoc-section-spacing: 2rem;
  --cssdoc-cell-spacing: 0.4em 0.6em;
  --cssdoc-small-radius: 3px;
  --cssdoc-pill-radius: 999px;
  --cssdoc-focus-outline: 2px solid Highlight;
}
body {
  color: var(--cssdoc-color-text, CanvasText);
  background: var(--cssdoc-color-background, Canvas);
  font: 16px/1.5 var(--cssdoc-font-family-body, system-ui, sans-serif);
  max-width: var(--cssdoc-content-width, 60rem);
  margin: var(--cssdoc-page-spacing, 2rem) auto;
  padding: 0 1rem;
}
h1, .cssdoc-title { margin-bottom: 0.25rem; }
h2, .cssdoc-section-heading { margin-top: var(--cssdoc-section-spacing, 2rem); border-bottom: 1px solid var(--cssdoc-color-border, #8884); padding-bottom: 0.2rem; }
code { font-family: var(--cssdoc-font-family-code, ui-monospace, monospace); background: var(--cssdoc-color-code-background, #8881); padding: 0.1em 0.3em; border-radius: var(--cssdoc-small-radius, 3px); }
table, .cssdoc-table { border-collapse: collapse; width: 100%; margin: 0.5rem 0; }
th, td { text-align: left; padding: var(--cssdoc-cell-spacing, 0.4em 0.6em); border-bottom: 1px solid var(--cssdoc-color-table-border, #8883); vertical-align: top; }
.badge, .cssdoc-badge { font-size: 0.75rem; border: 1px solid var(--cssdoc-color-badge-border, #8886); border-radius: var(--cssdoc-pill-radius, 999px); padding: 0.05em 0.5em; }
.warn, .cssdoc-warning { background: var(--cssdoc-color-warning-background, #f5a5); border-left: 3px solid var(--cssdoc-color-warning-border, #d80); padding: 0.5rem 0.75rem; border-radius: var(--cssdoc-small-radius, 3px); }
pre { background: var(--cssdoc-color-code-background, #8881); padding: 0.75rem; border-radius: var(--cssdoc-small-radius, 3px); overflow: auto; }
a { color: var(--cssdoc-color-link, LinkText); }
a:focus-visible { outline: var(--cssdoc-focus-outline, 2px solid Highlight); outline-offset: 2px; }
.prose-plain, .cssdoc-prose-plain { white-space: pre-wrap; }
`,
});

/** Validates the selected theme and BCP 47 language before rendering or writing output. */
export function resolveHtmlDocumentOptions(
  options: HtmlDocumentOptions = {},
): ResolvedHtmlDocumentOptions {
  const hooks = resolveHtmlRenderHooks(options.hooks);
  let theme: HtmlTheme = DEFAULT_THEME;
  if (options.theme !== undefined) theme = options.theme;
  if (!isHtmlTheme(theme)) {
    throw new TypeError("HTML theme must have a nonempty id, contractVersion 1, and CSS text.");
  }
  if (theme.css.toLowerCase().includes("</style")) {
    throw new TypeError("HTML theme CSS must not contain a closing </style sequence.");
  }

  let language = "en";
  if (options.language !== undefined) language = options.language;
  if (typeof language !== "string") {
    throw new TypeError("HTML document language must be a BCP 47 language tag.");
  }
  let canonicalLanguage: string;
  try {
    canonicalLanguage = new Intl.Locale(language).toString();
  } catch (error) {
    if (error instanceof RangeError) {
      throw new TypeError(`Invalid BCP 47 language tag: ${language}`, { cause: error });
    }
    throw error;
  }

  return { theme, language: canonicalLanguage, hooks };
}

/** Combines the built-in stylesheet with trusted, consumer-provided theme CSS. */
export function themeStylesheet(theme: HtmlTheme): string {
  return theme === DEFAULT_THEME ? theme.css : `${DEFAULT_THEME.css}\n${theme.css}`;
}

/** Checks the runtime shape of consumer-provided theme values. */
function isHtmlTheme(value: unknown): value is HtmlTheme {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    "contractVersion" in value &&
    value.contractVersion === 1 &&
    "css" in value &&
    typeof value.css === "string"
  );
}
