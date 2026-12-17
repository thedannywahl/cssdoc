import type { CssPart } from "@cssdoc/core";
import { partPseudoKey } from "@cssdoc/core/selectors";
import { DOT_CHAR } from "@cssdoc/regex";

import type { MemberKind } from "./model-types.ts";

/** Build a stable span key for a member. */
export function memberKey(kind: MemberKind, id = ""): string {
  return id ? `${kind}:${id}` : kind;
}

/**
 * Builds an owner-aware span key from a part and its pseudo-element CSS identities.
 *
 * @param part - Owning part.
 * @param pseudo - Part-owned pseudo-element.
 * @returns The key, or undefined when either selector identity is invalid.
 */
export function partPseudoMemberKey(
  part: CssPart,
  pseudo: NonNullable<CssPart["pseudoElements"]>[number],
): string | undefined {
  const identity = partPseudoKey(part, pseudo);
  return identity.status === "valid" ? `part-pseudo-element:${identity.key}` : undefined;
}

/** Removes one leading class-selector dot. */
export const stripDot = (name: string): string =>
  name.startsWith(DOT_CHAR) ? name.slice(1) : name;
