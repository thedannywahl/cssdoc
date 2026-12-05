import { literalMarkdownText, type CssDocEntry, type CssRelated } from "@cssdoc/core";
import {
  markdownReference,
  relatedReferenceResolver,
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceRenderContext,
} from "@cssdoc/index";

/** Resolves related records in the source that authored the relationship. */
export function relatedResolver(
  entries: readonly CssDocEntry[],
  references: ReferenceRenderContext,
  lookupFor?: (context: PublicProseContext) => ReferenceLookup,
): (entry: CssDocEntry, related: CssRelated, index: number) => string {
  const resolve = relatedReferenceResolver(entries, lookupFor);
  return (entry, related, index) => {
    const link = resolve(entry, related, index);
    return link ? markdownReference(link, references) : literalMarkdownText(related.name);
  };
}
