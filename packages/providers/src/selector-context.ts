import type { CssDocIndex, RecordInfo } from "@cssdoc/index";

/** A uniquely resolved selector interpolation and its target source. */
export interface SelectorContextTarget {
  /** Source-local index containing the target. */
  index: CssDocIndex;
  /** Referenced record and its source spans. */
  record: RecordInfo;
}

/**
 * Resolve a selector interpolation at a UTF-16 source offset.
 *
 * Ambiguous contexts and identities are left unresolved rather than selecting an arbitrary record.
 */
export function selectorContextTarget(
  origin: CssDocIndex,
  offset: number,
  sources: readonly CssDocIndex[],
): SelectorContextTarget | undefined {
  const contexts = origin.entries.flatMap((entry) =>
    (entry.selectorContexts ?? []).filter(({ start, end }) => start <= offset && offset < end),
  );
  if (contexts.length !== 1) return undefined;
  const { target } = contexts[0];
  if (target.providerId !== undefined) return undefined;
  const matches = sources.flatMap((index) =>
    index.records
      .filter(
        ({ entry }) =>
          entry.source?.file === target.sourceKey &&
          entry.name === target.name &&
          entry.kind === target.kind,
      )
      .map((record) => ({ index, record })),
  );
  return matches.length === 1 ? matches[0] : undefined;
}
