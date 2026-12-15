import type { CssDocEntry } from "@cssdoc/core";
import type { CssProjection } from "@cssdoc/embedded";

import { analyzeBindings, isUnambiguousBinding } from "./binding-analysis.ts";
import { nodeRange, type EstreeProgram } from "./estree.ts";
import { lexicalBindings } from "./lexical-bindings.ts";
import { findEstreeRecordOwners, type EstreeRecordOwner } from "./record-owners.ts";

/** An exported name associated with one unambiguously documented CSS template. */
export interface EstreeRecordExport extends EstreeRecordOwner {
  /** Name available to value imports from this module. */
  exportedName: string;
}

/**
 * Find documented template exports that are safe to use as cross-file linking evidence.
 *
 * Bindings with potential writes, shadowing, dynamic scope, or multiple documented records are
 * omitted. Results retain private records and must not be published without visibility projection.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source.
 * @returns Exported names and their unique documented templates in source order.
 */
export function findEstreeRecordExports(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
): EstreeRecordExport[] {
  const owners = findEstreeRecordOwners(source, projection, program, entries);
  const { evidence } = analyzeBindings(program, projection);
  if (evidence.dynamicScope) return [];
  const eligible = new Set(
    lexicalBindings(program).flatMap((binding) => {
      const start = nodeRange(binding.declaration)?.start;
      return start !== undefined &&
        isUnambiguousBinding(evidence, binding.name, binding.declaration)
        ? [start]
        : [];
    }),
  );
  const counts = new Map<number, number>();
  for (const owner of owners) {
    const { start } = owner.template;
    counts.set(start, (counts.get(start) ?? 0) + 1);
  }
  return owners.flatMap((owner) =>
    eligible.has(owner.template.nameStart) && counts.get(owner.template.start) === 1
      ? owner.template.exportedNames.map((exportedName) => ({ ...owner, exportedName }))
      : [],
  );
}
