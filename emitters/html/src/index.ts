/**
 * `@cssdoc/html` — render the `@cssdoc/core` model to standalone, self-contained HTML: one page per
 * record plus an index, each with inline styles and no build step. The TypeDoc default-theme analog.
 *
 * @module \@cssdoc/html
 */
import type { CssDocConfiguration, CssDocEntry, ExampleFilter } from "@cssdoc/core";
import type {
  PublicProseContext,
  ReferenceLookup,
  ReferenceRenderContext,
  SectionKey,
} from "@cssdoc/index";

import { renderIndexPage } from "./index-page.ts";
import { renderRecordPage } from "./page/render-page.ts";
import type { Subcomponent } from "./subcomponents.ts";
import type { HtmlDocumentOptions } from "./theme.ts";

export type { ModelInput } from "@cssdoc/embedded";
export { buildHtml } from "./build-html.ts";
export type { BuildHtmlOptions, BuildHtmlResult } from "./build-html.ts";
export type { HtmlTheme } from "./theme.ts";
export { HtmlRenderHookError } from "./hooks.ts";
export type {
  DeepReadonly,
  HtmlDocumentHookContext,
  HtmlHookContext,
  HtmlIndexHookContext,
  HtmlRenderHooks,
  HtmlSectionHook,
  HtmlSectionHookContext,
  HtmlSectionHookKey,
} from "./hooks.ts";

/**
 * Render one record to a standalone HTML page with inline styles.
 *
 * @param sourceEntry - The record to render, including internal records if passed directly.
 * @param options - Optional index link and example-label filter. Unsafe index URLs are shown as
 * unlinked text.
 * @param context - Output destinations and consumer-side provider prefixes.
 * @returns A complete HTML document.
 */
export function renderPage(
  sourceEntry: CssDocEntry,
  options: {
    indexHref?: string;
    exampleFilter?: ExampleFilter | null;
    includePrivate?: boolean;
    configuration?: CssDocConfiguration;
    lookupFor?: (context: PublicProseContext) => ReferenceLookup;
    sectionOrder?: readonly SectionKey[];
    resolveComponent?: (name: string) => Subcomponent | undefined;
    members?: readonly Subcomponent[];
  } & HtmlDocumentOptions = {},
  context?: ReferenceRenderContext,
): string {
  return renderRecordPage(sourceEntry, options, context);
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
export function renderIndex(
  entries: readonly CssDocEntry[],
  options: {
    title?: string;
    includeInternal?: boolean;
    includePrivate?: boolean;
    configuration?: CssDocConfiguration;
    lookupFor?: (context: PublicProseContext) => ReferenceLookup;
    destinations?: Readonly<Record<string, string>>;
  } & HtmlDocumentOptions = {},
  context?: ReferenceRenderContext,
): string {
  return renderIndexPage(entries, options, context);
}
