import type { CssDocIndex } from "@cssdoc/index";

import { record } from "./aspects.ts";
import { customProperty } from "./aspects/custom-property.ts";
import { func } from "./aspects/function.ts";
import { modifier } from "./aspects/modifier.ts";
import type { HoverReferenceContext } from "./aspects/record-hover.ts";
import type { Completion } from "./types.ts";

/** Completions for a class attribute: modifiers of `base` when given, else the component classes. */
export function completeClasses(
  base: string | undefined,
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return base
    ? modifier.completions(base, index, references)
    : record.completions(index, references);
}

/** Completions for `var(--…)`: the declared custom properties. */
export function completeCustomProperties(
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return customProperty.completions(index, references);
}

/** Completions for a value position: the custom functions. */
export function completeFunctions(
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return func.completions(index, references);
}
