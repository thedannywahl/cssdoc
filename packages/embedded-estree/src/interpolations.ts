import type { CssProjection } from "@cssdoc/embedded";

import { isEstreeNode, nodeRange, type EstreeNode } from "./estree.ts";

/** Indexes scanner-recognized JavaScript CSS content ranges. */
export function javascriptRegionKeys(projection: CssProjection): Set<string> {
  return new Set(
    projection.regions
      ?.filter(({ host }) => host === "js")
      .map(({ start, end }) => `${start}:${end}`),
  );
}

/** A scanner-owned interpolation and its direct expression. */
export interface InterpolationUse {
  expression: EstreeNode;
  start: number;
  end: number;
}

/** Finds the scanner range containing an expression in ordered, non-overlapping ranges. */
function containingInterpolation(
  projection: CssProjection,
  span: { start: number; end: number },
): CssProjection["interpolations"][number] | undefined {
  const { interpolations } = projection;
  let low = 0;
  let high = interpolations.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (interpolations[middle].start <= span.start) low = middle + 1;
    else high = middle;
  }
  if (low === 0) return undefined;
  const range = interpolations[low - 1];
  return range.end >= span.end ? range : undefined;
}

/** Associates direct template expressions with scanner-owned interpolation ranges. */
export function templateInterpolations(
  node: EstreeNode,
  projection: CssProjection,
  regions: ReadonlySet<string>,
): InterpolationUse[] {
  if (node.type !== "TemplateLiteral" || !Array.isArray(node.expressions)) return [];
  const template = nodeRange(node);
  if (!template || !regions.has(`${template.start + 1}:${template.end - 1}`)) {
    return [];
  }
  return node.expressions.flatMap((expression: unknown) => {
    if (!isEstreeNode(expression)) return [];
    const span = nodeRange(expression);
    if (!span) return [];
    const range = containingInterpolation(projection, span);
    return range ? [{ expression, start: range.start, end: range.end }] : [];
  });
}
