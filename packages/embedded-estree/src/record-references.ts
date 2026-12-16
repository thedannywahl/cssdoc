import type { CssDocEntry } from "@cssdoc/core";
import type { CssProjection, EmbeddedOptions } from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { findEstreeLocalReferences } from "./local-references.ts";
import { findEstreeRecordOwners } from "./record-owners.ts";
import { indexReferenceOwners } from "./reference-owners.ts";
import { standaloneReferences, statementReferences } from "./standalone-references.ts";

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
  const { grouped, ownerAt } = indexReferenceOwners(
    source,
    findEstreeRecordOwners(source, projection, program, entries),
  );
  return findEstreeLocalReferences(program, projection).flatMap((reference) => {
    const owner = ownerAt(reference.start, reference.end);
    const targets = grouped.get(reference.target.start);
    if (!owner || targets?.length !== 1) return [];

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
  return standaloneReferences(
    source,
    projection,
    options,
    findEstreeRecordReferences(source, projection, program, entries),
  );
}

/**
 * Select documented local composition templates used as standalone statements.
 *
 * This returns authoring evidence only; callers must apply visibility before publication.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source.
 * @returns Unambiguous composition references in statement positions.
 */
export function findEstreeCompositionReferences(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
): EstreeRecordReference[] {
  return statementReferences(
    projection,
    findEstreeRecordReferences(source, projection, program, entries),
  ).filter((reference) => reference.kind === "composition");
}
