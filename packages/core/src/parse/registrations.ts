import type { AtRule, Root } from "postcss";

import { hasDynamicAtRulePrelude } from "../interpolation.ts";
import type { CssPropertyDeclared, ParseOptions } from "../model.ts";
import { readCssPropertyRegistration } from "./collectors.ts";

/** Returns the index of the first region end after a source position. */
export function registrationRegion(
  offset: number | undefined,
  ends: readonly number[] = [],
): number {
  if (offset === undefined) return 0;
  const index = ends.findIndex((end) => end > offset);
  return index === -1 ? ends.length : index;
}

/** Ensures a registration is wholly contained in its source region. */
function propertyRegion(node: AtRule, ends: readonly number[] | undefined): number {
  const offset = node.source?.start?.offset;
  if (ends?.length && offset === undefined) {
    throw new TypeError(
      "Record end offsets require source offsets for CSS property registrations.",
    );
  }
  const region = registrationRegion(offset, ends);
  const end = ends?.[region];
  if (
    end !== undefined &&
    (node.source?.end?.offset === undefined || node.source.end.offset > end)
  ) {
    throw new TypeError("A CSS property registration crosses a record end offset.");
  }
  return region;
}

/** Groups property registrations by embedded region while preserving standalone stylesheet behavior. */
export function stylesheetRegistrations(
  root: Root,
  options: ParseOptions,
): Map<number, Map<string, CssPropertyDeclared>> {
  const registrations = new Map<number, Map<string, CssPropertyDeclared>>();
  root.walkAtRules("property", (node) => {
    if (hasDynamicAtRulePrelude(node, options.interpolations)) return;
    const region = propertyRegion(node, options.recordEndOffsets);
    const group = registrations.get(region) ?? new Map<string, CssPropertyDeclared>();
    const property = readCssPropertyRegistration(node, options.interpolations);
    group.set(property.name, property);
    registrations.set(region, group);
  });
  return registrations;
}
