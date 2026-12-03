import { CssDocConfiguration } from "../configuration.ts";
import { markdownCodeRanges } from "../full-grammar.ts";
import {
  fencedProseRanges,
  parseInlineLink,
  scanInlineTagsOutsideCode,
  type InlineTag,
} from "../inline.ts";
import { parseReference, type CssDocReference } from "../reference.ts";

/** One public prose fragment, with private-link labels distinguished from authored prose. */
export type PublicProseFragment =
  | { kind: "prose"; text: string }
  | { kind: "literal"; text: string };

/** Result of projecting links in one prose field. */
export interface PublicProseProjection {
  /** Fragments in order; literal fragments must be rendered as plain text. */
  fragments: PublicProseFragment[];
  /** Whether a reference's visibility couldn't be established. */
  unavailable: boolean;
}

/** Parses a link tag into a structured reference when its target is not a URL. */
function referencedLink(
  text: string,
  tag: InlineTag,
): { reference: CssDocReference; label?: string } | undefined {
  if (tag.tag !== "link") return undefined;
  const link = parseInlineLink(text, tag);
  if (!link.ok || link.target.kind !== "reference") return undefined;
  const parsed = parseReference(link.target.value);
  if (!parsed.ok) return undefined;
  return { reference: parsed.reference, label: link.label };
}

/** Stores a confirmed private link replacement or an unresolved visibility lookup. */
type PrivateLinkProjection =
  | { kind: "private"; start: number; end: number; label: string }
  | { kind: "unavailable" };

/** Resolves one link's visibility and returns a replacement only for private targets. */
function projectLink(
  text: string,
  tag: InlineTag,
  resolveVisibility: (
    reference: CssDocReference,
    start: number,
  ) => "private" | "public" | "unavailable",
): PrivateLinkProjection | undefined {
  const link = referencedLink(text, tag);
  if (!link) return undefined;
  const visibility = resolveVisibility(link.reference, tag.start);
  if (visibility === "unavailable") return { kind: "unavailable" };
  if (visibility !== "private") return undefined;
  return {
    kind: "private",
    start: tag.start,
    end: tag.end,
    label: link.label ?? "reference",
  };
}

/** Appends prose before a private link and its label as a literal fragment. */
function appendPrivateLink(
  text: string,
  link: Extract<PrivateLinkProjection, { kind: "private" }>,
  cursor: number,
  fragments: PublicProseFragment[],
): number {
  if (cursor < link.start) {
    fragments.push({ kind: "prose", text: text.slice(cursor, link.start) });
  }
  fragments.push({ kind: "literal", text: link.label });
  return link.end;
}

/**
 * Replace confirmed private-target links with literal labels without mutating authored prose.
 *
 * This helper doesn't build a lookup or decide visibility. Callers must provide the source
 * context for each prose field and handle unavailable references. Unresolved and malformed links
 * remain authored text; diagnostic settings don't affect the projection.
 *
 * @param text - Authored prose.
 * @param mode - Effective prose mode.
 * @param resolveVisibility - Resolve a structured reference and its UTF-16 start in the original scope.
 * @param configuration - Active inline-tag vocabulary.
 * @returns Public fragments and whether any visibility lookup was unavailable.
 */
export function projectPrivateLinks(
  text: string,
  mode: "plain" | "markdown",
  resolveVisibility: (
    reference: CssDocReference,
    start: number,
  ) => "private" | "public" | "unavailable",
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): PublicProseProjection {
  const protectedRanges =
    mode === "markdown" ? markdownCodeRanges(text, configuration) : fencedProseRanges(text);
  const fragments: PublicProseFragment[] = [];
  let unavailable = false;
  let cursor = 0;
  for (const tag of scanInlineTagsOutsideCode(text, protectedRanges, configuration)) {
    const projection = projectLink(text, tag, resolveVisibility);
    if (!projection) continue;
    if (projection.kind === "unavailable") {
      unavailable = true;
      continue;
    }
    cursor = appendPrivateLink(text, projection, cursor, fragments);
  }
  if (cursor < text.length) fragments.push({ kind: "prose", text: text.slice(cursor) });
  return { fragments, unavailable };
}
