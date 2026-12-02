import { ASTERISK_CHAR, type NamedRegExp } from "@cssdoc/regex";
import { HTML_ELEMENT_GROUPS } from "@cssdoc/spec";

import type { CaptureNames } from "./generated/regex-capture-names.ts";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Parses an element name in a selection term. */
const ELEMENT_TAG = /^<?\s*(?<name>[a-z][a-z0-9-]*)\s*>?$/u as NamedRegExp<
  CaptureNames["element.ELEMENT_TAG"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/**
 * Parses one wildcard, element group, or element-name constraint.
 *
 * @param token - An element selection without a leading negation.
 * @returns The parsed selection, or `undefined` if it is invalid.
 */
export function parseElementToken(
  token: string,
):
  | { kind: "any" }
  | { kind: "group"; alias: string; members: readonly string[] }
  | { kind: "tag"; name: string }
  | undefined {
  const trimmed = token.trim().toLowerCase();
  if (!trimmed) return undefined;
  if (trimmed === ASTERISK_CHAR || trimmed === "any") return { kind: "any" };
  const group = Object.hasOwn(HTML_ELEMENT_GROUPS, trimmed)
    ? HTML_ELEMENT_GROUPS[trimmed]
    : undefined;
  if (group !== undefined) return { kind: "group", alias: trimmed, members: group };
  const match = ELEMENT_TAG.exec(trimmed);
  return match?.groups.name ? { kind: "tag", name: match.groups.name } : undefined;
}
