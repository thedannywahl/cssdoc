import { parsePartPseudoArg, type CssDocConfiguration } from "@cssdoc/core/lite";
import { sanitizeMarkdownLinks } from "@cssdoc/core/prose";
import { resolvePartPseudoSubject } from "@cssdoc/core/selectors";
import {
  formatPartPseudoLabel,
  partPseudoMemberKey,
  type CssDocIndex,
  type Location,
  type RecordInfo,
} from "@cssdoc/index";

import { codeSpan, escapeHoverProse } from "./aspects/hover-format.ts";
import { highlightDocComment } from "./highlighting.ts";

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
  const span = highlightDocComment(comment, configuration).find(
    (item) =>
      item.tag === "pseudo" &&
      item.role === "argument" &&
      item.start <= offset &&
      offset < item.end,
  );
  if (!span) return undefined;
  const subject = comment.slice(span.start, span.end);
  return parsePartPseudoArg(subject) ? subject : undefined;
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
  const parsed = parsePartPseudoArg(subject);
  if (!parsed) return undefined;
  const found = resolvePartPseudoSubject(info.entry.parts, parsed.owner, parsed.pseudo);
  if (found.status !== "resolved") return undefined;
  const key = partPseudoMemberKey(found.part, found.pseudo);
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
  const parsed = parsePartPseudoArg(subject);
  if (!parsed) return undefined;
  const found = resolvePartPseudoSubject(info.entry.parts, parsed.owner, parsed.pseudo);
  if (found.status !== "resolved") return undefined;
  const label = formatPartPseudoLabel(found.part, found.pseudo, codeSpan);
  return {
    contents: sanitizeMarkdownLinks(
      found.pseudo.description
        ? `${label}\n\n${escapeHoverProse(found.pseudo.description)}`
        : label,
    ),
  };
}
