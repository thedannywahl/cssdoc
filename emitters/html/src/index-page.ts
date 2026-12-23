import {
  resolveEntryDestination,
  safeProseUrl,
  type CssDocConfiguration,
  type CssDocEntry,
} from "@cssdoc/core";
import {
  projectRenderSnapshot,
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceRenderContext,
} from "@cssdoc/index";

import { escapeHtml, renderDocument } from "./document.ts";
import { frozenEntriesSnapshot, runHtmlHook } from "./hooks.ts";
import { renderLinkedProse, renderProse } from "./prose.ts";
import { code, table } from "./sections.ts";
import { resolveHtmlDocumentOptions, type HtmlDocumentOptions } from "./theme.ts";

/** Options accepted by index-page rendering. */
interface RenderIndexOptions extends HtmlDocumentOptions {
  title?: string;
  includeInternal?: boolean;
  includePrivate?: boolean;
  configuration?: CssDocConfiguration;
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  destinations?: Readonly<Record<string, string>>;
  /** Already projected entries when called from buildHtml. */
  projectedEntries?: readonly CssDocEntry[];
}

/* eslint-disable max-lines-per-function -- Standalone index rendering includes hooks and table composition. */
/**
 * Render a standalone index linking to record pages named `<record-name>.html`. Unsafe destinations
 * are shown as unlinked names.
 *
 * @param entries - Records to list, in display order.
 * @param options - Index title and whether to include internal records.
 * @param context - Output destinations and consumer-side provider prefixes.
 * @returns A complete HTML document.
 */
export function renderIndexPage(
  entries: readonly CssDocEntry[],
  options: RenderIndexOptions = {},
  context?: ReferenceRenderContext,
): string {
  const documentOptions = resolveHtmlDocumentOptions(options);
  const title = options.title ?? "CSS API reference";
  const references = context ?? {
    baseHref: "./",
    extension: ".html",
    destinations: options.destinations,
  };
  const projected =
    options.projectedEntries ??
    projectRenderSnapshot(entries, {
      includePrivate: options.includePrivate,
      includeInternal: options.includeInternal,
      lookupFor: options.lookupFor,
      configuration: options.configuration,
      literalText: (text) => escapeHtml(text),
    });
  const visibleEntries = options.includeInternal
    ? projected
    : projected.filter((entry) => entry.visibility !== "internal");
  const rows = visibleEntries.map((entry) => {
    const href = `${resolveEntryDestination(entry, options.destinations)}.html`;
    return [
      safeProseUrl(href)
        ? `<a href="${escapeHtml(href)}">${escapeHtml(entry.name)}</a>`
        : escapeHtml(entry.name),
      code(entry.className),
      indexSummary(entry, references),
    ];
  });
  const body = renderIndexBody(title, rows);
  const hookedBody = documentOptions.hooks.index
    ? runHtmlHook(
        "index hook",
        Object.freeze({
          kind: "index" as const,
          pageName: "index",
          title,
          baseHref: references.baseHref,
          extension: references.extension,
          language: documentOptions.language,
          themeId: documentOptions.theme.id,
          escapeHtml,
          isSafeUrl: safeProseUrl,
          entries: frozenEntriesSnapshot(visibleEntries),
          body,
          defaultHtml: body,
        }),
        documentOptions.hooks.index,
      )
    : body;
  return renderDocument(title, hookedBody, documentOptions, {
    kind: "index",
    pageName: "index",
    baseHref: references.baseHref,
    extension: references.extension,
  });
}
/* eslint-enable max-lines-per-function -- Standalone index rendering. */

/** Wraps the index entries in the shared landmarks and accessible table structure. */
function renderIndexBody(title: string, rows: string[][]): string {
  const entries = table(["Name", "Class", "Summary"], rows, "CSS API reference entries");
  return [
    '<a class="cssdoc-skip-link" href="#cssdoc-main">Skip to content</a>',
    `<header class="cssdoc-header"><h1 class="cssdoc-title">${escapeHtml(title)}</h1></header>`,
    `<main class="cssdoc-main" id="cssdoc-main" tabindex="-1">\n${entries}\n</main>`,
  ].join("\n");
}

/** Renders a linked record summary inside the index table. */
function indexSummary(entry: CssDocEntry, references: ReferenceRenderContext): string {
  const body = entry.prose?.find((item) => item.field === "summary");
  if (!entry.summary || !body?.links?.length) {
    return (entry.summary ? renderProse(entry.summary, true) : "") || "—";
  }
  return renderLinkedProse(body, true, references);
}
