import type { ToJsonSchema } from "arktype";

import type { StructureNode } from "./model.ts";

/** Matches cardinality values supported by the serialized structure model. */
const STORED_CARDINALITY = /^(?:optional|many|one-or-more|max-\d+|one-or-more-max-\d+)$/;

/** Checks that a model array contains no duplicate values. */
export function uniqueItems(items: readonly unknown[]): boolean {
  return new Set(items).size === items.length;
}

/** Checks a half-open source range without rounding unsafe integers. */
export function validSelectorContextRange(value: { start: number; end: number }): boolean {
  return (
    Number.isSafeInteger(value.start) && Number.isSafeInteger(value.end) && value.end > value.start
  );
}

/** Narrows a string to a supported serialized structure cardinality. */
export function isCardinality(value: string): value is NonNullable<StructureNode["cardinality"]> {
  return STORED_CARDINALITY.test(value);
}

/** Exports only model constraints that have a faithful representation in draft-07. */
export const modelJsonSchemaFallback: ToJsonSchema.FallbackObject = {
  unit: (context) => {
    // undefined union branches accept no JSON values; optional omission remains valid.
    if (context.unit === undefined) return { not: {} };
    throw new TypeError("Cannot export a non-JSON model value");
  },
  predicate: (context) => {
    const { predicate, base } = context;
    if (predicate === uniqueItems && "type" in base && base.type === "array") {
      return { ...base, uniqueItems: true };
    }
    if (predicate === isCardinality && "type" in base && base.type === "string") {
      return { ...base, pattern: STORED_CARDINALITY.source };
    }
    // JSON numbers are finite; this predicate doesn't add a JSON Schema constraint.
    if (predicate === Number.isFinite && "type" in base && base.type === "number") {
      return base;
    }
    // Draft-07 cannot compare sibling properties or enforce safe integer precision.
    if (predicate === validSelectorContextRange) return base;
    throw new TypeError("Cannot export an unrecognized model predicate to JSON Schema");
  },
};
