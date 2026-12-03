import type { CssPropertyDeclared } from "@cssdoc/core";
import type { CssDocIndex } from "@cssdoc/index";
import { customPropertyReferenceSites } from "@cssdoc/providers";

import { offsetAt, positionMapper } from "./position.ts";
import type { LspInlayHint, LspRange } from "./types.ts";

/** Builds an inlay tooltip from custom-property metadata. */
function propertyHintTooltip(property: CssPropertyDeclared, record: string): string {
  const parts = [`Property: ${property.name}`, `Declared in: ${record}`];
  if (property.description) parts.push(`Description: ${property.description}`);
  if (property.initialValue) parts.push(`Initial value: ${property.initialValue}`);
  if (property.inherits !== undefined) parts.push(`Inherits: ${property.inherits ? "yes" : "no"}`);
  return parts.join("\n");
}

/** Builds hints only for CSS variable references in the requested document range. */
export function propertyInlayHints(
  text: string,
  projected: string,
  index: CssDocIndex,
  range?: LspRange,
  lineComments = false,
): LspInlayHint[] {
  const properties = new Map<string, ReturnType<CssDocIndex["allCustomProperties"]>>();
  for (const property of index.allCustomProperties()) {
    const matches = properties.get(property.property.name) ?? [];
    matches.push(property);
    properties.set(property.property.name, matches);
  }
  const start = range ? offsetAt(text, range.start) : 0;
  const end = range ? offsetAt(text, range.end) : text.length;
  const position = positionMapper(text);
  return customPropertyReferenceSites(projected, lineComments).flatMap((site) => {
    if (site.start < start || site.start >= end) return [];
    return (properties.get(site.name) ?? []).map(({ property, record }) => ({
      position: position(site.start),
      label: property.syntax || "custom property",
      kind: 1 as const,
      tooltip: propertyHintTooltip(property, record),
    }));
  });
}
