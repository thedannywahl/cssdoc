import type { CssProjection } from "@cssdoc/embedded";

import { recordBindingEvidence, type BindingEvidence } from "./binding-evidence.ts";
import { walkEstree, type EstreeNode, type EstreeProgram } from "./estree.ts";
import {
  javascriptRegionKeys,
  templateInterpolations,
  type InterpolationUse,
} from "./interpolations.ts";

/** Binding evidence and scanner-owned uses indexed by identifier. */
interface BindingAnalysis {
  evidence: BindingEvidence;
  uses: Map<string, InterpolationUse[]>;
}

/** Requires exactly the expected declaration and no potential writes. */
export function isUnambiguousBinding(
  evidence: BindingEvidence,
  name: string,
  node: EstreeNode,
): boolean {
  const declarations = evidence.declarations.get(name);
  return !evidence.writes.has(name) && declarations?.size === 1 && declarations.has(node);
}

/** Collects binding hazards and identifier uses in scanner-recognized templates. */
export function analyzeBindings(
  program: EstreeProgram,
  projection: CssProjection,
): BindingAnalysis {
  const evidence: BindingEvidence = {
    declarations: new Map(),
    writes: new Set(),
    dynamicScope: false,
  };
  const uses = new Map<string, InterpolationUse[]>();
  const regions = javascriptRegionKeys(projection);
  walkEstree(program, (node) => {
    recordBindingEvidence(evidence, node);
    for (const use of templateInterpolations(node, projection, regions)) {
      const { expression } = use;
      if (expression.type !== "Identifier" || typeof expression.name !== "string") continue;
      const matching = uses.get(expression.name) ?? [];
      matching.push(use);
      uses.set(expression.name, matching);
    }
  });
  return { evidence, uses };
}
