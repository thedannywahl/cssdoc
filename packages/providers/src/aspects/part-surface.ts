import type { CssPart, CssState } from "@cssdoc/core/lite";
import {
  partModifierMemberKey,
  partPseudoMemberKey,
  partStateMemberKey,
  resolveRecordReference,
  type RecordInfo,
  type ReferenceLookup,
  type SourceSpan,
} from "@cssdoc/index";

import type { Diagnostic } from "../types.ts";
import { scaffoldDocLine, warn } from "./diagnostics.ts";
import type { AuthoredRecordTag } from "./surface.ts";

/** Resolves the record containing an authored part surface. */
export function partSurfaceRecord(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
  name: "pseudo" | "cssstate",
): { record: RecordInfo } | { diagnostic: Diagnostic } | undefined {
  const record = resolveRecordReference(
    { scope: { kind: "workspace" }, name: info.entry.name },
    lookup,
  );
  if (record.status === "ambiguous") {
    return {
      diagnostic: warn({
        aspect: "record",
        rule: "ambiguous-reference",
        tag: name,
        message: `Record "${info.entry.name}" is ambiguous in the CSS index.`,
        record: info.entry.name,
        span: tag.span ?? info.docCommentSpan ?? info.span,
      }),
    };
  }
  return record.status === "resolved" ? { record: record.candidate.record } : undefined;
}

/** Checks whether an authored surface has private prose. */
export function hasPrivateSurfaceProse(tag: AuthoredRecordTag | undefined): boolean {
  if (!tag?.hasDivider || !tag.prose?.text.trim()) return false;
  return tag.headerMetadata.some(
    (metadata) =>
      metadata.tag === "private" && metadata.closed && metadata.nameEnd === metadata.end - 1,
  );
}

/** A discovered part-owned selector surface. */
type PartSurface =
  | { part: CssPart; pseudo: NonNullable<CssPart["pseudoElements"]>[number]; selector: string }
  | { part: CssPart; state: CssState; selector: string }
  | { part: CssPart; modifier: NonNullable<CssPart["modifiers"]>[number]; selector: string };

/** Selects a part surface's model item and owner-aware source key. */
function partSurfaceDetails(surface: PartSurface) {
  const { part } = surface;
  if ("pseudo" in surface) {
    return { item: surface.pseudo, member: partPseudoMemberKey(part, surface.pseudo) };
  }
  if ("state" in surface) {
    return { item: surface.state, member: partStateMemberKey(part, surface.state) };
  }
  return { item: surface.modifier, member: partModifierMemberKey(part, surface.modifier) };
}

/** Diagnostic label for each part surface tag. */
const PART_SURFACE_LABELS = {
  pseudo: "Pseudo-element",
  cssstate: "CSS state",
  modifier: "Modifier",
};

/** Reports undocumented owned surfaces with source-backed scaffolds. */
export function undocumentedPartSurfaces<T extends PartSurface>(
  info: RecordInfo,
  tag: "pseudo" | "cssstate" | "modifier",
  surfaces: T[],
  isPrivate: (surface: T) => boolean,
): Diagnostic[] {
  return surfaces.flatMap((surface) => {
    const { selector } = surface;
    const { item, member } = partSurfaceDetails(surface);
    const span: SourceSpan | undefined = member ? info.memberSpans.get(member) : undefined;
    if (
      !span ||
      item.description?.trim() ||
      ("modifier" in surface && (surface.modifier.deprecated || surface.modifier.alias)) ||
      isPrivate(surface)
    ) {
      return [];
    }
    const label = PART_SURFACE_LABELS[tag];
    return [
      warn({
        aspect: tag === "modifier" ? "modifier" : "record",
        rule: "undocumented-surface",
        tag,
        message: `${label} "${selector}" of "${info.entry.name}" has no @${tag} description.`,
        record: info.entry.name,
        span,
        fix: scaffoldDocLine(info.docCommentSpan, `@${tag} ${selector} — TODO.`),
      }),
    ];
  });
}
