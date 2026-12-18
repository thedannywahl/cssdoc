import type { CssProjection } from "@cssdoc/embedded";

import { analyzeBindings, lexicalBindingUses } from "./binding-analysis.ts";
import { nodeRange, type EstreeProgram } from "./estree.ts";
import { lexicalBindings } from "./lexical-bindings.ts";
import { findEstreeTemplateSymbols, type EstreeTemplateSymbol } from "./template-symbols.ts";

/** A direct interpolation of an unambiguous same-file CSS template binding. */
export interface EstreeLocalReference {
  /** Inclusive UTF-16 interpolation offset. */
  start: number;
  /** Exclusive UTF-16 interpolation offset. */
  end: number;
  /** Syntactic host template targeted by the binding. */
  target: EstreeTemplateSymbol;
}

/**
 * Find direct same-file uses of scanner-recognized template bindings.
 *
 * A result identifies a host template, not a resolved documentation record. Bindings with
 * possible writes, shadowing declarations, dynamic scope, or uses outside the lexical scope
 * remain unresolved.
 *
 * @param program - A parser-provided ESTree program with UTF-16 offsets.
 * @param projection - The scanner projection of the same host source.
 * @returns Local references in source order.
 */
export function findEstreeLocalReferences(
  program: EstreeProgram,
  projection: CssProjection,
): EstreeLocalReference[] {
  const symbols = findEstreeTemplateSymbols(program, projection);
  const byNameStart = new Map(symbols.map((symbol) => [symbol.nameStart, symbol]));
  const { evidence, uses } = analyzeBindings(program, projection);
  if (evidence.dynamicScope) return [];
  const references: EstreeLocalReference[] = [];
  for (const binding of lexicalBindings(program)) {
    const nameSpan = nodeRange(binding.declaration);
    const target = nameSpan && byNameStart.get(nameSpan.start);
    if (!target) continue;
    for (const use of lexicalBindingUses(binding, evidence, uses)) {
      references.push({ start: use.start, end: use.end, target });
    }
  }
  return references.sort((a, b) => a.start - b.start);
}
