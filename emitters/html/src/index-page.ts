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
import { renderLinkedProse, renderProse } from "./prose.ts";
import { code, table } from "./sections.ts";
import type { HtmlDocumentOptions } from "./theme.ts";

/** Options accepted by index-page rendering. */
interface RenderIndexOptions extends HtmlDocumentOptions {
  title?: string;
  includeInternal?: boolean;
  includePrivate?: boolean;
  configuration?: CssDocConfiguration;
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  destinations?: Readonly<Record<string, string>>;
}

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
  const title = options.title ?? "CSS API reference";
  const references = context ?? {
    baseHref: "./",
    extension: ".html",
    destinations: options.destinations,
  };
  const projected = projectRenderSnapshot(entries, {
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
  return renderDocument(
    title,
    `<h1 class="cssdoc-title">${escapeHtml(title)}</h1>\n${table(["Name", "Class", "Summary"], rows)}`,
    options,
  );
}

/** Renders a linked record summary inside the index table. */
function indexSummary(entry: CssDocEntry, references: ReferenceRenderContext): string {
  const body = entry.prose?.find((item) => item.field === "summary");
  if (!entry.summary || !body?.links?.length) {
    return (entry.summary ? renderProse(entry.summary, true) : "") || "—";
  }
  return renderLinkedProse(body, true, references);
}
