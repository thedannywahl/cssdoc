import type { CssDocEntry, DocCommentProse } from "@cssdoc/core";

/** Selects matching text and, when specified, its complete author identity. */
export function matchingProseBodies(
  entry: CssDocEntry,
  text: string,
  origin?: CssDocEntry["inheritedFrom"] | null,
): DocCommentProse[] {
  return (
    entry.prose?.filter((body) => {
      if (body.text !== text) return false;
      if (origin === undefined) return true;
      if (origin === null) return !body.inheritedFrom;
      const source = body.inheritedFrom;
      return (
        source?.name === origin.name &&
        source.file === origin.file &&
        source.providerId === origin.providerId
      );
    }) ?? []
  );
}
