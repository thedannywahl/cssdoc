import type { CssDocIndex } from "@cssdoc/index";

import { record } from "./aspects.ts";
import { customProperty } from "./aspects/custom-property.ts";
import { func } from "./aspects/function.ts";
import { modifier } from "./aspects/modifier.ts";
import type { HoverReferenceContext } from "./aspects/record-hover.ts";
import type { Completion } from "./types.ts";

/**
 * Suggest documented component classes or modifiers at a consumer class position.
 *
 * @param base - Known component base class; undefined requests component classes instead of modifiers.
 * @param index - Semantic index supplying documented CSS facts and the active modifier convention.
 * @param references - Optional original lookup/visibility and documentation-destination context.
 * @returns Host-neutral completion items. The host applies edits and translates kinds/presentation;
 * this function doesn't inspect a document cursor or mutate the index.
 */
export function completeClasses(
  base: string | undefined,
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return base
    ? modifier.completions(base, index, references)
    : record.completions(index, references);
}

/**
 * Suggest declared custom properties for a CSS value or var() position.
 *
 * @param index - Index containing property declarations and their documentation.
 * @param references - Optional visibility/lookup context and published documentation destinations.
 * @returns Host-neutral completions; consumed-only token names don't become property declarations.
 */
export function completeCustomProperties(
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return customProperty.completions(index, references);
}

/**
 * Suggest documented custom CSS functions at a value position.
 *
 * @param index - Index containing custom function definitions.
 * @param references - Optional original lookup/visibility and documentation URL context.
 * @returns Host-neutral completions for known function signatures; no source edits are applied.
 */
export function completeFunctions(
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return func.completions(index, references);
}
