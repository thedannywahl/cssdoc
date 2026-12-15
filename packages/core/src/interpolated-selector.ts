import type { CssNode } from "css-tree";
import type { Rule } from "postcss";

import { hasDynamicInRange, hasDynamicRuleSelector } from "./interpolation.ts";
import type { CssInterpolationRange } from "./model.ts";
import { selectorBranches } from "./selector-classes.ts";

/**
 * Removes unknown selector nodes while preserving independent static compounds.
 *
 * This text is only used for selector analysis; source and diagnostic offsets stay unchanged.
 */
export function staticSelectorForRule(
  node: Rule,
  ranges: readonly CssInterpolationRange[] | undefined,
): string {
  if (!hasDynamicRuleSelector(node, ranges)) return node.selector;
  const start = node.source?.start?.offset;
  if (start === undefined || !ranges) {
    throw new Error("The CSS parser must provide node offsets for interpolated input.");
  }
  const selector = node.raws.selector?.raw ?? node.selector;
  const replacements = dynamicSelectorNodes(selector, start, ranges);
  if (!replacements) return "";
  let result = selector;
  for (const replacement of replacements.toReversed()) {
    result = `${result.slice(0, replacement.start)}${replacement.text}${result.slice(replacement.end)}`;
  }
  return result;
}

/** Finds the top-level selector nodes whose source overlaps dynamic text. */
function dynamicSelectorNodes(
  selector: string,
  start: number,
  ranges: readonly CssInterpolationRange[],
): SelectorReplacement[] | undefined {
  const branches = selectorBranches(selector, true);
  if (branches.length === 0) return undefined;
  const replacements: SelectorReplacement[] = [];
  for (const branch of branches) {
    let compound: CssNode[] = [];
    for (const item of branch.children) {
      if (item.type === "Combinator") {
        replacements.push(...dynamicCompoundNodes(compound, start, ranges));
        compound = [];
      } else {
        compound.push(item);
      }
    }
    replacements.push(...dynamicCompoundNodes(compound, start, ranges));
  }
  return replacements;
}

/** Replacement for a dynamic node in the analysis-only selector. */
interface SelectorReplacement {
  start: number;
  end: number;
  text: string;
}

/** Removes dynamic nodes; a wholly unknown compound remains a universal selector. */
function dynamicCompoundNodes(
  compound: readonly CssNode[],
  start: number,
  ranges: readonly CssInterpolationRange[],
): SelectorReplacement[] {
  const dynamic = compound.flatMap((item) => {
    if (!item.loc) return [];
    const from = item.loc.start.offset;
    const to = item.loc.end.offset;
    return hasDynamicInRange(start + from, start + to, ranges) ? [{ start: from, end: to }] : [];
  });
  return dynamic.map((item, index) => ({
    ...item,
    text: dynamic.length === compound.length && index === 0 ? "*" : "",
  }));
}
