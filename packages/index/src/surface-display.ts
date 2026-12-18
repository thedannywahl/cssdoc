import type { CssDocEntry, CssPart } from "@cssdoc/core";
import {
  classSelector,
  partPseudoSelector,
  partPseudoSurfaces,
  partStateSelector,
  partStateSurfaces,
} from "@cssdoc/core/selectors";

/**
 * Formats a part modifier's name, CSS selector, and owner.
 *
 * @param part - Owning part.
 * @param modifier - Part-owned modifier.
 * @param code - Formatter for selector and name text.
 * @returns The formatted label.
 */
export function formatPartModifierLabel(
  part: CssPart,
  modifier: NonNullable<CssPart["modifiers"]>[number],
  code: (text: string) => string,
): string {
  const selector = modifier.selector ?? classSelector(modifier.name);
  const label = modifier.selector ? `${code(modifier.name)} (${code(selector)})` : code(selector);
  return `${label} (part: ${code(part.name)})`;
}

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
  return formatPartSurfaceRows(parts, code, description, "pseudo");
}

/**
 * Formats a part state's CSS selector and owner.
 *
 * @param part - Owning part.
 * @param state - Part-owned state.
 * @param code - Formatter for selector and name text.
 * @returns The formatted label.
 */
export function formatPartStateLabel(
  part: CssPart,
  state: NonNullable<CssPart["states"]>[number],
  code: (text: string) => string,
): string {
  return `${code(partStateSelector(part, state))} (part: ${code(part.name)})`;
}

/**
 * Formats part surface labels and descriptions as rows for a consumer's table.
 *
 * @param parts - Parts of a record.
 * @param code - Formatter for selector and name text.
 * @param description - Formatter for prose and inherited origin.
 * @param kind - The kind of part-owned surface.
 * @returns Formatted two-column rows.
 */
export function formatPartSurfaceRows(
  parts: readonly CssPart[],
  code: (text: string) => string,
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
  kind: "pseudo" | "state",
): string[][] {
  const surfaces =
    kind === "pseudo"
      ? partPseudoSurfaces(parts).map(({ part, pseudo }) => ({
          label: formatPartPseudoLabel(part, pseudo, code),
          item: pseudo,
        }))
      : partStateSurfaces(parts).map(({ part, state }) => ({
          label: formatPartStateLabel(part, state, code),
          item: state,
        }));
  return surfaces.map(({ label, item }) => [
    label,
    description(item.description, item.inheritedDescription),
  ]);
}
