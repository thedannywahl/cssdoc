import type { CssDocEntry, CssPart } from "@cssdoc/core";
import { partPseudoSelector, partPseudoSurfaces } from "@cssdoc/core/selectors";

/**
 * Formats a part pseudo's CSS selector, owner, and optional documentation alias.
 *
 * @param part - Owning part.
 * @param pseudo - Part-owned pseudo-element.
 * @param code - Formatter for selector and name text.
 * @returns The formatted label.
 */
export function formatPartPseudoLabel(
  part: CssPart,
  pseudo: NonNullable<CssPart["pseudoElements"]>[number],
  code: (text: string) => string,
): string {
  const alias = pseudo.selector ? `; as ${code(pseudo.name)}` : "";
  return `${code(partPseudoSelector(part, pseudo))} (part: ${code(part.name)}${alias})`;
}

/**
 * Formats part pseudo labels and descriptions as rows for a consumer's table.
 *
 * @param parts - Parts of a record.
 * @param code - Formatter for selector and name text.
 * @param description - Formatter for prose and inherited origin.
 * @returns Formatted two-column rows.
 */
export function formatPartPseudoRows(
  parts: readonly CssPart[],
  code: (text: string) => string,
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
): string[][] {
  return partPseudoSurfaces(parts).map(({ part, pseudo }) => [
    formatPartPseudoLabel(part, pseudo, code),
    description(pseudo.description, pseudo.inheritedDescription),
  ]);
}
