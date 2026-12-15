import type { CssNode } from "css-tree";

import type { CssInterpolationRange } from "./model.ts";
import { selectorBranches } from "./selector-classes.ts";

/** Rebuilds one class selector only when its interpolations are all known string literals. */
export function literalClassSelector(
  node: CssNode,
  selector: string,
  sourceStart: number,
  ranges: readonly CssInterpolationRange[],
): string | undefined {
  if (node.type !== "ClassSelector" || !node.loc) return undefined;
  const start = node.loc.start.offset;
  const end = node.loc.end.offset;
  if (
    ranges.length === 0 ||
    ranges.some(
      (range) =>
        range.kind !== "literal" ||
        range.start < sourceStart + start ||
        range.end > sourceStart + end,
    )
  ) {
    return undefined;
  }
  let cursor = start;
  let result = "";
  for (const range of ranges) {
    if (range.kind !== "literal") return undefined;
    result += selector.slice(cursor, range.start - sourceStart) + range.value;
    cursor = range.end - sourceStart;
  }
  result += selector.slice(cursor, end);
  const branches = selectorBranches(result);
  const nodes = branches.length === 1 ? branches[0].children.toArray() : [];
  return nodes.length === 1 && nodes[0].type === "ClassSelector" ? result : undefined;
}
