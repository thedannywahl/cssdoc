import type { AtRule, Declaration, Node, Rule } from "postcss";

import type { CssInterpolationRange } from "./model.ts";

/** Rejects invalid source ranges before processing a projected stylesheet. */
export function validateInterpolationRanges(
  css: string,
  ranges: readonly CssInterpolationRange[] | undefined,
): void {
  let previousEnd = 0;
  for (const range of ranges ?? []) {
    if (
      !Number.isSafeInteger(range.start) ||
      !Number.isSafeInteger(range.end) ||
      range.start < previousEnd ||
      range.end <= range.start ||
      range.end > css.length ||
      !validInterpolationKind(range)
    ) {
      throw new TypeError(
        "Interpolation ranges must be ordered, non-overlapping UTF-16 ranges within the input.",
      );
    }
    previousEnd = range.end;
  }
}

/** Validates the value carried by each supported interpolation kind. */
function validInterpolationKind(range: CssInterpolationRange): boolean {
  if (range.kind === "dynamic" || range.kind === "statement") return true;
  if (range.kind === "literal") return typeof range.value === "string";
  return (
    range.kind === "literals" &&
    Array.isArray(range.values) &&
    range.values.length > 0 &&
    range.values.every((value) => typeof value === "string")
  );
}

/** Whether a CSS node overlaps a dynamic host interpolation. */
export function hasDynamicInterpolation(
  node: Node,
  ranges: readonly CssInterpolationRange[] | undefined,
): boolean {
  if (!ranges?.length) return false;
  const interval = sourceInterval(node, ranges);
  return interval ? overlapsDynamicRange(interval.start, interval.end, ranges) : false;
}

/** Whether the authored property name overlaps a dynamic host interpolation. */
export function hasDynamicDeclarationName(
  node: Declaration,
  ranges: readonly CssInterpolationRange[] | undefined,
): boolean {
  if (!ranges?.length) return false;
  const start = node.source?.start?.offset;
  if (start === undefined) return missingSourceOffsets(ranges);
  return overlapsDynamicRange(start, start + node.prop.length, ranges);
}

/** Whether the authored declaration value overlaps a host interpolation. */
export function hasDynamicDeclarationValue(
  node: Declaration,
  ranges: readonly CssInterpolationRange[] | undefined,
): boolean {
  if (!ranges?.length) return false;
  const interval = sourceInterval(node, ranges);
  if (!interval) return false;
  if (node.raws.between === undefined) {
    throw new Error("The CSS parser must preserve declaration separators for interpolated input.");
  }
  const valueStart = interval.start + node.prop.length + node.raws.between.length;
  return overlapsDynamicRange(valueStart, interval.end, ranges);
}

/** Reads source offsets or rejects parsers that cannot locate interpolations. */
function sourceInterval(
  node: Node,
  ranges: readonly CssInterpolationRange[],
): { start: number; end: number } | undefined {
  const start = node.source?.start?.offset;
  const end = node.source?.end?.offset;
  if (start === undefined || end === undefined) {
    missingSourceOffsets(ranges);
    return undefined;
  }
  return { start, end };
}

/** Whether an at-rule's name or prelude overlaps a dynamic host interpolation. */
export function hasDynamicAtRulePrelude(
  node: AtRule,
  ranges: readonly CssInterpolationRange[] | undefined,
): boolean {
  if (!ranges?.length) return false;
  const start = node.source?.start?.offset;
  if (start === undefined) return missingSourceOffsets(ranges);
  const params = node.raws.params?.raw ?? node.params;
  const end =
    start +
    1 +
    node.name.length +
    (node.raws.afterName ?? " ").length +
    params.length +
    (node.raws.between ?? "").length;
  return overlapsDynamicRange(start, end, ranges);
}

/** Whether a rule's selector overlaps a dynamic host interpolation. */
export function hasDynamicRuleSelector(
  node: Rule,
  ranges: readonly CssInterpolationRange[] | undefined,
): boolean {
  if (!ranges?.length) return false;
  const start = node.source?.start?.offset;
  if (start === undefined) return missingSourceOffsets(ranges);
  const selector = node.raws.selector?.raw ?? node.selector;
  return overlapsDynamicRange(start, start + selector.length, ranges);
}

/** Checks a source interval against the sorted dynamic ranges. */
function overlapsDynamicRange(
  start: number,
  end: number,
  ranges: readonly CssInterpolationRange[],
): boolean {
  for (let index = firstRangeEndingAfter(ranges, start); index < ranges.length; index++) {
    if (ranges[index].start >= end) break;
    if (ranges[index].kind !== "statement") return true;
  }
  return false;
}

/** Finds non-statement interpolations overlapping an interval. */
export function interpolationsInRange(
  start: number,
  end: number,
  ranges: readonly CssInterpolationRange[],
): CssInterpolationRange[] {
  const found: CssInterpolationRange[] = [];
  for (let index = firstRangeEndingAfter(ranges, start); index < ranges.length; index++) {
    const range = ranges[index];
    if (range.start >= end) break;
    if (range.kind !== "statement") found.push(range);
  }
  return found;
}

/** Requires source offsets when dynamic ranges need to be matched. */
function missingSourceOffsets(ranges: readonly CssInterpolationRange[]): false {
  if (ranges.some((range) => range.kind !== "statement")) {
    throw new Error("The CSS parser must provide node offsets for interpolated input.");
  }
  return false;
}

/** Finds the first ordered range whose end is after the supplied offset. */
function firstRangeEndingAfter(ranges: readonly CssInterpolationRange[], start: number): number {
  let low = 0;
  let high = ranges.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (ranges[middle].end <= start) low = middle + 1;
    else high = middle;
  }
  return low;
}
