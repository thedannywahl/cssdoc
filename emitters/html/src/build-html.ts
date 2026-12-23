import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import {
  isPortableSourceKey,
  resolveEntryDestination,
  type CssDocEntry,
  type ExampleFilter,
} from "@cssdoc/core";
import {
  hasModelSourceOptions,
  type ModelInput,
  resolveModelInput as resolveEntries,
  validateProjectModelInput,
} from "@cssdoc/embedded";
import {
  entriesForProject,
  projectRenderSnapshot,
  relatedReferenceResolver,
  resolvedMembers,
  type CssDocIndex,
  type PublicProseContext,
  type ReferenceLookup,
  type ResolvedProject,
  type SectionKey,
} from "@cssdoc/index";
import {
  preflightOutputDestinations,
  readGeneratedPages,
  writeGeneratedPages,
} from "@cssdoc/index/output";

import { escapeHtml } from "./document.ts";
import { renderIndexPage } from "./index-page.ts";
import { renderProjectedPage } from "./page/render-page.ts";
import type { RelatedResolver } from "./sections.ts";
import { componentResolver, pageSubcomponents, type ComponentResolver } from "./subcomponents.ts";
import {
  resolveHtmlDocumentOptions,
  type HtmlDocumentOptions,
  type ResolvedHtmlDocumentOptions,
} from "./theme.ts";

/** Tracks generated HTML pages for safe output cleanup. */
const PAGE_MANIFEST = ".cssdoc-html-pages.json";

/** Options for {@link buildHtml}. */
export interface BuildHtmlOptions extends Omit<ModelInput, "css">, HtmlDocumentOptions {
  /** One CSS source; omit when passing a project or entries. */
  css?: string;
  /** Resolved authoring project from `@cssdoc/config`. */
  project?: ResolvedProject;
  /** A prebuilt authoring index. */
  index?: CssDocIndex;
  /** Output directory, created if needed. Existing generated files are overwritten. */
  outDir: string;
  /** Index title; defaults to `CSS API reference`. */
  title?: string;
  /** Optional example-label filter for record pages. */
  exampleFilter?: ExampleFilter | null;
  /** Reorder or omit record sections. */
  sectionOrder?: readonly SectionKey[];
  /** Include records marked `{@private}`; defaults to false. */
  includeInternal?: boolean;
  /** Include private authoring content without public projection. */
  includePrivate?: boolean;
  /** Resolve private-link visibility in the original prose source. */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** Explicit portable output slugs keyed by record reference. */
  destinations?: Readonly<Record<string, string>>;
}

/** What {@link buildHtml} produced. */
export interface BuildHtmlResult {
  /** Visible records, sorted by name. */
  entries: CssDocEntry[];
  /** Paths of the generated record pages, in entry order. */
  pages: string[];
  /** Path of the generated index page. */
  indexPath: string;
}

/* eslint-disable max-lines-per-function -- One build coordinates projection, preflight, and page writes. */
/**
 * Resolve the input model and write one HTML page per visible record plus `index.html`. Records are
 * sorted by name; internal records are omitted unless explicitly included.
 *
 * @param options - Input, output directory, and rendering options.
 * @returns The selected entries and written paths.
 * @throws If parsing plain CSS or a filesystem operation fails. Embedded-source parsing failures propagate to the caller.
 */
export function buildHtml(options: BuildHtmlOptions): BuildHtmlResult {
  const documentOptions = resolveHtmlDocumentOptions(options);
  const originalEntries = entriesFromBuildInput(options);
  const projectedEntries = projectRenderSnapshot(originalEntries, {
    includePrivate: options.includePrivate,
    includeInternal: options.includeInternal,
    lookupFor: options.project?.lookupFor ?? options.lookupFor,
    configuration: options.project?.configuration ?? options.configuration,
    literalText: (text) => escapeHtml(text),
  });
  const entries = projectedEntries
    .filter((entry) => options.includeInternal || entry.visibility !== "internal")
    .toSorted((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  preflightOutputDestinations(entries, options.outDir, "html", options.destinations, [
    "index.html",
    PAGE_MANIFEST,
  ]);
  const previous = readGeneratedPages(
    options.outDir,
    PAGE_MANIFEST,
    "html",
    (path) => path.endsWith(".html") && path.toLowerCase() !== "index.html",
  );
  const resolveRelated = relatedReferenceResolver(
    originalEntries,
    options.project?.lookupFor ?? options.lookupFor,
  );
  const membersByParent = resolvedMembers(entries);
  const resolvers = new Map<string, ComponentResolver>();
  const resolverFor = (baseHref: string): ComponentResolver => {
    const existing = resolvers.get(baseHref);
    if (existing) return existing;
    const resolver = componentResolver(
      entries,
      {
        destinations: options.destinations,
        providers: options.project?.providers,
        includeInternal: options.includeInternal,
      },
      baseHref,
    );
    resolvers.set(baseHref, resolver);
    return resolver;
  };
  const generatedPages = entries.map((entry) =>
    renderPageFile(
      entry,
      entries,
      membersByParent,
      options,
      resolveRelated,
      documentOptions,
      resolverFor,
    ),
  );
  const indexPath = join(options.outDir, "index.html");
  const indexHtml = renderIndexPage(
    entries,
    {
      title: options.title,
      includeInternal: true,
      includePrivate: true,
      destinations: options.destinations,
      ...documentOptions,
      projectedEntries: entries,
    },
    {
      baseHref: "./",
      extension: ".html",
      destinations: options.destinations,
      providers: options.project?.providers,
    },
  );
  mkdirSync(options.outDir, { recursive: true });
  for (const page of generatedPages) {
    mkdirSync(dirname(page.path), { recursive: true });
    writeFileSync(page.path, page.html);
  }
  writeFileSync(indexPath, indexHtml);
  updatePageManifest(options.outDir, previous, entries, options.destinations);
  return { entries, pages: generatedPages.map((page) => page.path), indexPath };
}
/* eslint-enable max-lines-per-function -- BuildHTML coordination. */

/** Updates generated-file ownership after all pages have been written. */
function updatePageManifest(
  outDir: string,
  previous: ReturnType<typeof readGeneratedPages>,
  entries: readonly CssDocEntry[],
  destinations: Readonly<Record<string, string>> | undefined,
): void {
  writeGeneratedPages(
    outDir,
    PAGE_MANIFEST,
    previous,
    entries.map((entry) => `${resolveEntryDestination(entry, destinations)}.html`),
    ["index.html", PAGE_MANIFEST],
  );
}

/** Renders a record page with workspace links relative to its output directory. */
function renderPageFile(
  entry: CssDocEntry,
  entries: readonly CssDocEntry[],
  membersByParent: ReadonlyMap<CssDocEntry, CssDocEntry[]>,
  options: BuildHtmlOptions,
  resolveRelated: RelatedResolver,
  documentOptions: ResolvedHtmlDocumentOptions,
  resolverFor: (baseHref: string) => ComponentResolver,
): { path: string; html: string } {
  const path = join(options.outDir, `${resolveEntryDestination(entry, options.destinations)}.html`);
  const baseHref = relative(dirname(path), options.outDir).replaceAll("\\", "/") || ".";
  const html = renderProjectedPage(
    entry,
    {
      indexHref: relative(dirname(path), join(options.outDir, "index.html")).replaceAll("\\", "/"),
      exampleFilter: options.exampleFilter,
      sectionOrder: options.sectionOrder,
      includePrivate: true,
      ...documentOptions,
    },
    {
      baseHref,
      extension: ".html",
      destinations: options.destinations,
      providers: options.project?.providers,
    },
    resolveRelated,
    pageSubcomponents(
      entry,
      entries,
      membersByParent,
      {
        destinations: options.destinations,
        providers: options.project?.providers,
        includeInternal: options.includeInternal,
      },
      baseHref,
      resolverFor(baseHref),
    ),
  );
  return { path, html };
}

/** Selects project records or resolves the source input. */
function entriesFromBuildInput(options: BuildHtmlOptions): CssDocEntry[] {
  if (options.project) {
    validateProjectModelInput(options);
    return entriesForProject(options.project);
  }
  if (options.index) {
    validateIndexInput(options);
    return [...options.index.entries];
  }
  validateHtmlSourceInput(options);
  return resolveEntries(options);
}

/** Validates the mutually exclusive HTML source inputs before parsing. */
function validateHtmlSourceInput(options: BuildHtmlOptions): void {
  if (options.entries && (options.css !== undefined || options.sourceKey !== undefined)) {
    throw new TypeError("Pass either entries or a CSS source, not both.");
  }
  if (options.entries === undefined && options.css === undefined) {
    throw new TypeError("A project, index, entries, or CSS source is required.");
  }
  if (options.css !== undefined) {
    if (typeof options.css !== "string") throw new TypeError("CSS must be a single source string.");
    if (!isPortableSourceKey(options.sourceKey)) {
      throw new TypeError("A portable sourceKey is required with CSS.");
    }
  }
}

/** Rejects source inputs that would be ignored by a prebuilt index. */
function validateIndexInput(options: BuildHtmlOptions): void {
  if (options.entries !== undefined || hasModelSourceOptions(options)) {
    throw new TypeError("Pass either an index or source entries and parser options, not both.");
  }
}
