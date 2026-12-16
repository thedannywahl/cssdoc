import type { CssNode } from "css-tree";

import type { CssInterpolationRange } from "./model.ts";
import { selectorBranches } from "./selector-classes.ts";

/** Bounds expansion so large unions remain conservative families instead of blocking the editor. */
export const MAX_LITERAL_SELECTORS = 256;

/** Expands the literal ranges within a single class while retaining static source text. */
function expandLiteralClass(
  selector: string,
  sourceStart: number,
  start: number,
  end: number,
  ranges: readonly CssInterpolationRange[],
): string[] | undefined {
  const multipleAlternatives =
    ranges.filter((range) => range.kind === "literals" && new Set(range.values).size > 1).length >
    1;
  if (multipleAlternatives) return undefined;
  let cursor = start;
  let results = [""];
  for (const range of ranges) {
    if (range.kind !== "literal" && range.kind !== "literals") return undefined;
    const values = range.kind === "literal" ? [range.value] : [...new Set(range.values)];
    if (results.length * values.length > MAX_LITERAL_SELECTORS) return undefined;
    const staticText = selector.slice(cursor, range.start - sourceStart);
    results = results.flatMap((result) => values.map((value) => result + staticText + value));
    cursor = range.end - sourceStart;
  }
  return results.map((result) => result + selector.slice(cursor, end));
}

/** Ensures a reconstruction is exactly one CSS class selector. */
function isSingleClass(result: string): boolean {
  const branches = selectorBranches(result);
  const nodes = branches.length === 1 ? branches[0].children.toArray() : [];
  return nodes.length === 1 && nodes[0].type === "ClassSelector";
}

/** Rebuilds class selectors only when all interpolations have finite valid string values. */
export function literalClassSelectors(
  node: CssNode,
  selector: string,
  sourceStart: number,
  ranges: readonly CssInterpolationRange[],
): string[] | undefined {
  if (node.type !== "ClassSelector" || !node.loc) return undefined;
  const start = node.loc.start.offset;
  const end = node.loc.end.offset;
  if (
    ranges.length === 0 ||
    ranges.some(
      (range) =>
        (range.kind !== "literal" && range.kind !== "literals") ||
        range.start < sourceStart + start ||
        range.end > sourceStart + end,
    )
  ) {
    return undefined;
  }
  const results = expandLiteralClass(selector, sourceStart, start, end, ranges);
  return results?.every((result) => isSingleClass(result)) ? [...new Set(results)] : undefined;
}
