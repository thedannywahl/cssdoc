import type { ExampleFilter } from "@cssdoc/core";
import type { CssDocIndex } from "@cssdoc/index";

import { record } from "./aspects.ts";
import { customProperty } from "./aspects/custom-property.ts";
import { func } from "./aspects/function.ts";
import { modifier } from "./aspects/modifier.ts";
import type { HoverReferenceContext } from "./aspects/record-hover.ts";
import type {
  Hover,
  HoverDetail,
  HoverPresentation,
  HoverSectionOrder,
  HoverSections,
} from "./types.ts";

/**
 * Hover for a class token: the modifier's docs, else the component's card.
 *
 * Component cards default to VS Code styling for compatibility. Pass `"markdown"` for portable
 * Markdown without VS Code icons or theme HTML. The optional reference context controls record
 * page destinations; by default they use `/` and `.md`.
 */
export function hoverForClass(
  base: string,
  token: string,
  index: CssDocIndex,
  detail: HoverDetail = "full",
  sections?: HoverSections,
  sectionOrder?: HoverSectionOrder,
  exampleFilter?: ExampleFilter | null,
  presentation?: HoverPresentation,
  references?: HoverReferenceContext,
): Hover | undefined {
  return (
    modifier.hover(base, token, index, references) ??
    record.hover(
      base,
      index,
      detail,
      sections,
      sectionOrder,
      exampleFilter,
      presentation,
      references,
    )
  );
}

/**
 * Hover for a `var(--…)` custom property. `valueIndex` (default `index`) supplies the value graph for
 * `var()` resolution — pass a project-wide index so a chain that runs through other sheets resolves.
 *
 * @param name - The custom-property name, including its `--` prefix.
 * @param index - The index containing the property documentation.
 * @param valueIndex - The index containing values to resolve; defaults to `index`.
 * @param references - Project visibility and destinations for prose links.
 * @returns Hover content, or `undefined` if the property is neither documented nor in the value graph.
 */
export function hoverForCustomProperty(
  name: string,
  index: CssDocIndex,
  valueIndex: CssDocIndex = index,
  references?: HoverReferenceContext,
): Hover | undefined {
  return customProperty.hover(name, index, valueIndex, references);
}

/** Hover for a custom function. */
export function hoverForFunction(
  name: string,
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Hover | undefined {
  return func.hover(name, index, references);
}
