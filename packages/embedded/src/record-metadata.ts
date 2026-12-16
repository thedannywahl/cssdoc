import type { CssDocEntry } from "@cssdoc/core";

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

/** Applies optional JavaScript host metadata, retaining parsed record identities. */
export function applyRecordMetadata(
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
