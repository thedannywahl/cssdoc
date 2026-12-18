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

/** Selects references occupying scanner-classified standalone statements. */
export function statementReferences<T extends { start: number; end: number }>(
  projection: CssProjection,
  references: readonly T[],
): T[] {
  const statements = new Set(
    projection.interpolations
      .filter(({ kind }) => kind === "statement")
      .map(({ start, end }) => `${start}:${end}`),
  );
  return references.filter(({ start, end }) => statements.has(`${start}:${end}`));
}
