import { generate, ident, parse, type CssNode } from "css-tree";

import type { CssPart } from "../model.ts";
import type { ModifierMatcher } from "../modifier.ts";
import { selectorKey } from "../selector-normalization.ts";

/** Splits a selector into compounds without entering functional selector arguments. */
export function selectorCompounds(branch: Extract<CssNode, { type: "Selector" }>): CssNode[][] {
  const result: CssNode[][] = [[]];
  for (const node of branch.children) {
    if (node.type === "Combinator") result.push([]);
    else result.at(-1)!.push(node);
  }
  return result.filter((compound) => compound.length > 0);
}

/** Pairs each eligible compound node with the remaining owner candidates. */
export function partSurfaceCandidates(compound: readonly CssNode[]): Array<{
  node: CssNode;
  other: CssNode[];
}> {
  const end = compound.findIndex((node) => node.type === "PseudoElementSelector");
  return compound.slice(0, end === -1 ? compound.length : end).map((node, index) => ({
    node,
    other: compound.filter((_, position) => position !== index),
  }));
}

/** Whether a part selector occurs on the selected compound. */
function containsPartSubject(selector: string, nodes: readonly CssNode[]): boolean {
  const subject = selectorKey(selector, "part");
  if (subject.status !== "valid") return false;
  const parsed = parse(subject.key, { context: "selector" });
  if (parsed.type !== "Selector") return false;
  const width = parsed.children.size;
  const lastCombinator = nodes.findLastIndex((node) => node.type === "Combinator");
  for (let start = 0; start + width <= nodes.length; start++) {
    if (start + width <= lastCombinator + 1) continue;
    const candidate = nodes
      .slice(start, start + width)
      .map((node) => generate(node))
      .join("");
    const key = selectorKey(candidate, "part");
    if (key.status === "valid" && key.key === subject.key) return true;
  }
  return false;
}

/** Whether a part or one of its suffix modifiers owns this compound. */
export function partOwnsCompound(
  part: CssPart,
  nodes: readonly CssNode[],
  matcher: ModifierMatcher,
): boolean {
  if (containsPartSubject(part.selector ?? `.${ident.encode(part.name)}`, nodes)) return true;
  if (matcher.convention.structure !== "suffix") return false;
  return (part.modifiers ?? []).some((modifier) =>
    containsPartSubject(modifier.selector ?? matcher.selectorFor(modifier.name), nodes),
  );
}
