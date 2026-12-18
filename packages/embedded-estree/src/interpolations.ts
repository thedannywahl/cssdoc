import { containingInterpolation, type CssProjection } from "@cssdoc/embedded";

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
