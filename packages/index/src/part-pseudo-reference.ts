import { parsePartPseudoArg, type CssPart } from "@cssdoc/core/lite";
import {
  partPseudoKey,
  resolvePartPseudoSubject,
  selectorKey,
  type SelectorKey,
} from "@cssdoc/core/selectors";

import { resolveMemberCandidates } from "./member-resolution.ts";
import type {
  ReferenceCandidate,
  SelectorMemberCandidate,
  SelectorMemberOccurrence,
  SelectorMemberResolution,
} from "./reference-types.ts";

/** Parses a complete qualified pseudo subject without consuming prose or metadata. */
export function qualifiedPseudoSubject(subject: string): ReturnType<typeof parsePartPseudoArg> {
  const parsed = parsePartPseudoArg(subject);
  return parsed?.selector === subject.trim() ? parsed : undefined;
}

/** Normalizes an authored owner selector and pseudo as an owner-aware selector key. */
export function qualifiedPseudoKey(subject: string): SelectorKey | undefined {
  const parsed = qualifiedPseudoSubject(subject);
  if (!parsed) return undefined;
  const owner = selectorKey(parsed.owner, "part");
  if (owner.status !== "valid") return owner;
  return partPseudoKey({ name: "", selector: parsed.owner }, { name: parsed.pseudo });
}

/** Resolves a qualified pseudo against complete source occurrences and documented part owners. */
export function resolveQualifiedPseudo(
  record: ReferenceCandidate,
  subject: string,
): SelectorMemberResolution {
  if (!record.selectorMembersComplete || !record.selectorMemberOccurrences) {
    return { status: "unavailable", candidates: [record] };
  }
  const parsed = qualifiedPseudoSubject(subject);
  if (!parsed) return { status: "invalid-subject" };
  const { parts } = record.record.entry;
  const resolution = resolvePartPseudoSubject(parts, parsed.owner, parsed.pseudo);
  const keys = matchingPseudoKeys(parts, parsed.owner, parsed.pseudo);
  const direct = qualifiedPseudoKey(subject);
  if (keys.length === 0 && direct?.status === "valid") keys.push(direct.key);
  const candidates = matchingOccurrences(record, record.selectorMemberOccurrences, keys);
  if (!candidates) return { status: "unavailable", candidates: [record] };
  if (resolution.status === "ambiguous") {
    return { status: "ambiguous", stage: "member", candidates };
  }
  return resolveMemberCandidates(candidates);
}

/** Finds each owner's CSS identity, retaining duplicate owners for ambiguity detection. */
function matchingPseudoKeys(parts: readonly CssPart[], owner: string, pseudo: string): string[] {
  const keys: string[] = [];
  for (const part of parts) {
    const resolved = resolvePartPseudoSubject([part], owner, pseudo);
    if (resolved.status !== "resolved") continue;
    const key = partPseudoKey(resolved.part, resolved.pseudo);
    if (key.status === "valid") keys.push(key.key);
  }
  return keys;
}

/** Matches complete occurrences against owner identities, retaining unsupported evidence as unknown. */
function matchingOccurrences(
  record: ReferenceCandidate,
  occurrences: readonly SelectorMemberOccurrence[],
  keys: readonly string[],
): SelectorMemberCandidate[] | undefined {
  const candidates: SelectorMemberCandidate[] = [];
  for (const occurrence of occurrences) {
    if (occurrence.kind !== "pseudo-element") continue;
    const key =
      qualifiedPseudoKey(occurrence.selector) ?? selectorKey(occurrence.selector, "pseudo-element");
    if (key.status !== "valid") return undefined;
    candidates.push(
      ...keys.filter((ownerKey) => key.key === ownerKey).map(() => ({ record, occurrence })),
    );
  }
  return candidates;
}
