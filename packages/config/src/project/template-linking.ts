import { isPortableSourceKey, type CssDocEntry } from "@cssdoc/core";
import { assertRecordIdentities } from "@cssdoc/embedded";
import {
  CssDocIndex,
  resolveTemplateImports,
  withImportedSelectorContextsBySource,
  withTemplateCompositions,
  type ReferenceSource,
  type TemplateImportResolution,
  type TemplateModuleExport,
  type TemplateModuleImport,
  type TemplateLocalComposition,
  type TemplateModuleResolver,
} from "@cssdoc/index";

/** Source index and non-public host evidence, retained together in the parse cache. */
export interface ProjectSource extends ReferenceSource {
  sourceKey: string;
  templateEvidenceAvailable: boolean;
  templates?: {
    imports: readonly TemplateModuleImport[];
    exports: readonly TemplateModuleExport[];
    compositions?: readonly TemplateLocalComposition[];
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
  assertRecordIdentities(
    index.records.map((record) => record.entry),
    entries,
  );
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

/** Groups import outcomes by their source without rescanning the result for each source. */
function resolutionsBySource(
  resolutions: readonly TemplateImportResolution[],
): Map<string, TemplateImportResolution[]> {
  const grouped = new Map<string, TemplateImportResolution[]>();
  for (const resolution of resolutions) {
    const group = grouped.get(resolution.sourceKey) ?? [];
    group.push(resolution);
    grouped.set(resolution.sourceKey, group);
  }
  return grouped;
}

/** Builds the import resolution input, optionally restricting which sources are relinked. */
function templateModules(sources: readonly ProjectSource[], stale?: ReadonlySet<string>) {
  return sources.map(({ sourceKey, templates }) => ({
    sourceKey,
    imports: !stale || stale.has(sourceKey) ? (templates?.imports ?? []) : [],
    exports: templates?.exports ?? [],
  }));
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
  const modules = templateModules(sources, stale);
  const resolutions = resolveTemplateImports(modules, { complete: true, resolveModule });
  const grouped = resolutionsBySource(resolutions);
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

/** Rebuilds the composition graph together so transitive dependencies cannot become stale. */
function linkCompositionSources(
  sources: readonly ProjectSource[],
  resolveModule?: TemplateModuleResolver,
): Map<string, CachedLink> {
  const modules = templateModules(sources);
  const resolutions = resolveTemplateImports(modules, { complete: true, resolveModule });
  const grouped = resolutionsBySource(resolutions);
  const contextSources = sources.map(({ sourceKey, index, templates }) => ({
    sourceKey,
    entries: index.entries,
    compositions: templates?.compositions,
  }));
  const contexts = withImportedSelectorContextsBySource(contextSources, resolutions);
  const compositions = withTemplateCompositions(contextSources, resolutions);
  const next = new Map<string, CachedLink>();
  for (const source of sources) {
    const contextual = contexts.get(source.sourceKey);
    const composed = compositions.get(source.sourceKey);
    if (!contextual || !composed) throw new Error("Missing template composition source.");
    const entries = composed.map((entry, index) => {
      const { selectorContexts } = contextual[index];
      return selectorContexts ? { ...entry, selectorContexts } : entry;
    });
    next.set(source.sourceKey, {
      source,
      resolutions: grouped.get(source.sourceKey) ?? [],
      index: replaceSourceEntries(source.index, entries),
    });
  }
  return next;
}

/** Summarizes the evidence needed to link a complete project in one pass. */
function templateEvidence(sources: readonly ProjectSource[]): {
  linkable: boolean;
  compositions: boolean;
} {
  let importCount = 0;
  let compositions = false;
  for (const source of sources) {
    if (!source.templateEvidenceAvailable || !isPortableSourceKey(source.sourceKey)) {
      return { linkable: false, compositions: false };
    }
    const { templates } = source;
    if (!templates) continue;
    importCount += templates.imports.length;
    compositions ||=
      Boolean(templates.compositions?.length) ||
      templates.imports.some((reference) => reference.context === "statement");
  }
  return { linkable: importCount > 0 || compositions, compositions };
}

/**
 * Reuse links while source identities and their resolved targets remain unchanged.
 * A custom resolver is always rerun because it may depend on external state.
 */
export function createProjectTemplateLinker(
  resolveModule?: TemplateModuleResolver,
): ProjectTemplateLinker & { clear: () => void } {
  let previous = new Map<string, CachedLink>();
  let previousHadCompositions: boolean | undefined;
  const clear = (): void => {
    previous.clear();
    previousHadCompositions = undefined;
  };
  const link: ProjectTemplateLinker & { clear: () => void } = (sources, complete) => {
    const { linkable, compositions } = templateEvidence(sources);
    if (!complete || !linkable) {
      clear();
      return sources.map(({ sourceKey, index }) => ({ sourceKey, index }));
    }

    const cacheable = resolveModule === undefined;
    if (!cacheable || previousHadCompositions !== compositions) clear();
    const stale = staleSources(sources, previous);
    if (stale.size === 0) {
      return linkedSources(sources, previous);
    }
    const next = compositions
      ? linkCompositionSources(sources, resolveModule)
      : linkChangedSources(sources, previous, stale, resolveModule);
    if (cacheable) {
      previous = next;
      previousHadCompositions = compositions;
    }
    return linkedSources(sources, next);
  };
  link.clear = clear;
  return link;
}
