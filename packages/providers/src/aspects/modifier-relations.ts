import { splitModifierArg, splitPartArg, structureSelectorOccurrences } from "@cssdoc/core";
import {
  explicitModifierTarget,
  matchSelectorSubject,
  modifiersMatchingSelector,
} from "@cssdoc/core/selectors";
import { normalizeSelectorMemberSubject, type CssDocIndex, type RecordInfo } from "@cssdoc/index";

import { isEnabledAuthoredTag } from "../diagnostics/grammar.ts";
import type { Diagnostic } from "../types.ts";
import { warn } from "./diagnostics.ts";
import { modifierTargetSelector } from "./modifier.ts";
import { structureGroups } from "./structure.ts";
import type { AuthoredRecordTag } from "./surface.ts";

/** Lists root and part modifiers without discarding owner collisions. */
function recordModifiers(info: RecordInfo): RecordInfo["entry"]["modifiers"] {
  return [...info.entry.modifiers, ...info.entry.parts.flatMap((part) => part.modifiers ?? [])];
}

/** Validates CSS-backed endpoints of authored modifier relationships. */
export function modifierRelationshipDiagnostics(
  info: RecordInfo,
  index: CssDocIndex,
): Diagnostic[] {
  if (!info.selectorText.trim()) return [];
  const authored = (info.authoredDocTags ?? []).flatMap((tag) => {
    if (!isEnabledAuthoredTag(tag, "modifier")) return [];
    return tag.headerMetadata.flatMap((metadata) =>
      modifierRelationshipDiagnostic(info, index, tag, metadata),
    );
  });
  return [...authored, ...cssModifierRelationshipDiagnostics(info, index)];
}

/** Builds a documentation-name claim only when its selector is CSS-backed. */
function surfaceNameClaim(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
):
  | { kind: "modifier" | "part" | "wrapper"; name: string; key: string; tag: AuthoredRecordTag }
  | undefined {
  const kind = tag.canonicalName;
  if (
    !tag.known ||
    !tag.enabled ||
    (kind !== "modifier" && kind !== "part" && kind !== "wrapper")
  ) {
    return undefined;
  }
  return surfaceNameClaimResolved(info, index, tag, kind);
}

/** Resolves one known surface-name claim after tag-kind validation. */
function surfaceNameClaimResolved(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  kind: "modifier" | "part" | "wrapper",
):
  | { kind: "modifier" | "part" | "wrapper"; name: string; key: string; tag: AuthoredRecordTag }
  | undefined {
  const parsed = kind === "modifier" ? splitModifierArg(tag.argument) : splitPartArg(tag.argument);
  const selector =
    kind === "modifier" ? modifierTargetSelector(index, parsed.selector) : parsed.selector;
  const key = normalizeSelectorMemberSubject(selector, kind);
  if (
    key.status !== "valid" ||
    !info.selectorSources ||
    matchSelectorSubject(selector, info.selectorSources, kind) !== "found"
  ) {
    return undefined;
  }
  const name = kind === "modifier" ? index.matcher.normalizeMember(parsed.name) : parsed.name;
  return { kind, name, key: key.key, tag };
}

/** Reports CSS-backed selector annotations that assign one name to different surfaces. */
export function surfaceNameCollisionDiagnostics(
  info: RecordInfo,
  index: CssDocIndex,
): Diagnostic[] {
  const claims = (info.authoredDocTags ?? []).flatMap((tag) => {
    const claim = surfaceNameClaim(info, index, tag);
    return claim ? [claim] : [];
  });
  return claims.flatMap((claim) => {
    const otherClaim = claims.some(
      (other) => other.kind === claim.kind && other.name === claim.name && other.key !== claim.key,
    );
    const surfaces =
      claim.kind === "modifier"
        ? info.entry.modifiers.map((item) => ({
            name: index.matcher.normalizeMember(item.name),
            selector: item.selector ?? index.matcher.selectorFor(item.name),
          }))
        : claim.kind === "part"
          ? info.entry.parts.map((item) => ({
              name: item.name,
              selector: item.selector ?? `.${item.name}`,
            }))
          : structureSelectorOccurrences(structureGroups(info).flat());
    const otherSurface = surfaces.some((surface) => {
      if (surface.name !== claim.name) return false;
      if (
        claim.kind === "wrapper" &&
        (!info.selectorSources ||
          matchSelectorSubject(surface.selector, info.selectorSources, "wrapper") !== "found")
      ) {
        return false;
      }
      const key = normalizeSelectorMemberSubject(surface.selector, claim.kind);
      return key.status === "valid" && key.key !== claim.key;
    });
    if (!otherClaim && !otherSurface) return [];
    return [
      warn({
        aspect: claim.kind === "wrapper" ? "record" : claim.kind,
        rule: "ambiguous-surface",
        tag: claim.kind,
        message: `The documentation name "${claim.name}" identifies multiple ${claim.kind} selectors.`,
        record: info.entry.name,
        span: claim.tag.span ?? info.docCommentSpan ?? info.span,
      }),
    ];
  });
}

/** Validates replacement targets supplied by inline CSS deprecation comments. */
function cssModifierRelationshipDiagnostics(info: RecordInfo, index: CssDocIndex): Diagnostic[] {
  return recordModifiers(info).flatMap((modifier) => {
    const { deprecated } = modifier;
    if (deprecated?.canonicalSource !== "css" || !deprecated.target || !deprecated.targetSpan) {
      return [];
    }
    const rule = modifierTargetRule(info, index, deprecated.target);
    if (!rule) return [];
    return [
      warn({
        aspect: "modifier",
        rule,
        tag: "modifier",
        message: `CSS replacement "${deprecated.target}" cannot be uniquely resolved in this record.`,
        record: info.entry.name,
        span: deprecated.targetSpan,
      }),
    ];
  });
}

/** Validates one explicit alias or replacement endpoint. */
function modifierRelationshipDiagnostic(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  metadata: AuthoredRecordTag["headerMetadata"][number],
): Diagnostic[] {
  if (!isRelationshipMetadata(tag, metadata)) return [];
  const target = tag.headerText.slice(metadata.nameEnd, metadata.end - 1).trim();
  if (!target) return [];
  const endpoint = modifierEndpointDiagnostic(info, index, tag, metadata.tag, target);
  const selfReference =
    metadata.tag === "alias" ? modifierSelfAliasDiagnostic(info, index, tag, target) : undefined;
  const conflict =
    metadata.tag === "replacement"
      ? modifierReplacementConflict(info, index, tag, target)
      : undefined;
  return [endpoint, conflict, selfReference].filter(
    (diagnostic): diagnostic is Diagnostic => diagnostic !== undefined,
  );
}

/** Reports an invalid, missing, or ambiguous authored relationship endpoint. */
function modifierEndpointDiagnostic(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  kind: string,
  target: string,
): Diagnostic | undefined {
  const rule = modifierTargetRule(info, index, target);
  if (!rule) return undefined;
  const details = {
    "surface-not-found": "not defined in this record",
    "ambiguous-surface": "ambiguous",
    "invalid-surface-subject": "invalid",
  };
  return warn({
    aspect: "modifier",
    rule,
    tag: "modifier",
    message: `Modifier {@${kind}} target "${target}" is ${details[rule]}.`,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

/** An alias must name a different modifier from its source. */
function modifierSelfAliasDiagnostic(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  target: string,
): Diagnostic | undefined {
  const source = modifierTargetSelector(index, splitModifierArg(tag.argument).selector);
  const destination = modifierTargetSelector(index, target);
  if (sameModifierSelector(source, destination) !== true) return undefined;
  return warn({
    aspect: "modifier",
    rule: "relationship-conflict",
    tag: "modifier",
    message: `Modifier alias "${target}" must reference a different modifier.`,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

/** Reports an authored replacement that disagrees with CSS-owned deprecation metadata. */
function modifierReplacementConflict(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  target: string,
): Diagnostic | undefined {
  const replacement = cssReplacementFor(info, index, tag);
  if (!replacement?.canonical) return undefined;
  const authored = modifierTargetSelector(index, target);
  const css =
    explicitModifierTarget(replacement.target) ?? index.matcher.selectorFor(replacement.canonical);
  if (sameModifierSelector(authored, css) !== false) return undefined;
  return warn({
    aspect: "modifier",
    rule: "relationship-conflict",
    tag: "modifier",
    message: `Authored replacement "${target}" conflicts with CSS replacement "${replacement.target ?? replacement.canonical}".`,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

/** Compares valid modifier selectors, leaving invalid or unsupported subjects indeterminate. */
function sameModifierSelector(left: string, right: string): boolean | undefined {
  const leftKey = normalizeSelectorMemberSubject(left, "modifier");
  const rightKey = normalizeSelectorMemberSubject(right, "modifier");
  if (leftKey.status !== "valid" || rightKey.status !== "valid") return undefined;
  return leftKey.key === rightKey.key;
}

/** Reads the CSS-owned target for the uniquely matched documented modifier. */
function cssReplacementFor(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
): RecordInfo["entry"]["modifiers"][number]["deprecated"] {
  const source = splitModifierArg(tag.argument).selector;
  const key = normalizeSelectorMemberSubject(modifierTargetSelector(index, source), "modifier");
  if (key.status !== "valid") return undefined;
  const matches = modifiersMatchingSelector(recordModifiers(info), key.key, (name) =>
    index.matcher.selectorFor(name),
  );
  const deprecated = matches.length === 1 ? matches[0].deprecated : undefined;
  return deprecated?.canonicalSource === "css" ? deprecated : undefined;
}

/** Filters metadata whose own grammar is valid enough to resolve. */
function isRelationshipMetadata(
  tag: AuthoredRecordTag,
  metadata: AuthoredRecordTag["headerMetadata"][number],
): boolean {
  if (!metadata.closed || (metadata.tag !== "alias" && metadata.tag !== "replacement")) {
    return false;
  }
  return (
    metadata.tag !== "replacement" ||
    tag.headerMetadata.some((item) => item.tag === "deprecated" && item.closed)
  );
}

/** Classifies a relationship target against this record's CSS-backed modifiers. */
function modifierTargetRule(
  info: RecordInfo,
  index: CssDocIndex,
  target: string,
): "invalid-surface-subject" | "surface-not-found" | "ambiguous-surface" | undefined {
  const selector = modifierTargetSelector(index, target);
  const key = normalizeSelectorMemberSubject(selector, "modifier");
  if (key.status === "unsupported") return undefined;
  if (key.status === "invalid") return "invalid-surface-subject";
  const matches = modifiersMatchingSelector(recordModifiers(info), key.key, (name) =>
    index.matcher.selectorFor(name),
  );
  if (matches.length === 0) return "surface-not-found";
  if (matches.length > 1) return "ambiguous-surface";
  return undefined;
}
