import type { CssDocEntry } from "@cssdoc/core";
import type { CssProjection, EmbeddedOptions } from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { findEstreeImportReferences, type EstreeImportReference } from "./import-references.ts";
import { findEstreeRecordOwners } from "./record-owners.ts";
import { indexReferenceOwners } from "./reference-owners.ts";
import { standaloneReferences } from "./standalone-references.ts";

/** An imported template interpolation attributed to its containing documentation record. */
export interface EstreeRecordImport extends EstreeImportReference {
  /** Documented record containing the interpolation. */
  owner: CssDocEntry;
}

/** An imported interpolation proven to be a complete selector node. */
export interface EstreeSelectorImport extends EstreeRecordImport {
  /** Classified CSS position of the interpolation. */
  context: "selector";
}

/**
 * Associate direct imported interpolations with unambiguous documentation records.
 *
 * This is unresolved authoring evidence. It does not interpret CSS context or resolve the imported
 * module, and records must be visibility-projected before publishing.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source.
 * @returns Imports with a unique, preceding record owner.
 */
export function findEstreeRecordImports(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
): EstreeRecordImport[] {
  const { ownerAt } = indexReferenceOwners(
    source,
    findEstreeRecordOwners(source, projection, program, entries),
  );
  return findEstreeImportReferences(program, projection).flatMap((reference) => {
    const owner = ownerAt(reference.start, reference.end);
    return owner ? [{ ...reference, owner: owner.entry }] : [];
  });
}

/**
 * Select imported record references that occupy standalone CSS selector nodes.
 *
 * This is unresolved authoring evidence; module resolution and visibility projection are separate.
 *
 * @param source - The complete host source used to parse the records.
 * @param projection - The scanner projection of that source.
 * @param program - A parser-provided ESTree program for that source.
 * @param entries - Records parsed from that source.
 * @param options - Embedded host and dialect options used for the projection.
 * @returns Imports in standalone selector positions.
 */
export function findEstreeSelectorImports(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
  options: EmbeddedOptions = {},
): EstreeSelectorImport[] {
  return standaloneReferences(
    source,
    projection,
    options,
    findEstreeRecordImports(source, projection, program, entries),
  ).map((reference) => ({
    ...reference,
    context: "selector",
  }));
}
