import { parseReference } from "@cssdoc/core/lite";

import type { RecordInfo } from "./index.ts";
import {
  resolveRecordReference,
  type ReferenceCandidate,
  type ReferenceLookup,
} from "./reference.ts";

/** Result of following a record's complete documentation inheritance chain. */
export type InheritanceResolution =
  | { status: "resolved"; base?: ReferenceCandidate }
  | { status: "missing" | "ambiguous" | "cycle" | "unavailable" };

/**
 * Resolve all workspace inheritance chains against the supplied workspace and provider scopes.
 *
 * A provider record is a published snapshot and already carries its merged documentation. A
 * failed transitive edge leaves every dependent record unresolved, rather than partially merging.
 *
 * @param lookup - Project and provider indexes with explicit completeness.
 * @param roots - Records to resolve; defaults to all workspace records.
 * @returns Resolutions keyed by original indexed record, including traversed workspace ancestors.
 */
export function resolveInheritanceGraph(
  lookup: ReferenceLookup,
  roots: readonly RecordInfo[] = lookup.workspace.sources.flatMap((source) => source.index.records),
): ReadonlyMap<RecordInfo, InheritanceResolution> {
  const resolved = new Map<RecordInfo, InheritanceResolution>();
  const visiting = new Set<RecordInfo>();
  const resolve = (record: RecordInfo): InheritanceResolution => {
    const cached = resolved.get(record);
    if (cached) return cached;
    if (visiting.has(record)) return { status: "cycle" };
    const target = record.entry.extends?.trim();
    if (!target) {
      const leaf: InheritanceResolution = { status: "resolved" };
      resolved.set(record, leaf);
      return leaf;
    }
    visiting.add(record);
    const result = resolveEdge(target, lookup, resolve);
    visiting.delete(record);
    resolved.set(record, result);
    return result;
  };
  for (const record of roots) resolve(record);
  return resolved;
}

/** Resolves one edge and verifies every local ancestor before accepting it. */
function resolveEdge(
  target: string,
  lookup: ReferenceLookup,
  resolve: (record: RecordInfo) => InheritanceResolution,
): InheritanceResolution {
  const parsed = parseReference(target);
  if (!parsed.ok || parsed.reference.member) return { status: "unavailable" };
  const match = resolveRecordReference(parsed.reference, lookup);
  if (match.status !== "resolved") return { status: match.status };
  if (match.candidate.providerId === undefined) {
    const ancestor = resolve(match.candidate.record);
    if (ancestor.status !== "resolved") return ancestor;
  }
  return { status: "resolved", base: match.candidate };
}
