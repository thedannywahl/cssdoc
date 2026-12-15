import type { CssNode } from "css-tree";
import { ident } from "css-tree/utils";
import { list, type Rule } from "postcss";

import { firstDynamicOffset, hasDynamicRuleSelector } from "./interpolation.ts";
import type { CssInterpolationRange } from "./model.ts";
import type { ModifierHit, ModifierMatcher } from "./modifier.ts";
import { selectorBranches } from "./selector-classes.ts";
import { selectorModifiers } from "./selector-modifiers.ts";

/**
 * Removes unknown selector nodes while preserving independent static compounds.
 *
 * This text is only used for selector analysis; source and diagnostic offsets stay unchanged.
 */
export function staticSelectorForRule(
  node: Rule,
  ranges: readonly CssInterpolationRange[] | undefined,
): string {
  const analysis = interpolatedSelector(node, ranges);
  if (!analysis) return node.selector;
  return analysis.replacements
    ? replaceSelectorNodes(analysis.selector, analysis.replacements)
    : "";
}

/** Finds wildcard modifier families from dynamic class nodes with a static prefix. */
export function dynamicModifierFamilies(
  node: Rule,
  ranges: readonly CssInterpolationRange[] | undefined,
  base: string,
  matcher: ModifierMatcher,
  allowScope: boolean,
  globalUtility: boolean,
): ModifierHit[] {
  const analysis = interpolatedSelector(node, ranges);
  if (!analysis?.replacements) return [];
  const { selector, replacements } = analysis;
  return replacements.flatMap((replacement) =>
    modifierFamilyForNode(
      selector,
      replacements,
      replacement,
      base,
      matcher,
      allowScope,
      globalUtility,
    ),
  );
}

/** Parses the selector only when it contains a dynamic interpolation. */
function interpolatedSelector(
  node: Rule,
  ranges: readonly CssInterpolationRange[] | undefined,
): { selector: string; replacements: SelectorReplacement[] | undefined } | undefined {
  if (!hasDynamicRuleSelector(node, ranges)) return undefined;
  const start = node.source?.start?.offset;
  if (start === undefined || !ranges) {
    throw new Error("The CSS parser must provide node offsets for interpolated input.");
  }
  const selector = node.raws.selector?.raw ?? node.selector;
  const replacements = dynamicSelectorNodes(selector, start, ranges);
  return { selector, replacements };
}

/** Replaces nodes in reverse order so original offsets remain valid. */
function replaceSelectorNodes(
  selector: string,
  replacements: readonly SelectorReplacement[],
): string {
  let result = selector;
  for (let index = replacements.length - 1; index >= 0; index--) {
    const { start, end, text } = replacements[index];
    result = result.slice(0, start) + text + result.slice(end);
  }
  return result;
}

/** Checks a dynamic class in its original selector context using the normal modifier classifier. */
function modifierFamilyForNode(
  selector: string,
  replacements: readonly SelectorReplacement[],
  target: SelectorReplacement,
  base: string,
  matcher: ModifierMatcher,
  allowScope: boolean,
  globalUtility: boolean,
): ModifierHit[] {
  const prefix = target.classPrefix;
  if (!prefix || prefix.includes("*")) return [];
  let candidate = `${prefix}cssdocinterpolation`;
  while (selector.includes(ident.encode(candidate))) candidate += "x";
  const projected = replaceSelectorNodes(
    selector,
    replacements.map((item) =>
      item === target ? { ...item, text: `.${ident.encode(candidate)}` } : item,
    ),
  );
  const hits = [
    ...selectorModifiers(projected, base, matcher, allowScope),
    ...(globalUtility
      ? list.comma(projected).flatMap((branch) => matcher.standaloneModifiersIn(branch))
      : []),
  ];
  if (!hits.some((hit) => hit.name === candidate)) return [];
  const name = `${prefix}*`;
  return [{ name, ...matcher.analyze(name), pattern: true }];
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
        replacements.push(...dynamicCompoundNodes(compound, selector, start, ranges));
        compound = [];
      } else {
        compound.push(item);
      }
    }
    replacements.push(...dynamicCompoundNodes(compound, selector, start, ranges));
  }
  return replacements;
}

/** Replacement for a dynamic node in the analysis-only selector. */
interface SelectorReplacement {
  start: number;
  end: number;
  text: string;
  classPrefix?: string;
}

/** Removes dynamic nodes; a wholly unknown compound remains a universal selector. */
function dynamicCompoundNodes(
  compound: readonly CssNode[],
  selector: string,
  start: number,
  ranges: readonly CssInterpolationRange[],
): SelectorReplacement[] {
  const dynamic = compound.flatMap((item) => {
    if (!item.loc) return [];
    const from = item.loc.start.offset;
    const to = item.loc.end.offset;
    const dynamicOffset = firstDynamicOffset(start + from, start + to, ranges);
    if (dynamicOffset === undefined) return [];
    const rawPrefix =
      item.type === "ClassSelector" ? selector.slice(from + 1, dynamicOffset - start) : "";
    const decoded = ident.decode(rawPrefix);
    const classPrefix =
      rawPrefix && ident.decode(`${rawPrefix}a`) === `${decoded}a` ? decoded : undefined;
    return [{ start: from, end: to, ...(classPrefix ? { classPrefix } : {}) }];
  });
  return dynamic.map((item, index) => ({
    ...item,
    text: dynamic.length === compound.length && index === 0 ? "*" : "",
  }));
}
