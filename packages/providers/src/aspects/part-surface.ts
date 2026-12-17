import type { CssPart, CssState } from "@cssdoc/core/lite";
import {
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

/** A discovered part-owned pseudo-element or state. */
type PartSurface =
  | { part: CssPart; pseudo: NonNullable<CssPart["pseudoElements"]>[number]; selector: string }
  | { part: CssPart; state: CssState; selector: string };

/** Reports undocumented owned surfaces with source-backed scaffolds. */
export function undocumentedPartSurfaces<T extends PartSurface>(
  info: RecordInfo,
  tag: "pseudo" | "cssstate",
  surfaces: T[],
  isPrivate: (surface: T) => boolean,
): Diagnostic[] {
  return surfaces.flatMap((surface) => {
    const { part, selector } = surface;
    const item = "pseudo" in surface ? surface.pseudo : surface.state;
    const member =
      "pseudo" in surface
        ? partPseudoMemberKey(part, surface.pseudo)
        : partStateMemberKey(part, surface.state);
    const span: SourceSpan | undefined = member ? info.memberSpans.get(member) : undefined;
    if (!span || item.description?.trim() || isPrivate(surface)) return [];
    const label = tag === "pseudo" ? "Pseudo-element" : "CSS state";
    return [
      warn({
        aspect: "record",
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
