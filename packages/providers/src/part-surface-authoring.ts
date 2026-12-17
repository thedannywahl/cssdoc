import { stateSelector } from "@cssdoc/core";
import {
  parsePartModifierArg,
  parsePartPseudoArg,
  parsePartStateArg,
  type CssDocConfiguration,
} from "@cssdoc/core/lite";
import { sanitizeMarkdownLinks } from "@cssdoc/core/prose";
import {
  classSelector,
  partPseudoSelector,
  partPseudoSurfaces,
  partStateSelector,
  partStateSurfaces,
  resolvePartModifierSubject,
  resolvePartPseudoSubject,
  resolvePartStateSubject,
} from "@cssdoc/core/selectors";
import {
  formatPartModifierLabel,
  formatPartPseudoLabel,
  formatPartStateLabel,
  partModifierMemberKey,
  partPseudoMemberKey,
  partStateMemberKey,
  type CssDocIndex,
  type Location,
  type RecordInfo,
} from "@cssdoc/index";
import { LINE_ENDING } from "@cssdoc/regex";

import { codeSpan, escapeHoverProse } from "./aspects/hover-format.ts";
import { partModifierHoverDetails } from "./aspects/modifier-hover.ts";
import { highlightDocComment } from "./highlighting.ts";

/** Tags that accept owner-qualified part surface subjects. */
export const PART_SURFACE_TAGS = ["pseudo", "cssstate", "modifier"] as const;
/** A tag that accepts a qualified part surface subject. */
type PartSurfaceTag = (typeof PART_SURFACE_TAGS)[number];

/** Resolves a subject without choosing among missing or ambiguous surfaces. */
function resolveSurface(info: RecordInfo, subject: string, tag: PartSurfaceTag) {
  if (tag === "modifier") return resolveModifierSurface(info, subject);
  if (tag === "pseudo") {
    const parsed = parsePartPseudoArg(subject);
    if (!parsed) return undefined;
    const found = resolvePartPseudoSubject(info.entry.parts, parsed.owner, parsed.pseudo);
    return found.status === "resolved" ? { ...found, tag } : undefined;
  }
  const parsed = parsePartStateArg(subject);
  if (!parsed) return undefined;
  const found = resolvePartStateSubject(info.entry.parts, parsed.owner, parsed.state);
  return found.status === "resolved" ? { ...found, tag } : undefined;
}

/** Resolves an owner-qualified modifier subject. */
function resolveModifierSurface(info: RecordInfo, subject: string) {
  const parsed = parsePartModifierArg(subject);
  if (!parsed) return undefined;
  const found = resolvePartModifierSubject(info.entry.parts, parsed.owner, parsed.modifier);
  return found.status === "resolved" ? { ...found, tag: "modifier" as const } : undefined;
}

/**
 * Finds a qualified pseudo subject at a position in one documentation comment.
 *
 * @param comment - Complete documentation comment.
 * @param offset - UTF-16 offset inside the comment.
 * @param configuration - Active tag configuration.
 * @returns The subject when the cursor is on its header argument.
 */
export function partPseudoSubjectAt(
  comment: string,
  offset: number,
  configuration?: CssDocConfiguration,
): string | undefined {
  return partSurfaceSubjectAt(comment, offset, configuration, "pseudo");
}

/**
 * Finds a qualified part surface subject in a documentation comment.
 *
 * @param comment - Complete documentation comment.
 * @param offset - UTF-16 offset inside the comment.
 * @param configuration - Active tag configuration.
 * @param tag - The part surface tag.
 * @returns The subject when the cursor is on its header argument.
 */
export function partSurfaceSubjectAt(
  comment: string,
  offset: number,
  configuration: CssDocConfiguration | undefined,
  tag: PartSurfaceTag,
): string | undefined {
  const span = highlightDocComment(comment, configuration).find(
    (item) =>
      item.tag === tag && item.role === "argument" && item.start <= offset && offset < item.end,
  );
  if (!span) return undefined;
  const subject = comment.slice(span.start, span.end);
  const parsed =
    tag === "pseudo"
      ? parsePartPseudoArg(subject)
      : tag === "cssstate"
        ? parsePartStateArg(subject)
        : parsePartModifierArg(subject);
  return parsed ? subject : undefined;
}

/**
 * Finds the editable subject of a pseudo header, including an incomplete argument.
 *
 * @param comment - Complete documentation comment.
 * @param offset - UTF-16 offset inside the comment.
 * @param configuration - Active tag configuration.
 * @returns The subject range and typed prefix, or undefined outside a pseudo header.
 */
export function partPseudoCompletionAt(
  comment: string,
  offset: number,
  configuration?: CssDocConfiguration,
): { start: number; end: number; prefix: string } | undefined {
  return partSurfaceCompletionAt(comment, offset, configuration, "pseudo");
}

/**
 * Finds the editable subject of a part surface header.
 *
 * @param comment - Complete documentation comment.
 * @param offset - UTF-16 offset inside the comment.
 * @param configuration - Active tag configuration.
 * @param tagName - The part surface tag.
 * @returns The subject range and typed prefix, or undefined outside its header.
 */
export function partSurfaceCompletionAt(
  comment: string,
  offset: number,
  configuration: CssDocConfiguration | undefined,
  tagName: PartSurfaceTag,
): { start: number; end: number; prefix: string } | undefined {
  const spans = highlightDocComment(comment, configuration);
  const tag = spans.findLast(
    (item) => item.tag === tagName && item.role === "blockTag" && item.end < offset,
  );
  if (!tag) return undefined;
  if (LINE_ENDING.test(comment.slice(tag.end, offset))) return undefined;
  const argument = spans.find(
    (item) =>
      item.tag === tagName &&
      item.role === "argument" &&
      item.start >= tag.end &&
      item.start <= offset,
  );
  if (argument) {
    if (offset > argument.end || comment.slice(tag.end, argument.start).trim()) return undefined;
    return {
      start: argument.start,
      end: argument.end,
      prefix: comment.slice(argument.start, offset),
    };
  }
  if (comment.slice(tag.end, offset).trim()) return undefined;
  return { start: offset, end: offset, prefix: "" };
}

/**
 * Suggests uniquely resolved CSS-backed pseudo subjects in a record.
 *
 * @param info - Record containing the authored subject.
 * @param prefix - Typed part of the subject.
 * @returns Matching qualified subjects.
 */
export function completePartPseudoSubjects(info: RecordInfo, prefix: string): string[] {
  const results = new Set<string>();
  for (const { part, pseudo } of partPseudoSurfaces(info.entry.parts)) {
    const subjects = [
      `${part.name}${pseudo.selector ?? `::${pseudo.name}`}`,
      partPseudoSelector(part, pseudo),
    ];
    for (const subject of subjects) {
      if (!subject.startsWith(prefix)) continue;
      if (resolveSurface(info, subject, "pseudo")) results.add(subject);
    }
  }
  return [...results];
}

/**
 * Suggests uniquely resolved CSS-backed state subjects in a record.
 *
 * @param info - Record containing the authored subject.
 * @param prefix - Typed part of the subject.
 * @returns Matching qualified subjects.
 */
export function completePartStateSubjects(info: RecordInfo, prefix: string): string[] {
  const results = new Set<string>();
  for (const { part, state } of partStateSurfaces(info.entry.parts)) {
    const selector = partStateSelector(part, state);
    for (const subject of [`${part.name}${stateSelector(state)}`, selector]) {
      if (subject.startsWith(prefix) && resolveSurface(info, subject, "cssstate")) {
        results.add(subject);
      }
    }
  }
  return [...results];
}

/**
 * Suggests uniquely resolved CSS-backed modifier subjects on parts.
 *
 * @param info - Record containing the authored subject.
 * @param prefix - Typed part of the subject.
 * @returns Matching qualified subjects.
 */
export function completePartModifierSubjects(info: RecordInfo, prefix: string): string[] {
  const subjects = info.entry.parts.flatMap((part) =>
    (part.modifiers ?? []).flatMap((modifier) => {
      const selector = modifier.selector ?? classSelector(modifier.name);
      return [`${part.name}${selector}`, `${part.selector ?? classSelector(part.name)}${selector}`];
    }),
  );
  return [
    ...new Set(
      subjects.filter(
        (subject) =>
          subject.startsWith(prefix) && resolveModifierSurface(info, subject) !== undefined,
      ),
    ),
  ];
}

/**
 * Finds the CSS rule for a uniquely resolved part pseudo in a source-backed record.
 *
 * @param info - Record containing the authored subject.
 * @param subject - Qualified pseudo subject.
 * @param index - Index containing the record's source.
 * @returns The owning CSS rule, or undefined when resolution is incomplete or ambiguous.
 */
export function definitionForPartPseudo(
  info: RecordInfo,
  subject: string,
  index: CssDocIndex,
): Location | undefined {
  return definitionForPartSurface(info, subject, index, "pseudo");
}

/**
 * Finds the CSS rule for a uniquely resolved part surface.
 *
 * @param info - Record containing the authored subject.
 * @param subject - Qualified surface subject.
 * @param index - Index containing the record's source.
 * @param tag - The part surface tag.
 * @returns The owning CSS rule, or undefined when resolution is incomplete or ambiguous.
 */
export function definitionForPartSurface(
  info: RecordInfo,
  subject: string,
  index: CssDocIndex,
  tag: PartSurfaceTag,
): Location | undefined {
  const found = resolveSurface(info, subject, tag);
  if (!found) return undefined;
  const key =
    found.tag === "pseudo"
      ? partPseudoMemberKey(found.part, found.pseudo)
      : found.tag === "cssstate"
        ? partStateMemberKey(found.part, found.state)
        : partModifierMemberKey(found.part, found.modifier);
  const span = key === undefined ? undefined : info.memberSpans.get(key);
  return span ? { file: index.file, span } : undefined;
}

/**
 * Renders an authoring hover for a uniquely resolved part pseudo subject.
 *
 * @param info - Record containing the authored subject.
 * @param subject - Qualified pseudo subject.
 * @returns A hover card, or undefined when resolution is incomplete or ambiguous.
 */
export function hoverForPartPseudo(
  info: RecordInfo,
  subject: string,
): { contents: string } | undefined {
  return hoverForPartSurface(info, subject, "pseudo");
}

/**
 * Renders an authoring hover for a uniquely resolved part surface.
 *
 * @param info - Record containing the authored subject.
 * @param subject - Qualified surface subject.
 * @param tag - The part surface tag.
 * @param index - Index supplying the active modifier selector convention.
 * @returns A hover card, or undefined when resolution is incomplete or ambiguous.
 */
export function hoverForPartSurface(
  info: RecordInfo,
  subject: string,
  tag: PartSurfaceTag,
  index?: CssDocIndex,
): { contents: string } | undefined {
  const found = resolveSurface(info, subject, tag);
  if (!found) return undefined;
  if (found.tag === "modifier") {
    const label = formatPartModifierLabel(found.part, found.modifier, codeSpan);
    const details = partModifierHoverDetails(info, found.part, found.modifier, index);
    return { contents: sanitizeMarkdownLinks([label, ...details].join("\n")) };
  }
  const label =
    found.tag === "pseudo"
      ? formatPartPseudoLabel(found.part, found.pseudo, codeSpan)
      : formatPartStateLabel(found.part, found.state, codeSpan);
  const description = found.tag === "pseudo" ? found.pseudo.description : found.state.description;
  return {
    contents: sanitizeMarkdownLinks(
      description ? `${label}\n\n${escapeHoverProse(description)}` : label,
    ),
  };
}
