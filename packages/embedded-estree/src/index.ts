/**
 * Parser-independent ESTree support for source-mapped embedded CSS interpolations.
 *
 * @module \@cssdoc/embedded-estree
 */
import type { CssInterpolationRange } from "@cssdoc/core";
import type { InterpolationResolver } from "@cssdoc/embedded";

import { recordBindingEvidence, type BindingEvidence } from "./binding-evidence.ts";
import { nodeRange, walkEstree, type EstreeNode, type EstreeProgram } from "./estree.ts";
import {
  javascriptRegionKeys,
  templateInterpolations,
  type InterpolationUse,
} from "./interpolations.ts";
import { literalBindings } from "./literal-bindings.ts";

export type { EstreeProgram } from "./estree.ts";
export { findEstreeTemplateSymbols } from "./template-symbols.ts";
export type { EstreeTemplateSymbol } from "./template-symbols.ts";

/** Indexes direct identifier interpolations by binding name. */
function collectUses(
  target: Map<string, InterpolationUse[]>,
  uses: readonly InterpolationUse[],
): void {
  for (const use of uses) {
    const { expression } = use;
    if (expression.type !== "Identifier" || typeof expression.name !== "string") continue;
    const matching = target.get(expression.name) ?? [];
    matching.push(use);
    target.set(expression.name, matching);
  }
}

/** Requires exactly the expected declaration and no potential writes. */
function isUnambiguousBinding(evidence: BindingEvidence, name: string, node: EstreeNode): boolean {
  const declarations = evidence.declarations.get(name);
  return !evidence.writes.has(name) && declarations?.size === 1 && declarations.has(node);
}

/** Resolves bindings only when no potential write or shadowing declaration was found. */
function resolveBindings(
  program: EstreeProgram,
  evidence: BindingEvidence,
  uses: ReadonlyMap<string, InterpolationUse[]>,
): CssInterpolationRange[] {
  const results: CssInterpolationRange[] = [];
  for (const binding of literalBindings(program)) {
    const matching = uses.get(binding.name) ?? [];
    if (!isUnambiguousBinding(evidence, binding.name, binding.declaration)) continue;
    for (const use of matching) {
      const span = nodeRange(use.expression);
      if (
        span &&
        span.start >= binding.initializedAt &&
        span.start >= binding.scope.start &&
        span.end <= binding.scope.end
      ) {
        results.push({ start: use.start, end: use.end, kind: "literal", value: binding.value });
      }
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
    const evidence: BindingEvidence = {
      declarations: new Map(),
      writes: new Set(),
      dynamicScope: false,
    };
    const uses = new Map<string, InterpolationUse[]>();
    const regions = javascriptRegionKeys(projection);
    walkEstree(program, (node) => {
      recordBindingEvidence(evidence, node);
      collectUses(uses, templateInterpolations(node, projection, regions));
    });
    if (evidence.dynamicScope) return [];
    return resolveBindings(program, evidence, uses);
  };
}
