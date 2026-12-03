import {
  literalMarkdownText,
  type CssDocEntry,
  type CssRelated,
  type CssDocReference,
} from "@cssdoc/core";
import {
  indexFromEntries,
  markdownReference,
  resolveRecordReference,
  type PublicProseContext,
  type ReferenceCandidate,
  type ReferenceLookup,
  type ReferenceRenderContext,
} from "@cssdoc/index";

/** Retains source and provider provenance for the rendered destination. */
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

/** Resolves related records in the source that authored the relationship. */
export function relatedResolver(
  entries: readonly CssDocEntry[],
  references: ReferenceRenderContext,
  lookupFor?: (context: PublicProseContext) => ReferenceLookup,
): (entry: CssDocEntry, related: CssRelated, index: number) => string {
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
    if (result.status !== "resolved") return literalMarkdownText(related.name);
    const { candidate } = result;
    return markdownReference(
      {
        start: 0,
        end: 0,
        label: related.name,
        status: "resolved",
        target: {
          scope: relatedScope(candidate, origin),
          name: related.name,
          kind: candidate.record.entry.kind,
        },
      },
      references,
    );
  };
}
