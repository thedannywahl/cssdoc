import type { Root, Rule } from "postcss";

import { selectorBranches } from "./selector-classes.ts";

/** A UTF-16 source interval. */
interface SourceInterval {
  start: number;
  end: number;
}

/** Finds complete type-selector spans in one rule. */
function selectorNodeIntervals(rule: Rule): string[] {
  const start = rule.source?.start?.offset;
  if (start === undefined) {
    throw new Error("The CSS parser must provide node offsets for interpolated input.");
  }
  const selector = rule.raws.selector?.raw ?? rule.selector;
  return selectorBranches(selector, true).flatMap((branch) =>
    branch.children.toArray().flatMap((node) => {
      if (node.type !== "TypeSelector") return [];
      if (!node.loc) throw new Error("The selector parser must provide node offsets.");
      return [`${start + node.loc.start.offset}:${start + node.loc.end.offset}`];
    }),
  );
}

/**
 * Select interpolation ranges occupying a complete type-selector node.
 *
 * This recognizes selector context without interpreting host expressions or assigning records.
 * Partial names, class and attribute interpolations, and nested pseudo-class arguments are not
 * treated as standalone references.
 *
 * @param root - CSS AST parsed from the same projected source as the ranges.
 * @param ranges - Host interpolation ranges.
 * @returns Input ranges that form standalone selector nodes, in input order.
 * @throws If the CSS or selector parser doesn't provide source offsets.
 */
export function standaloneSelectorInterpolations<T extends SourceInterval>(
  root: Root,
  ranges: readonly T[],
): T[] {
  const candidates = new Set(ranges.map(({ start, end }) => `${start}:${end}`));
  const matched = new Set<string>();
  root.walkRules((rule) => {
    for (const key of selectorNodeIntervals(rule)) {
      if (candidates.has(key)) matched.add(key);
    }
  });
  return ranges.filter(({ start, end }) => matched.has(`${start}:${end}`));
}
