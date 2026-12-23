import type { CssDocEntry, CssPropertyDeclared, CssSelectorContext } from "@cssdoc/core";

import { indexContextSources, type TemplateContextSource } from "./template-contexts.ts";
import type { TemplateImportResolution, TemplateLocalComposition } from "./template-imports.ts";

/** Source records and same-file composition evidence. */
export interface TemplateCompositionSource extends TemplateContextSource {
  /** References between uniquely owned templates in this source. */
  compositions?: readonly TemplateLocalComposition[];
}

/** A proven composition edge between uniquely identified records. */
interface CompositionEdge {
  owner: CssDocEntry;
  ownerSourceKey: string;
  target: CssDocEntry;
  targetSourceKey: string;
  start: number;
  end: number;
}

/** Selects valid same-file and imported composition edges. */
function compositionEdges(
  sources: readonly TemplateCompositionSource[],
  resolutions: readonly TemplateImportResolution[],
): CompositionEdge[] {
  const indexed = indexContextSources(sources);
  const edges: CompositionEdge[] = [];
  for (const source of sources) {
    for (const reference of source.compositions ?? []) {
      edges.push({
        ...reference,
        ownerSourceKey: source.sourceKey,
        targetSourceKey: source.sourceKey,
      });
    }
  }
  for (const resolution of resolutions) {
    if (
      resolution.status !== "resolved" ||
      resolution.reference.context !== "statement" ||
      resolution.target.kind !== "composition"
    ) {
      continue;
    }
    edges.push({
      ...resolution.reference,
      ownerSourceKey: resolution.sourceKey,
      target: resolution.target.entry,
      targetSourceKey: resolution.targetSourceKey,
    });
  }
  return edges.filter((edge) => {
    const origin = indexed.get(edge.ownerSourceKey);
    const target = indexed.get(edge.targetSourceKey);
    if (!origin?.unique.has(edge.owner) || !target?.unique.has(edge.target)) return false;
    if (
      !Number.isSafeInteger(edge.start) ||
      !Number.isSafeInteger(edge.end) ||
      edge.start < 0 ||
      edge.end <= edge.start
    ) {
      throw new TypeError("Composition references require a nonempty UTF-16 source range.");
    }
    return true;
  });
}

/** Copies a property with its full composition chain and description provenance. */
function composedProperty(
  property: CssPropertyDeclared,
  edge: CompositionEdge,
): CssPropertyDeclared {
  const origin: CssSelectorContext["target"] = {
    name: edge.target.name,
    kind: edge.target.kind,
    sourceKey: edge.targetSourceKey,
  };
  return {
    ...property,
    composedFrom: [origin, ...(property.composedFrom ?? [])],
    ...(property.description && !property.inheritedDescription
      ? { inheritedDescription: { name: origin.name, file: origin.sourceKey } }
      : {}),
  };
}

/** Collects one property unless different composition targets provide it. */
function addCompositionCandidate(
  candidates: Map<string, { originKey: string; property: CssPropertyDeclared } | null>,
  edge: CompositionEdge,
  property: CssPropertyDeclared,
): void {
  const previous = candidates.get(property.name);
  const origin = property.composedFrom?.at(-1);
  const originKey = origin
    ? `${origin.sourceKey ?? ""}\u0000${origin.kind}\u0000${origin.name}`
    : `${edge.targetSourceKey}\u0000${edge.target.kind}\u0000${edge.target.name}`;
  if (previous === null || (previous && previous.originKey !== originKey)) {
    candidates.set(property.name, null);
  } else if (!previous) {
    candidates.set(property.name, {
      originKey,
      property: composedProperty(property, edge),
    });
  }
}

/** Merges unambiguous composed properties, preserving locally declared properties. */
function mergeCompositionProperties(
  entry: CssDocEntry,
  targets: ReadonlyArray<{ edge: CompositionEdge; entry: CssDocEntry }>,
): CssDocEntry {
  const own = new Set(entry.cssPropertiesDeclared.map(({ name }) => name));
  const candidates = new Map<string, { originKey: string; property: CssPropertyDeclared } | null>();
  for (const { edge, entry: target } of targets) {
    for (const property of target.cssPropertiesDeclared) {
      if (own.has(property.name)) continue;
      addCompositionCandidate(candidates, edge, property);
    }
  }
  const added = [...candidates.values()].flatMap((candidate) =>
    candidate ? [candidate.property] : [],
  );
  if (added.length === 0) return entry;
  return {
    ...entry,
    cssPropertiesDeclared: [...entry.cssPropertiesDeclared, ...added].toSorted((a, b) =>
      a.name.localeCompare(b.name),
    ),
  };
}

/**
 * Apply documented local and imported compositions to project records.
 *
 * Conflicting composed properties and cyclic composition chains remain unresolved. The returned
 * authoring records retain private origins and require public projection before serialization.
 *
 * @param sources - Complete source records and same-file composition evidence.
 * @param resolutions - Imported template resolutions from the same source records.
 * @returns Records grouped by source key, with unambiguous composed properties attached.
 * @throws If source identities or composition ranges are invalid.
 */
export function withTemplateCompositions(
  sources: readonly TemplateCompositionSource[],
  resolutions: readonly TemplateImportResolution[],
): ReadonlyMap<string, CssDocEntry[]> {
  const edges = new Map<CssDocEntry, CompositionEdge[]>();
  for (const edge of compositionEdges(sources, resolutions)) {
    const group = edges.get(edge.owner) ?? [];
    group.push(edge);
    edges.set(edge.owner, group);
  }
  const visiting = new Set<CssDocEntry>();
  const resolved = new Map<CssDocEntry, CssDocEntry | undefined>();
  const cyclic = new Set<CssDocEntry>();
  let depth = 0;
  const visit = (entry: CssDocEntry): CssDocEntry | undefined => {
    if (resolved.has(entry)) return resolved.get(entry);
    if (visiting.has(entry)) {
      cyclic.add(entry);
      return undefined;
    }
    if (depth >= 1000) return entry;
    depth++;
    visiting.add(entry);
    const targets = (edges.get(entry) ?? []).map((edge) => {
      const target = visit(edge.target);
      if (target === undefined) cyclic.add(entry);
      return { edge, entry: target };
    });
    visiting.delete(entry);
    depth--;
    const result = mergeCompositionProperties(
      entry,
      targets.flatMap(({ edge, entry: target }) =>
        target && !cyclic.has(entry) && !cyclic.has(target) ? [{ edge, entry: target }] : [],
      ),
    );
    resolved.set(entry, result);
    return result;
  };
  return new Map(
    sources.map(({ sourceKey, entries }) => [
      sourceKey,
      entries.map((entry) => visit(entry) ?? entry),
    ]),
  );
}
