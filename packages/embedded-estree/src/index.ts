/**
 * Parser-independent ESTree support for source-mapped embedded CSS interpolations.
 *
 * @module \@cssdoc/embedded-estree
 */
import type { CssInterpolationRange } from "@cssdoc/core";
import type { InterpolationResolver } from "@cssdoc/embedded";

import {
  isEstreeNode,
  nodeRange,
  walkEstree,
  type EstreeNode,
  type EstreeProgram,
} from "./estree.ts";
import { templateInterpolations, type InterpolationUse } from "./interpolations.ts";
import { literalBindings } from "./literal-bindings.ts";

export type { EstreeProgram } from "./estree.ts";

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

/** Resolves bindings only when every identifier occurrence belongs to the proven uses. */
function resolveBindings(
  program: EstreeProgram,
  identifiers: ReadonlyMap<string, EstreeNode[]>,
  uses: ReadonlyMap<string, InterpolationUse[]>,
): CssInterpolationRange[] {
  const results: CssInterpolationRange[] = [];
  for (const binding of literalBindings(program)) {
    const matching = uses.get(binding.name) ?? [];
    const allowed = new Set([binding.declaration, ...matching.map(({ expression }) => expression)]);
    if (!identifiers.get(binding.name)?.every((node) => allowed.has(node))) continue;
    for (const use of matching) {
      const span = nodeRange(use.expression);
      if (span && span.start >= binding.initializedAt) {
        results.push({ start: use.start, end: use.end, kind: "literal", value: binding.value });
      }
    }
  }
  return results.sort((a, b) => a.start - b.start);
}

/**
 * Create a synchronous resolver from a parser-provided ESTree program.
 *
 * This first conservative pass resolves module-scope string bindings only when their identifiers
 * occur exclusively in their declaration and direct embedded-template interpolations. Other
 * bindings remain dynamic.
 *
 * @param program - A program parsed from the same host source passed to the resolver.
 * @returns A resolver suitable for `resolveInterpolations`.
 */
export function createEstreeInterpolationResolver(program: EstreeProgram): InterpolationResolver {
  return (_source, projection) => {
    const identifiers = new Map<string, EstreeNode[]>();
    const uses = new Map<string, InterpolationUse[]>();
    const regions = new Set(
      projection.regions
        ?.filter(({ host }) => host === "js")
        .map(({ start, end }) => `${start}:${end}`),
    );
    let unsafeScope = false;
    walkEstree(program, (node) => {
      if (node.type === "WithStatement") unsafeScope = true;
      if (
        node.type === "CallExpression" &&
        isEstreeNode(node.callee) &&
        node.callee.type === "Identifier" &&
        node.callee.name === "eval"
      ) {
        unsafeScope = true;
      }
      if (node.type === "Identifier" && typeof node.name === "string") {
        const nodes = identifiers.get(node.name) ?? [];
        nodes.push(node);
        identifiers.set(node.name, nodes);
      }
      collectUses(uses, templateInterpolations(node, projection, regions));
    });
    if (unsafeScope) return [];
    return resolveBindings(program, identifiers, uses);
  };
}
