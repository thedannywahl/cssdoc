import type { ExampleFilter } from "@cssdoc/core";
import type { CssDocIndex } from "@cssdoc/index";

import { record } from "./aspects.ts";
import { customProperty } from "./aspects/custom-property.ts";
import { func } from "./aspects/function.ts";
import { modifier } from "./aspects/modifier.ts";
import {
  DEFAULT_HOVER_REFERENCES,
  renderSelectedRecordHover,
  type HoverReferenceContext,
} from "./aspects/record-hover.ts";
import type { SelectorContextTarget } from "./selector-context.ts";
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

/** Render the uniquely resolved target of a host selector interpolation. */
export function hoverForSelectorContext(
  target: SelectorContextTarget,
  detail: HoverDetail = "full",
  sections?: HoverSections,
  sectionOrder?: HoverSectionOrder,
  exampleFilter?: ExampleFilter | null,
  presentation: HoverPresentation = "vscode",
  references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
): Hover | undefined {
  const { record: targetRecord, index } = target;
  const heading = targetRecord.ruleSpan ? undefined : targetRecord.entry.source?.binding?.name;
  return renderSelectedRecordHover(
    targetRecord.entry,
    index,
    detail,
    sections,
    sectionOrder,
    exampleFilter,
    presentation,
    references,
    heading,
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

/**
 * Build hover documentation for a known custom CSS function.
 *
 * @param name - Canonical function name, including -- where present in CSS.
 * @param index - Index supplying its signature and description.
 * @param references - Optional original lookup/visibility and documentation destination context.
 * @returns Host-neutral hover Markdown, or undefined when no function documentation is available.
 */
export function hoverForFunction(
  name: string,
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Hover | undefined {
  return func.hover(name, index, references);
}
