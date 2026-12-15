import { standaloneSelectorInterpolations } from "@cssdoc/core/selectors";
import { projectionParser, type CssProjection, type EmbeddedOptions } from "@cssdoc/embedded";

/** Selects host references occupying complete CSS selector nodes. */
export function standaloneReferences<T extends { start: number; end: number }>(
  source: string,
  projection: CssProjection,
  options: EmbeddedOptions,
  references: readonly T[],
): T[] {
  if (references.length === 0) return [];
  const root = projectionParser(source, options)(projection.css);
  return standaloneSelectorInterpolations(root, references);
}
