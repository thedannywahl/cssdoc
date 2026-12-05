/**
 * Shared parsing and display helpers for {@link StructureNode.cardinality}. The three canonical
 * literals are a closed set; `max-<n>`/`one-or-more-max-<n>` carry an open-ended numeric bound.
 *
 * @module
 */
import { type NamedRegExp, CSSDOC_CARDINALITY_KEYWORDS } from "@cssdoc/regex";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import type { StructureNode } from "./model.ts";

/** Narrows the optional structure field to a supported cardinality value. */
type Cardinality = NonNullable<StructureNode["cardinality"]>;
/** Names the optional capture groups consumed by cardinality conversion helpers. */
type CardinalityGroups = Record<
  Extract<
    LocalCaptureNames["cardinality.STRUCTURE_CARDINALITY"],
    LocalCaptureNames["cardinality.TRAILING_CARDINALITY"]
  >,
  string | undefined
>;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Match a structure cardinality suffix at the end of a string. */
export const STRUCTURE_CARDINALITY =
  /:(?<card>(?<oomKw>one-or-more|more):max-(?<oomMax>\d+)|max-(?<max>\d+)|(?<kw>optional|opt|many|one-or-more|more))\s*$/u as NamedRegExp<
    LocalCaptureNames["cardinality.STRUCTURE_CARDINALITY"]
  >;
/** Matches a trailing cardinality and optional restriction marker in structure parameters. */
const TRAILING_CARDINALITY =
  /^(?<base>[\s\S]*?):(?:(?:one-or-more|more):max-(?<oomMax>\d+)|max-(?<max>\d+)|(?<kw>optional|opt|many|one-or-more|more))(?:\s+(?<restricted>restricted))?\s*$/u as NamedRegExp<
    LocalCaptureNames["cardinality.TRAILING_CARDINALITY"]
  >;
/** Captures the maximum from a bounded zero-or-more cardinality. */
const BOUNDED_MAX = /^max-(?<max>\d+)$/u as NamedRegExp<
  LocalCaptureNames["cardinality.BOUNDED_MAX"]
>;
/** Captures the maximum from a bounded one-or-more cardinality. */
const BOUNDED_ONE_OR_MORE_MAX = /^one-or-more-max-(?<max>\d+)$/u as NamedRegExp<
  LocalCaptureNames["cardinality.BOUNDED_ONE_OR_MORE_MAX"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Checks a bounded cardinality string against the accepted canonical forms. */
function isBoundedCardinality(value: string): value is Cardinality {
  return BOUNDED_MAX.test(value) || BOUNDED_ONE_OR_MORE_MAX.test(value);
}

/** Convert captured cardinality groups to a canonical value, if one is recognized. */
export function cardinalityFromMatch(groups: CardinalityGroups): Cardinality | undefined {
  const bounded = groups.oomMax
    ? `one-or-more-max-${groups.oomMax}`
    : groups.max
      ? `max-${groups.max}`
      : undefined;
  if (bounded !== undefined) return isBoundedCardinality(bounded) ? bounded : undefined;
  if (groups.kw && Object.hasOwn(CSSDOC_CARDINALITY_KEYWORDS, groups.kw)) {
    return CSSDOC_CARDINALITY_KEYWORDS[groups.kw];
  }
  return undefined;
}

/** Separate a trailing cardinality from structure parameters, retaining any restriction marker. */
export function splitTrailingCardinality(raw: string): {
  params: string;
  cardinality?: Cardinality;
} {
  const trimmed = raw.trim();
  const match = TRAILING_CARDINALITY.exec(trimmed);
  if (!match?.groups || !match.groups.base) return { params: trimmed };
  const card = cardinalityFromMatch(match.groups);
  if (!card) return { params: trimmed };
  const suffix = match.groups.restricted ? " restricted" : "";
  return { params: `${match.groups.base.trim()}${suffix}`.trim(), cardinality: card };
}

/** The ER-style range token for a cardinality, e.g. `0..1`, `0..n`, `1..n`, `0..2`, `1..2`. */
export function cardinalityToken(cardinality: Cardinality): string {
  switch (cardinality) {
    case "optional":
      return "0..1";
    case "many":
      return "0..n";
    case "one-or-more":
      return "1..n";
    default: {
      const boundedMax = BOUNDED_MAX.exec(cardinality);
      if (boundedMax?.groups.max !== undefined) return `0..${boundedMax.groups.max}`;
      const boundedOneOrMoreMax = BOUNDED_ONE_OR_MORE_MAX.exec(cardinality);
      if (boundedOneOrMoreMax?.groups.max !== undefined) {
        return `1..${boundedOneOrMoreMax.groups.max}`;
      }
      return cardinality;
    }
  }
}

/** Only a plain `:optional` (0..1) renders as a dashed edge in the Mermaid flowchart. */
export function cardinalityIsDashed(cardinality: Cardinality): boolean {
  return cardinality === "optional";
}
