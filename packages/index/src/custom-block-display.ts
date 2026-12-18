import type { CssDocEntry } from "@cssdoc/core";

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
      value: occurrence.state === "valid" ? JSON.stringify(occurrence.value) : occurrence.rawValue,
      prose: occurrence.prose,
    };
  });
}
