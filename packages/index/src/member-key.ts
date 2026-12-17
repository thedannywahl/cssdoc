import type { CssPart } from "@cssdoc/core";
import {
  partModifierKey,
  partPseudoKey,
  partStateKey,
  type SelectorKey,
} from "@cssdoc/core/selectors";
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
  return surfaceKey("part-pseudo-element", partPseudoKey(part, pseudo));
}

/**
 * Builds an owner-aware span key from a part and state CSS identities.
 *
 * @param part - Owning part.
 * @param state - Part-owned state.
 * @returns The key, or undefined when either selector identity is invalid.
 */
export function partStateMemberKey(
  part: CssPart,
  state: NonNullable<CssPart["states"]>[number],
): string | undefined {
  return surfaceKey("part-state", partStateKey(part, state));
}

/**
 * Builds an owner-aware span key from a part and modifier CSS identities.
 *
 * @param part - Owning part.
 * @param modifier - Part-owned modifier.
 * @returns The key, or undefined when either selector identity is invalid.
 */
export function partModifierMemberKey(
  part: CssPart,
  modifier: NonNullable<CssPart["modifiers"]>[number],
): string | undefined {
  return surfaceKey("part-modifier", partModifierKey(part, modifier));
}

/** Formats an owner-aware member key only for a valid identity. */
function surfaceKey(kind: string, identity: SelectorKey): string | undefined {
  return identity.status === "valid" ? `${kind}:${identity.key}` : undefined;
}

/** Removes one leading class-selector dot. */
export const stripDot = (name: string): string =>
  name.startsWith(DOT_CHAR) ? name.slice(1) : name;
