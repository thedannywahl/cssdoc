import type { CssDocEntry } from "@cssdoc/core";
import type {
  CssProjection,
  EmbeddedOptions,
  UndocumentedSelectorReferenceResolver,
} from "@cssdoc/embedded";

import type { EstreeProgram } from "./estree.ts";
import { findEstreeLocalReferences, type EstreeLocalReference } from "./local-references.ts";
import { findEstreeRecordOwners } from "./record-owners.ts";
import { standaloneReferences } from "./standalone-references.ts";

/**
 * Find same-file component selectors whose target template has no associated documentation.
 *
 * Ambiguous bindings, documented templates, composition templates, and non-selector uses are not
 * reported. The result is syntactic authoring evidence; it does not establish anything about imports.
 *
 * @param source - Complete host source.
 * @param projection - CSS projection of that source.
 * @param program - Parser-provided ESTree program.
 * @param entries - Records parsed from the same projection, including private records.
 * @param options - Embedded host and dialect options.
 * @returns Undocumented selector references with source-relative UTF-16 ranges.
 */
export function findEstreeUndocumentedSelectorReferences(
  source: string,
  projection: CssProjection,
  program: EstreeProgram,
  entries: readonly CssDocEntry[],
  options: EmbeddedOptions = {},
): EstreeLocalReference[] {
  const documented = new Set(
    findEstreeRecordOwners(source, projection, program, entries).map(
      ({ template }) => template.start,
    ),
  );
  const references = findEstreeLocalReferences(program, projection).filter(
    ({ target }) => target.kind === "component" && !documented.has(target.start),
  );
  return standaloneReferences(source, projection, options, references);
}

/** Adapt parser evidence to the host-neutral embedded options contract. */
export function createEstreeUndocumentedSelectorResolver(
  program: EstreeProgram,
): UndocumentedSelectorReferenceResolver {
  return (source, projection, entries, options) =>
    findEstreeUndocumentedSelectorReferences(source, projection, program, entries, options).map(
      ({ start, end, target }) => ({ start, end, name: target.name }),
    );
}
