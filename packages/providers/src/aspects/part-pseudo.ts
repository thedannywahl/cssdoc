import { isCssIdentifier, parsePartPseudoArg, type CssPart } from "@cssdoc/core/lite";
import { identifierKey, resolvePartPseudoSubject } from "@cssdoc/core/selectors";
import {
  partPseudoMemberKey,
  resolveRecordReference,
  type RecordInfo,
  type ReferenceLookup,
} from "@cssdoc/index";
import { ident } from "css-tree";

import { headerArgumentWithoutMetadata } from "../diagnostics/grammar.ts";
import type { Diagnostic } from "../types.ts";
import { scaffoldDocLine, warn } from "./diagnostics.ts";
import type { AuthoredRecordTag } from "./surface.ts";

/** A CSS-backed pseudo-element on a part. */
type CssPseudoElement = NonNullable<CssPart["pseudoElements"]>[number];

/** Reads a valid documentation alias from an authored pseudo header. */
function pseudoAlias(tag: AuthoredRecordTag): string | undefined {
  const metadata = tag.headerMetadata.find((item) => item.tag === "as" && item.closed);
  if (!metadata) return undefined;
  const alias = tag.headerText.slice(metadata.nameEnd, metadata.end - 1).trim();
  return isCssIdentifier(alias) ? alias : undefined;
}

/** Finds each pseudo's final authored documentation name. */
function authoredPseudoNames(info: RecordInfo, part: CssPart): Map<CssPseudoElement, string> {
  const names = new Map<CssPseudoElement, string>();
  for (const other of info.authoredDocTags ?? []) {
    const resolved = authoredPseudoName(info, other);
    if (resolved?.part === part) names.set(resolved.pseudo, resolved.name);
  }
  return names;
}

/** Resolves one authored pseudo name to its CSS-backed owner and surface. */
function authoredPseudoName(info: RecordInfo, tag: AuthoredRecordTag) {
  if (tag.canonicalName !== "pseudo" || !tag.known || !tag.enabled) return undefined;
  const parsed = parsePartPseudoArg(headerArgumentWithoutMetadata(tag));
  if (!parsed) return undefined;
  const found = resolvePartPseudoSubject(info.entry.parts, parsed.owner, parsed.pseudo);
  return found.status === "resolved"
    ? { part: found.part, pseudo: found.pseudo, name: pseudoAlias(tag) ?? parsed.pseudo }
    : undefined;
}

/** Whether the effective alias is also claimed by another pseudo on this part. */
function aliasConflict(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  resolution: Extract<ReturnType<typeof resolvePartPseudoSubject>, { status: "resolved" }>,
): boolean {
  const alias = pseudoAlias(tag);
  if (!alias) return false;
  const names = authoredPseudoNames(info, resolution.part);
  const key = JSON.stringify(identifierKey(alias, false, false));
  if (JSON.stringify(identifierKey(names.get(resolution.pseudo) ?? "", false, false)) !== key) {
    return false;
  }
  return (resolution.part.pseudoElements ?? []).some((pseudo) => {
    if (pseudo === resolution.pseudo) return false;
    const name = names.get(pseudo) ?? pseudo.name;
    return JSON.stringify(identifierKey(name, false, false)) === key;
  });
}

/** Reports missing or ambiguous CSS-backed part pseudo-element annotations. */
export function authoredPartPseudoDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
): Diagnostic | undefined {
  const subject = headerArgumentWithoutMetadata(tag);
  const parsed = parsePartPseudoArg(subject);
  if (!parsed) return undefined;
  const record = resolveRecordReference(
    { scope: { kind: "workspace" }, name: info.entry.name },
    lookup,
  );
  const span = tag.span ?? info.docCommentSpan ?? info.span;
  if (record.status === "ambiguous") {
    return warn({
      aspect: "record",
      rule: "ambiguous-reference",
      tag: "pseudo",
      message: `Record "${info.entry.name}" is ambiguous in the CSS index.`,
      record: info.entry.name,
      span,
    });
  }

  if (record.status !== "resolved") return undefined;
  const resolution = resolvePartPseudoSubject(
    record.candidate.record.entry.parts,
    parsed.owner,
    parsed.pseudo,
  );
  if (resolution.status === "resolved" && !aliasConflict(info, tag, resolution)) return undefined;
  const ambiguous = resolution.status === "ambiguous" || resolution.status === "resolved";
  const rule = ambiguous ? "ambiguous-surface" : "surface-not-found";
  return warn({
    aspect: "record",
    rule,
    tag: "pseudo",
    message: ambiguous
      ? `Documented pseudo-element "${subject}" matches multiple part surfaces.`
      : `Documented pseudo-element "${subject}" of "${info.entry.name}" has no matching CSS selector.`,
    record: info.entry.name,
    span,
  });
}

/** Whether the effective authored description for this part pseudo is private. */
function hasPrivateDescription(info: RecordInfo, part: CssPart, pseudo: CssPseudoElement): boolean {
  const tag = info.authoredDocTags?.findLast((item) => {
    const resolved = authoredPseudoName(info, item);
    return resolved?.part === part && resolved.pseudo === pseudo;
  });
  if (!tag?.hasDivider || !tag.prose?.text.trim()) return false;
  return tag.headerMetadata.some(
    (metadata) =>
      metadata.tag === "private" && metadata.closed && metadata.nameEnd === metadata.end - 1,
  );
}

/** Reports CSS-backed part pseudo-elements without descriptions and offers a scaffold. */
export function undocumentedPartPseudoDiagnostics(info: RecordInfo): Diagnostic[] {
  return info.entry.parts.flatMap((part) =>
    (part.pseudoElements ?? []).flatMap((pseudo) => {
      const key = partPseudoMemberKey(part, pseudo);
      const span = key === undefined ? undefined : info.memberSpans.get(key);
      if (!span || pseudo.description?.trim() || hasPrivateDescription(info, part, pseudo)) {
        return [];
      }
      const owner = part.selector ?? `.${ident.encode(part.name)}`;
      const selector = pseudo.selector ?? `::${ident.encode(pseudo.name)}`;
      const subject = `${owner}${selector}`;
      return [
        warn({
          aspect: "record",
          rule: "undocumented-surface",
          tag: "pseudo",
          message: `Pseudo-element "${subject}" of "${info.entry.name}" has no @pseudo description.`,
          record: info.entry.name,
          span,
          fix: scaffoldDocLine(info.docCommentSpan, `@pseudo ${subject} — TODO.`),
        }),
      ];
    }),
  );
}
