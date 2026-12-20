/**
 * {@link buildCssApi} — parse CSS with `@cssdoc/core` and write a full markdown reference to a
 * directory: one page per record, an index, and a `css-sidebar.json` (compatible with
 * `typedoc-vitepress-theme`). The rendering lives in `render.ts`; this module adds the filesystem.
 *
 * @module
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import {
  literalMarkdownText,
  isPortableSourceKey,
  parseCssDocs,
  resolveEntryDestination,
  safeProseUrl,
  type CssDocConfiguration,
  type CssDocEntry,
} from "@cssdoc/core";
import { type CssDialect, resolveParser } from "@cssdoc/dialects";
import {
  hasModelSourceOptions,
  parseCssDocsFromSource,
  validateProjectModelInput,
  type InterpolationResolver,
  type JavaScriptCssScanner,
  type RecordMetadataResolver,
} from "@cssdoc/embedded";
import {
  entriesForProject,
  projectRenderSnapshot,
  resolvedMembers,
  unresolvedMemberNames,
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceLookupScope,
  type ResolvedProject,
  type CssDocIndex,
} from "@cssdoc/index";
import { preflightOutputDestinations } from "@cssdoc/index/output";
import { DOT_CHAR } from "@cssdoc/regex";

import { PAGE_MANIFEST, readGeneratedPages, writeGeneratedPages } from "./build-manifest.ts";
import { relatedResolver } from "./related.ts";
import {
  type RenderEntryOptions,
  type RenderIndexOptions,
  groupEntries,
  renderEntry,
  renderIndex,
} from "./render.ts";

/** Removes a leading selector dot from a component class name. */
const stripDot = (name: string): string => (name.startsWith(DOT_CHAR) ? name.slice(1) : name);

/** A `typedoc-vitepress-theme`-compatible sidebar node. */
export interface SidebarItem {
  /** Label displayed in the sidebar. */
  text: string;
  /** Page link, when the node links to a page. */
  link?: string;
  /** Whether a node's children start collapsed. */
  collapsed?: boolean;
  /** Nested sidebar nodes, when present. */
  items?: SidebarItem[];
}

/** Validates the supported sidebar fields while allowing theme-specific extras. */
function isSidebarItem(value: unknown): value is SidebarItem {
  if (!isRecord(value) || typeof value.text !== "string") return false;
  return (
    hasOptionalString(value, "link") &&
    hasOptionalBoolean(value, "collapsed") &&
    hasValidItems(value)
  );
}

/** Narrows a non-array object to a string-keyed record. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Checks an optional property whose defined values must be strings. */
function hasOptionalString(value: Record<string, unknown>, key: string): boolean {
  return !(key in value) || value[key] === undefined || typeof value[key] === "string";
}

/** Checks an optional property whose defined values must be booleans. */
function hasOptionalBoolean(value: Record<string, unknown>, key: string): boolean {
  return !(key in value) || value[key] === undefined || typeof value[key] === "boolean";
}

/** Validates nested sidebar items recursively when the property is present. */
function hasValidItems(value: Record<string, unknown>): boolean {
  if (!("items" in value) || value.items === undefined) return true;
  return Array.isArray(value.items) && value.items.every((item: unknown) => isSidebarItem(item));
}

/**
 * Validate a parsed sidebar, retaining extra theme-specific properties.
 *
 * @param value - The decoded sidebar JSON.
 * @returns The validated sidebar nodes.
 * @throws If a node or its nested children have an invalid shape.
 */
export function parseSidebar(value: unknown): SidebarItem[] {
  if (
    !Array.isArray(value) ||
    !value.every((item: unknown): item is SidebarItem => isSidebarItem(item))
  ) {
    throw new TypeError("Invalid sidebar: expected nodes with text and valid links or children");
  }
  return value;
}

/** Options for {@link buildCssApi}. */
export interface BuildCssApiOptions extends RenderEntryOptions, RenderIndexOptions {
  /** Resolve private-link visibility for prose in its original source. */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** One CSS source; omit when passing a project. */
  css?: string;
  /** Portable key for the CSS source, required with `css`. */
  sourceKey?: string;
  /** Resolved authoring project from `@cssdoc/config`. */
  project?: ResolvedProject;
  /** A prebuilt authoring index. */
  index?: CssDocIndex;
  /** The output directory (created if missing). */
  outDir: string;
  /** The tag configuration to parse with (e.g. from `@cssdoc/config`). */
  configuration?: CssDocConfiguration;
  /** The host language `css` is written in. Non-`css` values extract embedded CSS first. Default `css`. */
  lang?: "css" | "js" | "html" | "markdown";
  /** The stylesheet dialect of `css` (`scss`/`less` pick a dialect parser). Default `css`. */
  dialect?: CssDialect;
  /** Resolve scanner-detected interpolations in an embedded source. */
  resolveInterpolations?: InterpolationResolver;
  /** Discover CSS templates using an injected JavaScript parser. */
  scanJavaScript?: JavaScriptCssScanner;
  /** Attach host binding metadata to parsed JavaScript records. */
  applyTemplateMetadata?: RecordMetadataResolver;
  /** The sidebar file name (defaults to `css-sidebar.json`). */
  sidebarFileName?: string;
  /** Explicit portable output slugs keyed by record reference. */
  destinations?: Readonly<Record<string, string>>;
  /**
   * Upstream cssdoc providers this doc set consumes (from `resolveProviders` in `@cssdoc/config`). Their
   * components become cross-link targets, so an `@structure` reference or Subcomponents entry pointing
   * at a provider component links out to the provider's rendered page (via its `href`).
   */
  providers?: {
    /** Provider records available as cross-link targets. */
    entries: readonly CssDocEntry[];
    /** Resolve a provider base class to its documentation URL. */
    href: (className: string) => string | undefined;
  };
}

/** What {@link buildCssApi} produced. */
export interface BuildCssApiResult {
  /** The parsed records, sorted by name. */
  entries: CssDocEntry[];
  /** Absolute paths of the per-record pages written. */
  pages: string[];
  /** Absolute path of the index page. */
  indexPath: string;
  /** Absolute path of the sidebar JSON. */
  sidebarPath: string;
}

/**
 * Build the sidebar tree (Overview, then a group per `@group` or kind). Grouping and order follow
 * {@link groupEntries}; pass `groups` for an explicit label order.
 */
export function buildSidebar(
  entries: readonly CssDocEntry[],
  baseHref = "/",
  groups?: readonly string[],
  destinations?: Readonly<Record<string, string>>,
): SidebarItem[] {
  const sidebar: SidebarItem[] = [{ text: "Overview", link: baseHref }];
  for (const group of groupEntries(entries, groups)) {
    sidebar.push({
      text: group.label,
      collapsed: false,
      items: group.entries.map((e) => ({
        text: e.name,
        link: `${baseHref}${resolveEntryDestination(e, destinations)}.md`,
      })),
    });
  }
  return sidebar;
}

/**
 * Build Markdown record pages, an index, and a TypeDoc/VitePress-compatible sidebar.
 *
 * Choose a resolved project, a source-backed index, or one CSS source with a portable sourceKey.
 * Project mode retains original lookup contexts for inherited/private references. Entries are
 * projected before publication and sorted by name. All destinations and support-file collisions
 * are checked before writes; subsequent filesystem operations can still fail independently.
 *
 * The generated-page manifest tracks this builder's files. A later successful build removes only
 * previously tracked pages that are no longer generated; unrelated files and untracked old output
 * are retained. Hook options customize rendering without changing the discovered CSS surface.
 *
 * @param options - Input mode, output directory, destinations, sidebar settings, and rendering hooks.
 * @returns Selected entries and the page, index, and sidebar paths written by this invocation.
 * @throws If input modes conflict, source identity is invalid, project loading is incomplete,
 * CSS parsing fails, destinations collide, the manifest is invalid, or an I/O operation fails.
 *
 * @example
 * ```ts
 * import { buildCssApi } from "@cssdoc/markdown";
 * const result = buildCssApi({
 *   css: "/** @component button - Saves changes. *\/\n.button {}",
 *   sourceKey: "src/button.css",
 *   outDir: "generated/css",
 * });
 * console.log(result.pages);
 * ```
 */
export function buildCssApi(options: BuildCssApiOptions): BuildCssApiResult {
  const entries = projectBuildEntries(options);
  preflightOutputDestinations(entries, options.outDir, "md", options.destinations, [
    "index.md",
    options.sidebarFileName ?? "css-sidebar.json",
    PAGE_MANIFEST,
  ]);
  const previousPages = readGeneratedPages(options.outDir);
  const baseHref = options.baseHref ?? "/";

  mkdirSync(options.outDir, { recursive: true });

  const componentByClass = componentLookup(entries, options, baseHref);
  const resolveComponent =
    options.resolveComponent ?? ((className: string) => componentByClass.get(className));
  const membersByParent = memberLookup(entries, baseHref, options.destinations);
  const renderOptions = { ...options, resolveComponent, includePrivate: true };
  const references = {
    baseHref,
    extension: ".md",
    destinations: options.destinations,
    providers: options.project?.providers,
  };
  const resolveRelated = relatedResolver(
    entries,
    references,
    options.project?.lookupFor ?? options.lookupFor,
  );

  const pages: string[] = [];
  for (const entry of entries) {
    const pagePath = join(
      options.outDir,
      `${resolveEntryDestination(entry, options.destinations)}.md`,
    );
    mkdirSync(dirname(pagePath), { recursive: true });
    writeFileSync(
      pagePath,
      renderEntry(
        entry,
        { ...renderOptions, members: options.members ?? membersByParent.get(entry) },
        { ...references, resolveRelated },
      ),
    );
    pages.push(pagePath);
  }
  const indexPath = join(options.outDir, "index.md");
  writeFileSync(indexPath, renderIndex(entries, { ...options, includePrivate: true }, references));

  const sidebarPath = join(options.outDir, options.sidebarFileName ?? "css-sidebar.json");
  mkdirSync(dirname(sidebarPath), { recursive: true });
  writeFileSync(
    sidebarPath,
    `${JSON.stringify(buildSidebar(entries, baseHref, options.groups, options.destinations), null, 2)}\n`,
  );
  writeGeneratedPages(
    options.outDir,
    previousPages,
    entries.map((entry) => `${resolveEntryDestination(entry, options.destinations)}.md`),
    ["index.md", options.sidebarFileName ?? "css-sidebar.json"],
  );

  return { entries, pages, indexPath, sidebarPath };
}

/** Projects visible entries and orders them for the generated pages. */
function projectBuildEntries(options: BuildCssApiOptions): CssDocEntry[] {
  const projected = projectRenderSnapshot(entriesFromBuildInput(options), {
    includePrivate: options.includePrivate,
    includeInternal: options.includeInternal,
    lookupFor: options.project?.lookupFor ?? options.lookupFor,
    configuration: options.project?.configuration ?? options.configuration,
    literalText: (text) => literalMarkdownText(text),
  });
  return projected
    .filter((entry) => options.includeInternal || entry.visibility !== "internal")
    .toSorted((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** Selects project records or parses the legacy source input. */
function entriesFromBuildInput(options: BuildCssApiOptions): CssDocEntry[] {
  if (options.project) {
    validateProjectModelInput(options);
    return entriesForProject(options.project);
  }
  if (options.index) {
    validateIndexInput(options);
    return [...options.index.entries];
  }
  return parseSourceInput(options);
}

/** Rejects source inputs that would be ignored by a prebuilt index. */
function validateIndexInput(options: BuildCssApiOptions): void {
  if (hasModelSourceOptions(options)) {
    throw new TypeError("Pass either an index or CSS source and parser options, not both.");
  }
}

/** Parses a single, identified source. */
function parseSourceInput(options: BuildCssApiOptions): CssDocEntry[] {
  if (options.css === undefined) {
    throw new TypeError("A project, index, or CSS source is required.");
  }
  if (typeof options.css !== "string") throw new TypeError("CSS must be a single source string.");
  if (!isPortableSourceKey(options.sourceKey)) {
    throw new TypeError("A portable sourceKey is required with CSS.");
  }
  validateSourceParsers(options);
  const { css } = options;
  const parse =
    options.dialect && options.dialect !== "css" ? resolveParser(options.dialect) : undefined;
  const parsed =
    options.lang && options.lang !== "css"
      ? parseCssDocsFromSource(css, {
          host: options.lang,
          configuration: options.configuration,
          fileName: options.sourceKey,
          parse,
          resolveInterpolations: options.resolveInterpolations,
          scanJavaScript: options.scanJavaScript,
          applyTemplateMetadata: options.applyTemplateMetadata,
        })
      : parseCssDocs(css, {
          configuration: options.configuration,
          fileName: options.sourceKey,
          parse,
        });
  return parsed;
}

/** Rejects host-specific parser options when their source language is incompatible. */
function validateSourceParsers(options: BuildCssApiOptions): void {
  if (options.resolveInterpolations && (!options.lang || options.lang === "css")) {
    throw new TypeError("Interpolation resolution requires an embedded source language.");
  }
  if (options.scanJavaScript && options.lang !== "js") {
    throw new TypeError("JavaScript scanning requires a JavaScript source.");
  }
  if (options.applyTemplateMetadata && options.lang !== "js") {
    throw new TypeError("Template metadata requires a JavaScript source.");
  }
}

/** Stores a component display name and its generated or provider page URL. */
type ComponentLink = { name: string; href: string };
/** Stores a member display name and its generated page URL. */
type MemberLink = { name: string; href?: string };

/** Adds local record names and selector classes to the component lookup. */
function addLocalComponents(
  componentByClass: Map<string, ComponentLink>,
  entries: CssDocEntry[],
  baseHref: string,
  destinations: BuildCssApiOptions["destinations"],
): void {
  for (const e of entries) {
    const info = {
      name: e.name,
      href: `${baseHref}${resolveEntryDestination(e, destinations)}.md`,
    };
    if (e.className) componentByClass.set(stripDot(e.className), info);
    componentByClass.set(e.name, info);
  }
}

/** Adds visible provider components after local component mappings are available. */
function addProviderComponents(
  componentByClass: Map<string, ComponentLink>,
  options: BuildCssApiOptions,
): void {
  const { providers } = options;
  if (providers) {
    for (const entry of providers.entries) {
      addProviderComponent(componentByClass, entry, providers, options.includeInternal ?? false);
    }
  }
  addProjectProviderComponents(componentByClass, options);
}

/** Adds component links from project provider scopes. */
function addProjectProviderComponents(
  componentByClass: Map<string, ComponentLink>,
  options: BuildCssApiOptions,
): void {
  for (const [providerId, scope] of options.project?.providers ?? []) {
    addProjectProviderScope(componentByClass, options, providerId, scope);
  }
}

/** Adds safe links for the components in one provider scope. */
function addProjectProviderScope(
  componentByClass: Map<string, ComponentLink>,
  options: BuildCssApiOptions,
  providerId: string,
  scope: ReferenceLookupScope,
): void {
  if (!scope.baseHref) return;
  const prefix = scope.baseHref.endsWith("/") ? scope.baseHref : `${scope.baseHref}/`;
  const entries = scope.sources.flatMap((source) => source.index.entries);
  for (const entry of entries) {
    const href = `${prefix}${resolveEntryDestination(entry, options.destinations, { providerId })}.md`;
    if (!safeProseUrl(href)) continue;
    addProviderComponent(
      componentByClass,
      entry,
      { entries, href: () => href },
      options.includeInternal ?? false,
    );
  }
}

/** Adds one provider component under its class and record name when it has a link. */
function addProviderComponent(
  componentByClass: Map<string, ComponentLink>,
  entry: NonNullable<BuildCssApiOptions["providers"]>["entries"][number],
  providers: NonNullable<BuildCssApiOptions["providers"]>,
  includeInternal: boolean,
): void {
  if (!includeInternal && entry.visibility === "internal") return;
  const className = entry.className ? stripDot(entry.className) : undefined;
  const href = providers.href(className ?? entry.name);
  if (!href) return;
  if (className && !componentByClass.has(className)) {
    componentByClass.set(className, { name: entry.name, href });
  }
  if (!componentByClass.has(entry.name)) {
    componentByClass.set(entry.name, { name: entry.name, href });
  }
}

/** Builds component links with local entries taking precedence over providers. */
function componentLookup(entries: CssDocEntry[], options: BuildCssApiOptions, baseHref: string) {
  // Resolve sibling components from local entries first, then visible upstream providers.
  const componentByClass = new Map<string, ComponentLink>();
  addLocalComponents(componentByClass, entries, baseHref, options.destinations);
  addProviderComponents(componentByClass, options);
  return componentByClass;
}

/** Groups resolved local members by their selected parent. */
function memberLookup(
  entries: CssDocEntry[],
  baseHref: string,
  destinations: BuildCssApiOptions["destinations"],
) {
  const membersByParent = new Map<CssDocEntry, MemberLink[]>();
  for (const [parent, members] of resolvedMembers(entries)) {
    membersByParent.set(
      parent,
      members.map((entry) => ({
        name: entry.name,
        href: `${baseHref}${resolveEntryDestination(entry, destinations)}.md`,
      })),
    );
  }
  addUnresolvedMembers(membersByParent, entries);
  return membersByParent;
}

/** Includes unresolved member names without inventing destinations. */
function addUnresolvedMembers(
  membersByParent: Map<CssDocEntry, MemberLink[]>,
  entries: readonly CssDocEntry[],
): void {
  for (const parent of entries) {
    const list = membersByParent.get(parent) ?? [];
    for (const name of unresolvedMemberNames(parent, entries)) {
      if (!list.some((item) => item.name === name)) list.push({ name });
    }
    if (list.length > 0) membersByParent.set(parent, list);
  }
}
