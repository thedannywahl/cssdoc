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
  parseReference,
  resolveEntryDestination,
  type CssDocConfiguration,
  type CssDocEntry,
} from "@cssdoc/core";
import { type CssDialect, resolveParser } from "@cssdoc/dialects";
import { parseCssDocsFromSource } from "@cssdoc/embedded";
import {
  entriesForProject,
  projectRenderSnapshot,
  type PublicProseContext,
  type ReferenceLookup,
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
 * Parse CSS and write the markdown reference to `outDir`.
 *
 * @param options - {@link BuildCssApiOptions}.
 * @returns The parsed entries and the paths written.
 *
 * @example
 * ```ts
 * import { buildCssApi } from "@cssdoc/markdown";
 * import { readFileSync } from "node:fs";
 *
 * buildCssApi({ css: readFileSync("src/components.css", "utf8"), sourceKey: "src/components.css", outDir: "docs/api/css" });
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
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

/** Selects project records or parses the legacy source input. */
function entriesFromBuildInput(options: BuildCssApiOptions): CssDocEntry[] {
  if (options.project) {
    validateProjectInput(options);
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
  if (
    options.css !== undefined ||
    options.sourceKey !== undefined ||
    options.lang !== undefined ||
    options.dialect !== undefined
  ) {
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
        })
      : parseCssDocs(css, {
          configuration: options.configuration,
          fileName: options.sourceKey,
          parse,
        });
  return parsed;
}

/** Rejects parser inputs that would be ignored when a resolved project is supplied. */
function validateProjectInput(options: BuildCssApiOptions): void {
  if (
    options.css !== undefined ||
    options.index !== undefined ||
    options.sourceKey !== undefined ||
    options.lookupFor !== undefined ||
    options.configuration !== undefined ||
    options.lang !== undefined ||
    options.dialect !== undefined
  ) {
    throw new TypeError("Pass either a project or CSS and parser options, not both.");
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
    componentByClass.set(stripDot(e.className), info);
    componentByClass.set(e.name, info);
  }
}

/** Adds visible provider components after local component mappings are available. */
function addProviderComponents(
  componentByClass: Map<string, ComponentLink>,
  options: BuildCssApiOptions,
): void {
  const { providers } = options;
  if (!providers) return;
  for (const entry of providers.entries) {
    addProviderComponent(componentByClass, entry, providers, options.includeInternal ?? false);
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
  const className = stripDot(entry.className);
  const href = providers.href(className);
  if (!href) return;
  if (!componentByClass.has(className)) {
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

/** Adds member links declared from each member's `@memberOf` relationship. */
function addMemberOfLinks(
  membersByParent: Map<CssDocEntry, MemberLink[]>,
  entries: CssDocEntry[],
  baseHref: string,
  destinations: BuildCssApiOptions["destinations"],
): void {
  for (const entry of entries) {
    if (!entry.memberOf) continue;
    const parent = localMemberRecord(entry.memberOf.component, entries);
    if (!parent) continue;
    const list = membersByParent.get(parent) ?? [];
    list.push({
      name: entry.name,
      href: `${baseHref}${resolveEntryDestination(entry, destinations)}.md`,
    });
    membersByParent.set(parent, list);
  }
}

/** Finds a uniquely identified generated record for a membership reference. */
function localMemberRecord(name: string, entries: readonly CssDocEntry[]): CssDocEntry | undefined {
  const parsed = parseReference(name);
  if (!parsed.ok || parsed.reference.member || parsed.reference.scope.kind === "provider") {
    return undefined;
  }
  const { reference } = parsed;
  const matches = entries.filter(
    (candidate) =>
      candidate.name === reference.name &&
      (!reference.kind || candidate.kind === reference.kind) &&
      (reference.scope.kind !== "source" || candidate.source?.file === reference.scope.sourceKey),
  );
  return matches.length === 1 ? matches[0] : undefined;
}

/** Adds parent-declared member links, avoiding duplicates by member name. */
function declaredMemberLink(
  name: string,
  entries: readonly CssDocEntry[],
  baseHref: string,
  destinations: BuildCssApiOptions["destinations"],
): MemberLink {
  const target = localMemberRecord(name, entries);
  return target
    ? { name: target.name, href: `${baseHref}${resolveEntryDestination(target, destinations)}.md` }
    : { name };
}

/** Adds parent-declared member links, avoiding duplicates by member name. */
function addDeclaredMemberLinks(
  membersByParent: Map<CssDocEntry, MemberLink[]>,
  entries: CssDocEntry[],
  baseHref: string,
  destinations: BuildCssApiOptions["destinations"],
): void {
  for (const entry of entries) {
    for (const name of entry.members ?? []) {
      const list = membersByParent.get(entry) ?? [];
      const link = declaredMemberLink(name, entries, baseHref, destinations);
      if (list.some((member) => member.name === link.name)) continue;
      list.push(link);
      membersByParent.set(entry, list);
    }
  }
}

/** Merges inverse and parent-declared member relationships into a lookup. */
function memberLookup(
  entries: CssDocEntry[],
  baseHref: string,
  destinations: BuildCssApiOptions["destinations"],
) {
  // `@memberOf` feeds the parent's Subcomponents section from the inverse direction — a member doesn't
  // need to be nested in the parent's own `@structure` tree.
  const membersByParent = new Map<CssDocEntry, MemberLink[]>();
  addMemberOfLinks(membersByParent, entries, baseHref, destinations);
  // `@member` declares the relationship from the parent's side, including names that don't dot off
  // this record — merged in, de-duped by name.
  addDeclaredMemberLinks(membersByParent, entries, baseHref, destinations);
  return membersByParent;
}
