import { isPortableSourceKey, type CssDocEntry, type CssSelectorContext } from "@cssdoc/core";
import type { CssProjection, EmbeddedOptions } from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { findEstreeSelectorReferences, type EstreeRecordReference } from "./record-references.ts";

/** Counts source-local record identities to reject ambiguous targets. */
function identityCounts(entries: readonly CssDocEntry[]): Map<string, number> {
  const identities = new Map<string, number>();
  for (const entry of entries) {
    const key = `${entry.kind}:${entry.name}`;
    identities.set(key, (identities.get(key) ?? 0) + 1);
  }
  return identities;
}

/** Groups unambiguous component references by their owning record. */
function contextsByOwner(
  references: readonly EstreeRecordReference[],
  identities: ReadonlyMap<string, number>,
  sourceKey: string,
): Map<CssDocEntry, CssSelectorContext[]> {
  const contexts = new Map<CssDocEntry, CssSelectorContext[]>();
  for (const reference of references) {
    if (reference.kind !== "component") continue;
    if (identities.get(`${reference.target.kind}:${reference.target.name}`) !== 1) continue;
    const context: CssSelectorContext = {
      target: { name: reference.target.name, kind: reference.target.kind, sourceKey },
      start: reference.start,
      end: reference.end,
    };
    const previous = contexts.get(reference.owner);
    if (previous) previous.push(context);
    else contexts.set(reference.owner, [context]);
  }
  return contexts;
}

/**
 * Attach same-file selector contexts to records without mutating the authoring model.
 *
 * A portable source key is required and must match every record's source. Ambiguous identities,
 * composition templates, and records already carrying contexts are not silently reinterpreted.
 * The resulting model retains private data and requires public projection before serialization.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source with the given file name.
 * @param sourceKey - Portable key identifying the source.
 * @param options - Embedded host and dialect options used for the projection.
 * @returns Records with unambiguous selector contexts attached.
 * @throws If source identity is missing, inconsistent, or contexts are already present.
 */
export function withEstreeSelectorContexts(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
  sourceKey: string,
  options: EmbeddedOptions = {},
): CssDocEntry[] {
  if (!isPortableSourceKey(sourceKey)) {
    throw new TypeError("sourceKey must be a portable source key.");
  }
  if (entries.some((entry) => entry.source?.file !== sourceKey)) {
    throw new TypeError("Every record must use the supplied sourceKey.");
  }
  if (entries.some((entry) => entry.selectorContexts !== undefined)) {
    throw new TypeError("Cannot replace existing selector contexts.");
  }
  const references = findEstreeSelectorReferences(source, projection, program, entries, options);
  const contexts = contextsByOwner(references, identityCounts(entries), sourceKey);
  return entries.map((entry) => {
    const selectorContexts = contexts.get(entry);
    return selectorContexts ? { ...entry, selectorContexts } : entry;
  });
}
