import type { CssDocEntry, CssSource } from "@cssdoc/core";

import { detectEmbeddedHost } from "./host-detection.ts";
import type { EmbeddedHost } from "./host-types.ts";
import type { CssProjection } from "./interpolation-ranges.ts";
import type { JavaScriptCssScanner } from "./javascript-scanner.ts";

/** Adds host-derived metadata to the records parsed from one source. */
export type RecordMetadataResolver = (
  source: string,
  projection: CssProjection,
  entries: readonly CssDocEntry[],
) => CssDocEntry[];

/** Locates component-template records from validated host binding metadata. */
export function generatedRootOffsets(source: string, entries: readonly CssDocEntry[]): number[] {
  const starts = sourceLineStarts(source);
  return entries.flatMap((entry) => {
    if (entry.source?.binding?.kind !== "component") return [];
    return [recordCommentOffset(source, starts, entry.source)];
  });
}

/** Derives generated-root offsets from host metadata without changing parsed records. */
export function resolveGeneratedRootOffsets(
  source: string,
  projection: CssProjection,
  entries: CssDocEntry[],
  options: Parameters<typeof applyRecordMetadata>[3],
): number[] {
  if (!options.applyTemplateMetadata) return [];
  return generatedRootOffsets(source, applyRecordMetadata(source, projection, entries, options));
}

/** Records UTF-16 offsets of source line starts. */
export function sourceLineStarts(source: string): number[] {
  const starts = [0];
  for (let index = 0; index < source.length; index++) {
    if (source[index] === "\n") starts.push(index + 1);
  }
  return starts;
}

/** Validates a source position before converting it to a UTF-16 comment offset. */
export function recordCommentOffset(
  source: string,
  starts: readonly number[],
  position: CssSource | undefined,
): number {
  const { line, column } = position ?? {};
  if (
    line === undefined ||
    column === undefined ||
    !Number.isSafeInteger(line) ||
    !Number.isSafeInteger(column) ||
    line < 1 ||
    column < 1 ||
    line > starts.length
  ) {
    throw new TypeError("Record ownership requires valid source line and column positions.");
  }
  const offset = starts[line - 1] + column - 1;
  if (offset >= (starts[line] ?? source.length) || !source.startsWith("/**", offset)) {
    throw new TypeError("Record source position must identify a doc comment in the host source.");
  }
  return offset;
}

/** Reparse only when unique host evidence identifies generated component roots. */
export function withGeneratedRoots<T extends { entries: CssDocEntry[] }>(
  source: string,
  projection: CssProjection,
  options: Parameters<typeof applyRecordMetadata>[3],
  parse: (roots: readonly number[]) => T,
): T {
  let result = parse([]);
  let entries = applyRecordMetadata(source, projection, result.entries, options);
  const roots = generatedRootOffsets(source, entries);
  if (roots.length > 0) {
    result = parse(roots);
    entries = applyRecordMetadata(source, projection, result.entries, options);
  }
  return { ...result, entries };
}

/** Applies optional JavaScript host metadata, retaining parsed record identities. */
function applyRecordMetadata(
  source: string,
  projection: CssProjection,
  entries: CssDocEntry[],
  options: {
    host?: EmbeddedHost | "auto";
    filename?: string;
    scanJavaScript?: JavaScriptCssScanner;
    applyTemplateMetadata?: RecordMetadataResolver;
  },
): CssDocEntry[] {
  if (!options.applyTemplateMetadata) return entries;
  const host =
    options.host && options.host !== "auto" ? options.host : detectEmbeddedHost(options.filename);
  if (host !== "js" && (host !== undefined || !options.scanJavaScript)) {
    throw new TypeError("Template metadata requires a JavaScript source.");
  }
  const identities = entries.map((entry) => ({
    ...entry,
    source: entry.source && { ...entry.source },
  }));
  const annotated = options.applyTemplateMetadata(source, projection, entries);
  assertRecordIdentities(identities, annotated);
  return annotated;
}

/**
 * Reject host analysis that changes record identities or source positions.
 *
 * @param original - Independently parsed records.
 * @param entries - Records returned by host analysis.
 * @throws If record count, order, identity, or source position changed.
 */
export function assertRecordIdentities(
  original: readonly CssDocEntry[],
  entries: readonly CssDocEntry[],
): void {
  if (
    entries.length !== original.length ||
    entries.some((entry, position) => {
      const before = original[position];
      return (
        entry.name !== before.name ||
        entry.kind !== before.kind ||
        entry.source?.file !== before.source?.file ||
        entry.source?.line !== before.source?.line ||
        entry.source?.column !== before.source?.column
      );
    })
  ) {
    throw new TypeError("Host analysis must preserve record identities and order.");
  }
}
