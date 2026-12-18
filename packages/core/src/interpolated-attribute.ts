import type { CssNode } from "css-tree";
import { ident, string } from "css-tree/utils";

import type { CssInterpolationRange } from "./model.ts";
import type { ModifierMatcher } from "./modifier.ts";

/** Limits value families to exact, case-sensitive attribute modifiers. */
function isEligibleAttribute(
  node: CssNode,
  matcher: ModifierMatcher,
): node is Extract<CssNode, { type: "AttributeSelector" }> {
  return (
    matcher.convention.structure === "attribute" &&
    node.type === "AttributeSelector" &&
    node.matcher === "=" &&
    !node.flags
  );
}

/** Rejects prefixes whose escape could consume the interpolated value. */
function stableValuePrefix(raw: string, quoted: boolean): string | undefined {
  const decode = (value: string): string => (quoted ? string.decode(value) : ident.decode(value));
  const prefix = decode(raw);
  return decode(`${raw}a`) === `${prefix}a` && ident.encode(prefix) === prefix ? prefix : undefined;
}

/** Builds a test selector and a family for a stable attribute name and value prefix. */
export function interpolatedAttributeCandidate(
  node: CssNode,
  selector: string,
  sourceStart: number,
  ranges: readonly CssInterpolationRange[],
  matcher: ModifierMatcher,
): { candidate: string; selector: string; family: string } | undefined {
  if (!isEligibleAttribute(node, matcher) || !node.value?.loc || !node.name.loc) {
    return undefined;
  }
  const quoted = node.value.type === "String";
  const valueStart = node.value.loc.start.offset + (quoted ? 1 : 0);
  const valueEnd = node.value.loc.end.offset - (quoted ? 1 : 0);
  if (
    ranges.length === 0 ||
    ranges.some(
      (range) => range.start < sourceStart + valueStart || range.end > sourceStart + valueEnd,
    )
  ) {
    return undefined;
  }
  const rawPrefix = selector.slice(valueStart, ranges[0].start - sourceStart);
  const prefix = stableValuePrefix(rawPrefix, quoted);
  if (prefix === undefined) return undefined;
  const attribute = selector.slice(node.name.loc.start.offset, node.name.loc.end.offset);
  let marker = "cssdocinterpolation";
  while (selector.includes(marker)) marker += "x";
  const token = `[${attribute}=${string.encode(`${prefix}${marker}`)}]`;
  const family = matcher.normalizeMember(`[${attribute}=${string.encode(`${prefix}*`)}]`);
  return { selector: token, candidate: matcher.normalizeMember(token), family };
}
