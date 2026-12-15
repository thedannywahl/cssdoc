import { isPortableSourceKey, type CssDocEntry } from "@cssdoc/core";
import {
  CssDocIndex,
  resolveTemplateImports,
  withImportedSelectorContextsBySource,
  type ReferenceSource,
  type TemplateImportResolution,
  type TemplateModuleExport,
  type TemplateModuleImport,
  type TemplateModuleResolver,
} from "@cssdoc/index";

/** Maximum number of sources retained by each project source cache. */
export const PROJECT_SOURCE_CACHE_LIMIT = 256;

/** Source index and non-public host evidence, retained together in the parse cache. */
export interface ProjectSource extends ReferenceSource {
  sourceKey: string;
  templateEvidenceAvailable: boolean;
  templates?: {
    imports: readonly TemplateModuleImport[];
    exports: readonly TemplateModuleExport[];
  };
}

/** Links project sources before inheritance and public projection. */
export type ProjectTemplateLinker = (
  sources: readonly ProjectSource[],
  complete: boolean,
) => ReferenceSource[];

/** Rebuilds an index after verifying that host analysis preserved record identity and order. */
export function replaceSourceEntries(
  index: CssDocIndex,
  entries: readonly CssDocEntry[],
): CssDocIndex {
  if (
    entries.length !== index.records.length ||
    entries.some((entry, position) => {
      const original = index.records[position].entry;
      return (
        entry.name !== original.name ||
        entry.kind !== original.kind ||
        entry.source?.file !== original.source?.file ||
        entry.source?.line !== original.source?.line ||
        entry.source?.column !== original.source?.column
      );
    })
  ) {
    throw new TypeError("Host selector analysis must preserve record identities and order.");
  }
  return new CssDocIndex(
    index.records.map((record, position) => ({ ...record, entry: entries[position] })),
    index.file,
    index.matcher,
    index.customPropertyValues,
    index.globalPrecedence,
    [...index.releaseStages],
  );
}

/** Source facts and resolutions held privately by one project loader. */
interface CachedLink {
  source: ProjectSource;
  resolutions: readonly TemplateImportResolution[];
  index: CssDocIndex;
}

/** Return the linked indexes for the current source order. */
function linkedSources(
  sources: readonly ProjectSource[],
  links: ReadonlyMap<string, CachedLink>,
): ReferenceSource[] {
  return sources.map(({ sourceKey }) => {
    const cached = links.get(sourceKey);
    if (!cached) throw new Error(`Missing linked template source "${sourceKey}".`);
    return { sourceKey, index: cached.index };
  });
}

/** Find changed sources and importers whose targets or availability may have changed. */
function staleSources(
  sources: readonly ProjectSource[],
  previous: ReadonlyMap<string, CachedLink>,
): Set<string> {
  const changed = new Set(
    sources
      .filter((source) => previous.get(source.sourceKey)?.source !== source)
      .map((source) => source.sourceKey),
  );
  const keysChanged =
    previous.size !== sources.length || sources.some((source) => !previous.has(source.sourceKey));
  return new Set(
    sources
      .filter((source) => {
        const cached = previous.get(source.sourceKey);
        return (
          keysChanged ||
          !cached ||
          changed.has(source.sourceKey) ||
          cached.resolutions.some((resolution) =>
            resolution.status === "resolved"
              ? changed.has(resolution.targetSourceKey)
              : changed.size > 0,
          )
        );
      })
      .map((source) => source.sourceKey),
  );
}

/** Attach contexts using only the sources referenced by this batch of resolutions. */
function changedContexts(
  sources: readonly ProjectSource[],
  resolutions: readonly TemplateImportResolution[],
): ReadonlyMap<string, CssDocEntry[]> {
  const contextKeys = new Set<string>();
  for (const resolution of resolutions) {
    if (resolution.status === "resolved") {
      contextKeys.add(resolution.sourceKey);
      contextKeys.add(resolution.targetSourceKey);
    }
  }
  return withImportedSelectorContextsBySource(
    sources
      .filter(({ sourceKey }) => contextKeys.has(sourceKey))
      .map(({ sourceKey, index }) => ({ sourceKey, entries: index.entries })),
    resolutions,
  );
}

/** Resolve stale importers and retain the linked indexes of unaffected sources. */
function linkChangedSources(
  sources: readonly ProjectSource[],
  previous: ReadonlyMap<string, CachedLink>,
  stale: ReadonlySet<string>,
  resolveModule?: TemplateModuleResolver,
): Map<string, CachedLink> {
  const modules = sources.map(({ sourceKey, templates }) => ({
    sourceKey,
    imports: stale.has(sourceKey) ? (templates?.imports ?? []) : [],
    exports: templates?.exports ?? [],
  }));
  const resolutions = resolveTemplateImports(modules, { complete: true, resolveModule });
  const grouped = new Map<string, TemplateImportResolution[]>();
  for (const resolution of resolutions) {
    const group = grouped.get(resolution.sourceKey) ?? [];
    group.push(resolution);
    grouped.set(resolution.sourceKey, group);
  }
  const linkedEntries = changedContexts(sources, resolutions);
  const next = new Map<string, CachedLink>();
  for (const source of sources) {
    const { sourceKey, index } = source;
    const cached = previous.get(sourceKey);
    if (!stale.has(sourceKey) && cached) {
      next.set(sourceKey, cached);
      continue;
    }
    const entries = linkedEntries.get(sourceKey);
    next.set(sourceKey, {
      source,
      resolutions: grouped.get(sourceKey) ?? [],
      index: entries ? replaceSourceEntries(index, entries) : index,
    });
  }
  return next;
}

/**
 * Reuse links while source identities and their resolved targets remain unchanged.
 * A custom resolver is always rerun because it may depend on external state.
 */
export function createProjectTemplateLinker(
  resolveModule?: TemplateModuleResolver,
): ProjectTemplateLinker & { clear: () => void } {
  let previous = new Map<string, CachedLink>();
  const clear = (): void => {
    previous.clear();
  };
  const link: ProjectTemplateLinker & { clear: () => void } = (sources, complete) => {
    if (
      !complete ||
      sources.some(
        (source) => !source.templateEvidenceAvailable || !isPortableSourceKey(source.sourceKey),
      ) ||
      sources.every((source) => !source.templates?.imports.length)
    ) {
      clear();
      return sources.map(({ sourceKey, index }) => ({ sourceKey, index }));
    }

    const cacheable = resolveModule === undefined && sources.length <= PROJECT_SOURCE_CACHE_LIMIT;
    if (!cacheable) clear();
    const stale = staleSources(sources, previous);
    if (stale.size === 0) {
      return linkedSources(sources, previous);
    }
    const next = linkChangedSources(sources, previous, stale, resolveModule);
    if (cacheable) previous = next;
    return linkedSources(sources, next);
  };
  link.clear = clear;
  return link;
}
