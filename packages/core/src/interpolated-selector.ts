import type { CssNode } from "css-tree";
import { ident } from "css-tree/utils";
import { list, type Rule } from "postcss";

import { interpolatedAttributeCandidate } from "./interpolated-attribute.ts";
import { hasDynamicRuleSelector, interpolationsInRange } from "./interpolation.ts";
import { literalClassSelectors, MAX_LITERAL_SELECTORS } from "./literal-selector.ts";
import type { CssInterpolationRange } from "./model.ts";
import type { ModifierHit, ModifierMatcher } from "./modifier.ts";
import { selectorElements, selectorPartClassNames } from "./part-identity.ts";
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
  if (!analysis.replacements) return "";
  let selectors = [analysis.selector];
  for (const replacement of [...analysis.replacements].reverse()) {
    const variants = replacement.literals ?? [replacement.text];
    selectors = selectors.flatMap((selector) =>
      variants.map(
        (text) => selector.slice(0, replacement.start) + text + selector.slice(replacement.end),
      ),
    );
  }
  return selectors.join(", ");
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
  return replacements.flatMap((replacement) => {
    if (replacement.literals) return [];
    const attribute =
      replacement.attribute &&
      interpolatedAttributeCandidate(
        replacement.attribute.node,
        selector,
        replacement.attribute.sourceStart,
        replacement.attribute.ranges,
        matcher,
      );
    if (attribute) {
      const projected = replaceSelectorNodes(
        selector,
        replacements.map((item) =>
          item === replacement ? { ...item, text: attribute.selector } : item,
        ),
      );
      if (
        selectorModifiers(projected, base, matcher, allowScope).some(
          (hit) => hit.name === attribute.candidate,
        )
      ) {
        const { prop } = matcher.analyze(attribute.family);
        return [{ name: attribute.family, prop, pattern: true }];
      }
    }
    return modifierFamilyForNode(
      selector,
      replacements,
      replacement,
      base,
      matcher,
      allowScope,
      globalUtility,
    );
  });
}

/** Finds class-based part families without treating element modifiers as parts. */
export function dynamicPartFamilies(
  node: Rule,
  ranges: readonly CssInterpolationRange[] | undefined,
  base: string,
  matcher: ModifierMatcher,
  inScope: boolean,
  prefix: string,
): string[] {
  return dynamicClassCandidates(node, ranges).flatMap(({ candidate, projected, prefix: name }) => {
    const elements = selectorElements(projected, base, matcher);
    const element = elements.some((part) => part.name === candidate);
    const scoped =
      inScope &&
      candidate !== base &&
      (!prefix || !candidate.startsWith(prefix)) &&
      !elements.some((part) => part.modifiers.some((mod) => mod.name === candidate)) &&
      list
        .comma(projected)
        .some(
          (branch) =>
            selectorPartClassNames(branch).includes(candidate) &&
            !selectorModifiers(branch, base, matcher, true).some((mod) => mod.name === candidate),
        );
    return element || scoped ? [`${name}*`] : [];
  });
}

/** Finds dynamic modifier families attached to a statically named BEM part. */
export function dynamicPartModifierFamilies(
  node: Rule,
  ranges: readonly CssInterpolationRange[] | undefined,
  base: string,
  matcher: ModifierMatcher,
): Array<{ part: string; modifier: ModifierHit }> {
  return dynamicClassCandidates(node, ranges).flatMap(({ candidate, projected, prefix }) => {
    const name = `${prefix}*`;
    return selectorElements(projected, base, matcher).flatMap((part) =>
      part.modifiers.some((modifier) => modifier.name === candidate)
        ? [{ part: part.name, modifier: { name, ...matcher.analyze(name), pattern: true } }]
        : [],
    );
  });
}

/** Projects each dynamic class separately while retaining its proven prefix. */
function dynamicClassCandidates(
  node: Rule,
  ranges: readonly CssInterpolationRange[] | undefined,
): Array<{ prefix: string; candidate: string; projected: string }> {
  const analysis = interpolatedSelector(node, ranges);
  if (!analysis?.replacements) return [];
  const { selector, replacements } = analysis;
  return replacements.flatMap((target) => {
    if (target.literals) return [];
    const projection = projectCandidate(selector, replacements, target);
    return projection && target.classPrefix ? [{ ...projection, prefix: target.classPrefix }] : [];
  });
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
  const projection = projectCandidate(selector, replacements, target);
  if (!prefix || !projection) return [];
  const { candidate, projected } = projection;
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

/** Replaces one dynamic class with a unique, valid test identity. */
function projectCandidate(
  selector: string,
  replacements: readonly SelectorReplacement[],
  target: SelectorReplacement,
): { candidate: string; projected: string } | undefined {
  const prefix = target.classPrefix;
  if (!prefix || prefix.includes("*")) return undefined;
  let candidate = `${prefix}cssdocinterpolation`;
  while (selector.includes(ident.encode(candidate))) candidate += "x";
  const projected = replaceSelectorNodes(
    selector,
    replacements.map((item) =>
      item === target ? { ...item, text: `.${ident.encode(candidate)}` } : item,
    ),
  );
  return { candidate, projected };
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
  const combinations = replacements.reduce(
    (count, replacement) => count * (replacement.literals?.length ?? 1),
    1,
  );
  const multipleAlternatives =
    replacements.filter((replacement) => (replacement.literals?.length ?? 0) > 1).length > 1;
  return combinations <= MAX_LITERAL_SELECTORS && !multipleAlternatives
    ? replacements
    : replacements.map((replacement) =>
        (replacement.literals?.length ?? 0) > 1
          ? { ...replacement, text: replacement.fallback, literals: undefined }
          : replacement,
      );
}

/** Replacement for a dynamic node in the analysis-only selector. */
interface SelectorReplacement {
  start: number;
  end: number;
  text: string;
  fallback: string;
  literals?: string[];
  classPrefix?: string;
  attribute?: { node: CssNode; sourceStart: number; ranges: readonly CssInterpolationRange[] };
}

/** Removes dynamic nodes; a wholly unknown compound remains a universal selector. */
function dynamicCompoundNodes(
  compound: readonly CssNode[],
  selector: string,
  start: number,
  ranges: readonly CssInterpolationRange[],
): SelectorReplacement[] {
  const dynamic = compound.flatMap<Omit<SelectorReplacement, "text" | "fallback">>((item) => {
    if (!item.loc) return [];
    const from = item.loc.start.offset;
    const to = item.loc.end.offset;
    const overlaps = interpolationsInRange(start + from, start + to, ranges);
    if (overlaps.length === 0) return [];
    const dynamicOffset = Math.max(start + from, overlaps[0].start);
    const literals = literalClassSelectors(item, selector, start, overlaps);
    const rawPrefix =
      item.type === "ClassSelector" ? selector.slice(from + 1, dynamicOffset - start) : "";
    const decoded = ident.decode(rawPrefix);
    const classPrefix =
      rawPrefix && ident.decode(`${rawPrefix}a`) === `${decoded}a` ? decoded : undefined;
    return [
      {
        start: from,
        end: to,
        ...(literals ? { literals } : {}),
        ...(classPrefix ? { classPrefix } : {}),
        ...(item.type === "AttributeSelector"
          ? { attribute: { node: item, sourceStart: start, ranges: overlaps } }
          : {}),
      },
    ];
  });
  return dynamic.map((item, index) => {
    const fallback = dynamic.length === compound.length && index === 0 ? "*" : "";
    return { ...item, fallback, text: item.literals?.[0] ?? fallback };
  });
}
