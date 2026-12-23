import type { CssModifier } from "./model.ts";
import { matchesModifierPattern } from "./modifier-pattern.ts";
import { ModifierMatcher, resolveModifierConvention } from "./modifier.ts";

/** Finds the literal prefix length for a wildcard modifier family. */
function modifierFamilyPrefixLength(family: CssModifier): number {
  return family.name.includes("*") ? family.name.indexOf("*") : family.name.length;
}

/** Applies wildcard semantics to attribute selectors. */
const attributeMatcher = new ModifierMatcher(
  resolveModifierConvention({ structure: "attribute", separator: "" }),
);

/**
 * Find a documented wildcard family covering an otherwise undocumented modifier within the same owner.
 *
 * @param modifier - The concrete modifier to check.
 * @param modifiers - Modifiers belonging to the same record or part.
 * @param matches - Convention-aware matcher, when available.
 * @returns The first matching documented family, if one exists.
 */
export function documentedModifierFamily(
  modifier: CssModifier,
  modifiers: readonly CssModifier[],
  matches?: (family: string, member: string) => boolean,
): CssModifier | undefined {
  if (modifier.pattern || modifier.description?.trim() || modifier.deprecated || modifier.alias) {
    return undefined;
  }
  const matchingFamilies = modifiers.filter(
    (family) =>
      family.pattern &&
      family.name !== modifier.name &&
      (family.description?.trim().length ?? 0) > 0 &&
      (matches
        ? matches(family.name, modifier.name)
        : family.selector?.startsWith("[")
          ? attributeMatcher.matchesModifier(family.name, modifier.name)
          : matchesModifierPattern(family.name, modifier.name)),
  );
  return matchingFamilies.toSorted(
    (left, right) =>
      modifierFamilyPrefixLength(right) - modifierFamilyPrefixLength(left) ||
      left.name.localeCompare(right.name),
  )[0];
}
