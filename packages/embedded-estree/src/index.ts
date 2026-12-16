/**
 * Parser-independent ESTree support for source-mapped embedded CSS interpolations.
 *
 * @module \@cssdoc/embedded-estree
 */
import type { CssInterpolationRange } from "@cssdoc/core";
import type { InterpolationResolver } from "@cssdoc/embedded";

import { analyzeBindings, lexicalBindingUses } from "./binding-analysis.ts";
import type { BindingEvidence } from "./binding-evidence.ts";
import type { EstreeProgram } from "./estree.ts";
import type { InterpolationUse } from "./interpolations.ts";
import { literalBindings } from "./literal-bindings.ts";

export type { EstreeProgram } from "./estree.ts";
export type { EstreeHostOptions, EstreeTemplateEvidence } from "./host-adapter.ts";
export { findEstreeImportReferences } from "./import-references.ts";
export type { EstreeImportReference } from "./import-references.ts";
export { findEstreeLocalReferences } from "./local-references.ts";
export type { EstreeLocalReference } from "./local-references.ts";
export { createEstreeJavaScriptScanner } from "./javascript-scanner.ts";
export { findEstreeRecordOwners } from "./record-owners.ts";
export type { EstreeRecordOwner } from "./record-owners.ts";
export { withEstreeRecordMetadata } from "./record-metadata.ts";
export { findEstreeRecordExports } from "./record-exports.ts";
export type { EstreeRecordExport } from "./record-exports.ts";
export { findEstreeRecordImports, findEstreeSelectorImports } from "./record-imports.ts";
export type { EstreeRecordImport, EstreeSelectorImport } from "./record-imports.ts";
export {
  findEstreeCompositionReferences,
  findEstreeRecordReferences,
  findEstreeSelectorReferences,
} from "./record-references.ts";
export type { EstreeRecordReference } from "./record-references.ts";
export { withEstreeSelectorContexts } from "./selector-contexts.ts";
export { findEstreeTemplateSymbols } from "./template-symbols.ts";
export type { EstreeTemplateSymbol } from "./template-symbols.ts";
export {
  createEstreeUndocumentedSelectorResolver,
  findEstreeUndocumentedSelectorReferences,
} from "./undocumented-references.ts";

/** Resolves bindings only when no potential write or shadowing declaration was found. */
function resolveBindings(
  program: EstreeProgram,
  evidence: BindingEvidence,
  uses: ReadonlyMap<string, InterpolationUse[]>,
): CssInterpolationRange[] {
  const results: CssInterpolationRange[] = [];
  for (const binding of literalBindings(program)) {
    for (const use of lexicalBindingUses(binding, evidence, uses)) {
      results.push({ start: use.start, end: use.end, kind: "literal", value: binding.value });
    }
  }
  return results.sort((a, b) => a.start - b.start);
}

/**
 * Create a synchronous resolver from a parser-provided ESTree program.
 *
 * Resolves lexical string bindings when no writes, ambiguous declarations, or dynamic scope
 * are present. Other bindings remain dynamic.
 *
 * @param program - A program parsed from the same host source passed to the resolver.
 * @returns A resolver suitable for `resolveInterpolations`.
 */
export function createEstreeInterpolationResolver(program: EstreeProgram): InterpolationResolver {
  return (_source, projection) => {
    const { evidence, uses } = analyzeBindings(program, projection);
    if (evidence.dynamicScope) return [];
    return resolveBindings(program, evidence, uses);
  };
}
