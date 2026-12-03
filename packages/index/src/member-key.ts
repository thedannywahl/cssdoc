import { DOT_CHAR } from "@cssdoc/regex";

import type { MemberKind } from "./model-types.ts";

/** Build a stable span key for a member. */
export function memberKey(kind: MemberKind, id = ""): string {
  return id ? `${kind}:${id}` : kind;
}

/** Removes one leading class-selector dot. */
export const stripDot = (name: string): string =>
  name.startsWith(DOT_CHAR) ? name.slice(1) : name;
