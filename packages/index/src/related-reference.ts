import type { CssDocEntry, CssDocProseLink, CssDocReference, CssRelated } from "@cssdoc/core";

import { indexFromEntries } from "./index-model.ts";
import type { PublicProseContext } from "./public-model.ts";
import {
  resolveRecordReference,
  type ReferenceCandidate,
  type ReferenceLookup,
} from "./reference.ts";

/** Preserves source and provider provenance for a resolved related record. */
function relatedScope(
  candidate: ReferenceCandidate,
  origin: CssRelated["inheritedFrom"],
): CssDocReference["scope"] {
  const sourceKey = candidate.sourceKey ?? candidate.record.entry.source?.file;
  if (origin?.providerId) {
    return { kind: "provider", providerId: origin.providerId, ...(sourceKey ? { sourceKey } : {}) };
  }
  return sourceKey ? { kind: "source", sourceKey } : { kind: "workspace" };
}

/** Creates a source-aware resolver for related record links. */
export function relatedReferenceResolver(
  entries: readonly CssDocEntry[],
  lookupFor?: (context: PublicProseContext) => ReferenceLookup,
): (entry: CssDocEntry, related: CssRelated, index: number) => CssDocProseLink | undefined {
  const fallback = indexFromEntries([...entries]);
  return (entry, related, index) => {
    const origin = related.inheritedFrom;
    const lookup = lookupFor?.({
      entry,
      path: `related[${index}]`,
      inheritedFrom: origin?.name,
      inheritedFromFile: origin?.file,
      ...(origin?.providerId ? { inheritedFromProvider: origin.providerId } : {}),
    }) ?? { workspace: { complete: true, sources: [{ index: fallback }] } };
    const result = resolveRecordReference(
      { scope: { kind: "workspace" }, name: related.name },
      lookup,
    );
    if (result.status !== "resolved") return undefined;
    const { candidate } = result;
    return {
      start: 0,
      end: 0,
      label: related.name,
      status: "resolved",
      target: {
        scope: relatedScope(candidate, origin),
        name: related.name,
        kind: candidate.record.entry.kind,
      },
    };
  };
}
