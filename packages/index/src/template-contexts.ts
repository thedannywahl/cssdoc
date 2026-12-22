import { isPortableSourceKey, type CssDocEntry, type CssSelectorContext } from "@cssdoc/core";

import type { TemplateImportResolution } from "./template-imports.ts";

/** Complete records from one source used to validate selector-context identities. */
export interface TemplateContextSource {
  /** Portable workspace-relative source key. */
  sourceKey: string;
  /** All records from the source, including private records. */
  entries: readonly CssDocEntry[];
}

/** One source with uniquely identifiable record objects. */
interface IndexedContextSource {
  source: TemplateContextSource;
  unique: ReadonlySet<CssDocEntry>;
}

/** Validates sources and indexes unambiguous record identities. */
export function indexContextSources(
  sources: readonly TemplateContextSource[],
): Map<string, IndexedContextSource> {
  const result = new Map<string, IndexedContextSource>();
  for (const source of sources) {
    if (
      !isPortableSourceKey(source.sourceKey) ||
      result.has(source.sourceKey) ||
      source.entries.some((entry) => entry.source?.file !== source.sourceKey)
    ) {
      throw new TypeError(
        "Template context sources require unique keys and matching record provenance.",
      );
    }
    const identities = new Map<string, CssDocEntry[]>();
    for (const entry of source.entries) {
      const key = `${entry.kind}:${entry.name}`;
      const group = identities.get(key) ?? [];
      group.push(entry);
      identities.set(key, group);
    }
    const unique = new Set(
      [...identities.values()].filter((group) => group.length === 1).map(([entry]) => entry),
    );
    result.set(source.sourceKey, { source, unique });
  }
  return result;
}

/** Narrows a resolution to a same-source component selector import. */
function isResolvedSelectorContext(
  resolution: TemplateImportResolution,
  origin: IndexedContextSource,
): resolution is Extract<TemplateImportResolution, { status: "resolved" }> {
  return (
    resolution.status === "resolved" &&
    resolution.sourceKey === origin.source.sourceKey &&
    resolution.reference.context === "selector" &&
    resolution.target.kind === "component"
  );
}

/** Converts one proven selector import to an owning record and context. */
function resolvedContext(
  resolution: TemplateImportResolution,
  origin: IndexedContextSource,
  sources: ReadonlyMap<string, IndexedContextSource>,
): { owner: CssDocEntry; context: CssSelectorContext } | undefined {
  if (!isResolvedSelectorContext(resolution, origin)) return undefined;
  const target = sources.get(resolution.targetSourceKey);
  if (
    !target ||
    !origin.unique.has(resolution.reference.owner) ||
    !target.unique.has(resolution.target.entry)
  ) {
    return undefined;
  }
  const { start, end, owner } = resolution.reference;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start) {
    throw new TypeError("Selector contexts require a nonempty UTF-16 source range.");
  }
  const { entry } = resolution.target;
  return {
    owner,
    context: {
      target: { name: entry.name, kind: entry.kind, sourceKey: target.source.sourceKey },
      start,
      end,
    },
  };
}

/**
 * Attach resolved imported component selectors to their source records.
 *
 * Only references explicitly classified as standalone selectors are used. Unresolved imports,
 * compositions, and ambiguous record identities are omitted. Results retain private records and
 * must be passed through public model projection before publication.
 *
 * @param sourceKey - Source whose records should receive contexts.
 * @param sources - Complete record sets for the importing and target sources.
 * @param resolutions - Authoring-side import outcomes from `resolveTemplateImports`.
 * @returns Source records with imported selector contexts, without mutating input records.
 * @throws If source keys or their record provenance are missing, inconsistent, or duplicated.
 */
export function withImportedSelectorContexts(
  sourceKey: string,
  sources: readonly TemplateContextSource[],
  resolutions: readonly TemplateImportResolution[],
): CssDocEntry[] {
  const entries = withImportedSelectorContextsBySource(
    sources,
    resolutions.filter((resolution) => resolution.sourceKey === sourceKey),
  ).get(sourceKey);
  if (!entries) throw new TypeError("Template context source is missing.");
  return entries;
}

/**
 * Attach imported selector contexts across all supplied sources in one pass.
 *
 * This uses the same visibility and identity rules as `withImportedSelectorContexts`.
 *
 * @param sources - Complete record sets for the importing and target sources.
 * @param resolutions - Authoring-side import outcomes from `resolveTemplateImports`.
 * @returns Source keys and their records with imported selector contexts.
 * @throws If source keys or their record provenance are invalid.
 */
export function withImportedSelectorContextsBySource(
  sources: readonly TemplateContextSource[],
  resolutions: readonly TemplateImportResolution[],
): ReadonlyMap<string, CssDocEntry[]> {
  const byKey = indexContextSources(sources);
  const contexts = new Map<CssDocEntry, CssSelectorContext[]>();
  for (const resolution of resolutions) {
    const origin = byKey.get(resolution.sourceKey);
    if (!origin) continue;
    const resolved = resolvedContext(resolution, origin, byKey);
    if (!resolved) continue;
    const { owner, context } = resolved;
    const previous = contexts.get(owner);
    if (previous) previous.push(context);
    else contexts.set(owner, [context]);
  }
  return new Map(
    sources.map(({ sourceKey, entries }) => [
      sourceKey,
      entries.map((entry) => {
        const added = contexts.get(entry);
        return added
          ? { ...entry, selectorContexts: [...(entry.selectorContexts ?? []), ...added] }
          : entry;
      }),
    ]),
  );
}
