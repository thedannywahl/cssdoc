import type { CssPropertyDeclared } from "@cssdoc/core";

/** Builds an inlay tooltip from custom-property metadata. */
export function propertyHintTooltip(property: CssPropertyDeclared, record: string): string {
  const parts = [`Property: ${property.name}`, `Declared in: ${record}`];
  if (property.description) parts.push(`Description: ${property.description}`);
  if (property.defaultValue) parts.push(`Default: ${property.defaultValue}`);
  if (property.inherits !== undefined) parts.push(`Inherits: ${property.inherits ? "yes" : "no"}`);
  return parts.join("\n");
}
