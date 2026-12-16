import type { CssDocIndex, Location } from "@cssdoc/index";

import { record } from "./aspects.ts";
import { customProperty } from "./aspects/custom-property.ts";
import { func } from "./aspects/function.ts";
import { modifier } from "./aspects/modifier.ts";
import type { SelectorContextTarget } from "./selector-context.ts";

/**
 * Locate the CSS definition relevant to a consumer class token.
 *
 * @param base - Component base class used to interpret the token.
 * @param token - Class/modifier token at the usage site.
 * @param index - Source-backed index with locations for this component and its members.
 * @returns The modifier definition when known, otherwise the component definition. Returns undefined
 * when source locations aren't available; model-only records don't invent navigation targets.
 */
export function definitionForClass(
  base: string,
  token: string,
  index: CssDocIndex,
): Location | undefined {
  return modifier.definition(base, token, index) ?? record.definition(base, index);
}

/**
 * Locate a declared custom property's CSS registration.
 *
 * @param name - Canonical custom-property name including its -- prefix.
 * @param index - Index with registration locations from source CSS.
 * @returns A file/span location, or undefined for unknown properties or unavailable source evidence.
 */
export function definitionForCustomProperty(
  name: string,
  index: CssDocIndex,
): Location | undefined {
  return customProperty.definition(name, index);
}

/**
 * Locate a custom CSS function definition.
 *
 * @param name - Canonical custom-function name including its -- prefix.
 * @param index - Index with source-backed function locations.
 * @returns A file/span location when available; undefined does not establish a project-wide missing target.
 */
export function definitionForFunction(name: string, index: CssDocIndex): Location | undefined {
  return func.definition(name, index);
}

/** Locate a resolved interpolation target when it has a source-backed record span. */
export function definitionForSelectorContext(target: SelectorContextTarget): Location | undefined {
  const { span } = target.record;
  return span ? { file: target.index.file, span } : undefined;
}
