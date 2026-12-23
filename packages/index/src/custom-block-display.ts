import type { CssDocCustomBlockOccurrence, CssDocEntry } from "@cssdoc/core";

/** A custom block occurrence in a generic documentation table. */
export interface CustomBlockDisplay {
  /** Authored tag spelling, including the at sign. */
  tag: string;
  /** Whether the value is valid, invalid, or untyped. */
  state: "valid" | "invalid" | "untyped";
  /** Decoded typed value, or authored content when untyped or invalid. */
  value?: string;
  /** Separate prose following a typed header value. */
  prose?: string;
}

/** Formats a typed custom-block value according to its declared scalar kind. */
function customBlockValueText(
  entry: CssDocEntry,
  occurrence: Exclude<CssDocCustomBlockOccurrence, { state: "untyped" | "invalid" }>,
): string | undefined {
  if (occurrence.value === undefined) return undefined;
  const declaration = entry.customBlockData?.declarations.find(
    (item) =>
      item.identity === occurrence.declaration.identity &&
      item.revision === occurrence.declaration.revision,
  );
  if (occurrence.value === true || occurrence.value === false) return String(occurrence.value);
  if (occurrence.value === "true" || occurrence.value === "false") return occurrence.value;
  if (declaration?.value.kind === "string") return JSON.stringify(occurrence.value);
  return String(occurrence.value);
}

/**
 * Prepare already-projected custom blocks for generic renderers.
 *
 * @param entry - A record projected for the desired audience.
 * @returns Source-ordered display rows, retaining invalid and untyped states.
 */
export function customBlockDisplay(entry: CssDocEntry): CustomBlockDisplay[] {
  if (!entry.customBlockData) {
    return Object.entries(entry.customBlocks ?? {}).flatMap(([tag, blocks]) =>
      blocks.map((value) => ({ tag: `@${tag}`, state: "untyped" as const, value })),
    );
  }
  return entry.customBlockData.occurrences.map((occurrence) => {
    const tag = `@${occurrence.tagName}`;
    if (occurrence.state === "untyped") {
      return { tag, state: "untyped", value: occurrence.rawText };
    }
    return {
      tag,
      state: occurrence.state,
      value:
        occurrence.state === "valid"
          ? customBlockValueText(entry, occurrence)
          : occurrence.rawValue,
      prose: occurrence.prose,
    };
  });
}
