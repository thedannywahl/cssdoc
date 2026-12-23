import {
  resolveEntryDestination,
  safeProseUrl,
  type CssDocEntry,
  type StructureNode,
} from "@cssdoc/core";
import {
  structureComponents,
  unresolvedMemberNames,
  type ReferenceLookup,
  type ReferenceLookupScope,
} from "@cssdoc/index";

import { escapeHtml } from "./document.ts";

/** One visible subcomponent and its optional destination. */
export type Subcomponent = { name: string; href?: string };

/** Renders structure nodes and variants as nested HTML lists. */
export function structureList(nodes: StructureNode[]): string {
  if (nodes.length === 0) return "";
  const items = nodes
    .map((node) => {
      if (node.variants !== undefined) {
        const alternatives = node.variants
          .map(
            (variant, i) =>
              `<li>${escapeHtml(variant.name ?? `Variant ${i + 1}`)}${structureList(variant.nodes)}</li>`,
          )
          .join("");
        return `<li>(choose one)<ul>${alternatives}</ul></li>`;
      }
      const code = node.selector ? `<code>${escapeHtml(node.selector)}</code>` : "—";
      const label = node.name ? `${escapeHtml(node.name)} (${code})` : code;
      return `<li>${label}${structureList(node.children)}</li>`;
    })
    .join("");
  return `<ul>${items}</ul>`;
}

/** Combines structural and declared members using Markdown's ordering and deduplication. */
export function subcomponents(
  entry: CssDocEntry,
  members: readonly Subcomponent[],
  resolveComponent?: (name: string) => Subcomponent | undefined,
): Subcomponent[] {
  const found = resolveComponent ? structureComponents(entry, resolveComponent) : [];
  const byName = new Map(found.map((item) => [item.name, item]));
  for (const item of members) byName.set(item.name, item);
  return [...byName.values()].toSorted((a, b) => a.name.localeCompare(b.name));
}

/** Renders visible subcomponents, omitting unsafe destinations. */
export function renderSubcomponents(members: readonly Subcomponent[]): string {
  if (members.length === 0) return "";
  const items = members.map(({ name, href }) => {
    const label = escapeHtml(name);
    return `<li>${href && safeProseUrl(href) ? `<a href="${escapeHtml(href)}">${label}</a>` : label}</li>`;
  });
  return `<ul>${items.join("")}</ul>`;
}

/** Link destinations and visibility settings for subcomponent pages. */
interface ComponentOptions {
  destinations?: Readonly<Record<string, string>>;
  providers?: ReferenceLookup["providers"];
  includeInternal?: boolean;
}

/** Builds page-relative links for selected membership and structural relationships. */
export type ComponentResolver = (name: string) => Subcomponent | undefined;

/** Builds the name and class lookup once for a complete HTML build. */
export function componentResolver(
  entries: readonly CssDocEntry[],
  options: ComponentOptions,
  baseHref: string,
): ComponentResolver {
  const components = new Map<string, Subcomponent>();
  const add = (entry: CssDocEntry, href: string): void => {
    if (!safeProseUrl(href)) return;
    const link = { name: entry.name, href };
    const className = entry.className?.startsWith(".") ? entry.className.slice(1) : entry.className;
    if (className && !components.has(className)) components.set(className, link);
    if (!components.has(entry.name)) components.set(entry.name, link);
  };
  for (const entry of entries) {
    add(entry, `${baseHref}/${resolveEntryDestination(entry, options.destinations)}.html`);
  }
  addProviderComponents(options, add);
  return (name) => components.get(name);
}

/** Resolves one record's structural and declared subcomponents for a page. */
export function pageSubcomponents(
  entry: CssDocEntry,
  entries: readonly CssDocEntry[],
  membersByParent: ReadonlyMap<CssDocEntry, CssDocEntry[]>,
  options: ComponentOptions,
  baseHref: string,
  resolver?: ComponentResolver,
): Subcomponent[] {
  const members = [
    ...(membersByParent.get(entry) ?? []).map((item) => ({
      name: item.name,
      href: `${baseHref}/${resolveEntryDestination(item, options.destinations)}.html`,
    })),
    ...unresolvedMemberNames(entry, entries).map((name) => ({ name })),
  ];
  return subcomponents(entry, members, resolver ?? componentResolver(entries, options, baseHref));
}

/** Adds linked components from each provider scope. */
function addProviderComponents(
  options: ComponentOptions,
  add: (entry: CssDocEntry, href: string) => void,
): void {
  for (const [providerId, scope] of options.providers ?? []) {
    addProviderScope(providerId, scope, options, add);
  }
}

/** Adds visible components with safe destinations from a provider. */
function addProviderScope(
  providerId: string,
  scope: ReferenceLookupScope,
  options: ComponentOptions,
  add: (entry: CssDocEntry, href: string) => void,
): void {
  if (!scope.baseHref) return;
  const prefix = scope.baseHref.endsWith("/") ? scope.baseHref : `${scope.baseHref}/`;
  const providerEntries = scope.sources.flatMap((source) => source.index.entries);
  for (const entry of providerEntries) {
    if (!options.includeInternal && entry.visibility === "internal") continue;
    const destination = resolveEntryDestination(entry, options.destinations, { providerId });
    add(entry, `${prefix}${destination}.html`);
  }
}
