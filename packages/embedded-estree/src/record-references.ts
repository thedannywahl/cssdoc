import type { CssDocEntry } from "@cssdoc/core";
import { standaloneSelectorInterpolations } from "@cssdoc/core/selectors";
import { projectionParser, type CssProjection, type EmbeddedOptions } from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { findEstreeLocalReferences } from "./local-references.ts";
import {
  findEstreeRecordOwners,
  lineStarts,
  recordOffset,
  type EstreeRecordOwner,
} from "./record-owners.ts";

/** Syntactic evidence connecting two unambiguously documented same-file templates. */
export interface EstreeRecordReference {
  /** Inclusive UTF-16 interpolation offset. */
  start: number;
  /** Exclusive UTF-16 interpolation offset. */
  end: number;
  /** The record in the template containing the interpolation. */
  owner: CssDocEntry;
  /** The record in the template referenced by the interpolation. */
  target: CssDocEntry;
  /** Classification of the target host template. */
  kind: "component" | "composition";
}

/** Groups ownership evidence without choosing among multiple records in one template. */
function recordsByTemplate(owners: readonly EstreeRecordOwner[]): Map<number, EstreeRecordOwner[]> {
  const grouped = new Map<number, EstreeRecordOwner[]>();
  for (const owner of owners) {
    const { start } = owner.template;
    const matches = grouped.get(start);
    if (matches) matches.push(owner);
    else grouped.set(start, [owner]);
  }
  return grouped;
}

/** Finds the last template starting no later than the interpolation. */
function containingTemplate(
  templates: readonly EstreeRecordOwner[],
  start: number,
  end: number,
): EstreeRecordOwner | undefined {
  let low = 0;
  let high = templates.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (templates[middle].template.start <= start) low = middle + 1;
    else high = middle;
  }
  const owner = templates[low - 1];
  return owner !== undefined && end <= owner.template.end ? owner : undefined;
}

/**
 * Connect direct local template interpolations to records when both owners are unambiguous.
 *
 * This is authoring-side syntactic evidence, not a public projection or a CSS selector fact.
 * The caller must apply visibility and determine the interpolation's CSS context before rendering.
 * Templates with zero or multiple records remain unresolved.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source.
 * @returns Unambiguous local record references in source order.
 */
export function findEstreeRecordReferences(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
): EstreeRecordReference[] {
  const grouped = recordsByTemplate(findEstreeRecordOwners(source, projection, program, entries));
  const templates = [...grouped.values()]
    .map(([owner]) => owner)
    .sort((a, b) => a.template.start - b.template.start);
  const starts = lineStarts(source);
  return findEstreeLocalReferences(program, projection).flatMap((reference) => {
    const owner = containingTemplate(templates, reference.start, reference.end);
    const targets = grouped.get(reference.target.start);
    if (!owner || grouped.get(owner.template.start)?.length !== 1 || targets?.length !== 1) {
      return [];
    }
    if (recordOffset(source, starts, owner.entry.source) > reference.start) return [];

    return [
      {
        start: reference.start,
        end: reference.end,
        owner: owner.entry,
        target: targets[0].entry,
        kind: reference.target.kind,
      },
    ];
  });
}

/**
 * Select local record references that occupy standalone CSS selector nodes.
 *
 * This remains authoring data and must be visibility-projected before public output.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source.
 * @param options - Embedded host and dialect options used for the projection.
 * @returns Record references in standalone selector positions.
 */
export function findEstreeSelectorReferences(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
  options: EmbeddedOptions = {},
): EstreeRecordReference[] {
  const references = findEstreeRecordReferences(source, projection, program, entries);
  if (references.length === 0) return [];
  const root = projectionParser(source, options)(projection.css);
  return standaloneSelectorInterpolations(root, references);
}
