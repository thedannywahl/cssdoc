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

/** Returns the content range when a template belongs to a scanner-recognized region. */
export function javascriptTemplateRegion(
  node: unknown,
  regions: ReadonlySet<string>,
): { start: number; end: number } | undefined {
  if (!isEstreeNode(node)) return undefined;
  const range = nodeRange(node);
  if (!range) return undefined;
  const start = range.start + 1;
  const end = range.end - 1;
  return regions.has(`${start}:${end}`) ? { start, end } : undefined;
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
  if (!javascriptTemplateRegion(node, regions)) return [];
  return node.expressions.flatMap((expression: unknown) => {
    if (!isEstreeNode(expression)) return [];
    const span = nodeRange(expression);
    if (!span) return [];
    const range = containingInterpolation(projection, span);
    return range ? [{ expression, start: range.start, end: range.end }] : [];
  });
}
