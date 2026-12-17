import {
  parsePartModifierArg,
  parsePartPseudoArg,
  parsePartStateArg,
  type CssPart,
} from "@cssdoc/core/lite";
import {
  partModifierKey,
  partPseudoKey,
  partStateKey,
  partSurfaceKey,
  resolvePartModifierSubject,
  resolvePartPseudoSubject,
  resolvePartStateSubject,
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

/** Selector kinds that can belong to a part. */
type SurfaceKind = "pseudo-element" | "state" | "modifier";

/** Parses a complete qualified surface subject without consuming prose or metadata. */
export function qualifiedSurfaceSubject(
  subject: string,
  kind: SurfaceKind,
): { owner: string; surface: string } | undefined {
  const parsed =
    kind === "pseudo-element"
      ? parsePartPseudoArg(subject)
      : kind === "state"
        ? parsePartStateArg(subject)
        : parsePartModifierArg(subject);
  if (parsed?.selector !== subject.trim()) return undefined;
  const surface =
    "pseudo" in parsed ? parsed.pseudo : "state" in parsed ? parsed.state : parsed.modifier;
  return { owner: parsed.owner, surface };
}

/** Normalizes an authored owner selector and surface as an owner-aware selector key. */
export function qualifiedSurfaceKey(subject: string, kind: SurfaceKind): SelectorKey | undefined {
  const parsed = qualifiedSurfaceSubject(subject, kind);
  if (!parsed) return undefined;
  const owner = selectorKey(parsed.owner, "part");
  if (owner.status !== "valid") return owner;
  const part = { name: "", selector: parsed.owner };
  return kind === "pseudo-element"
    ? partPseudoKey(part, { name: parsed.surface })
    : partSurfaceKey(part, parsed.surface, kind);
}

/** Resolves a qualified surface against source occurrences and documented part owners. */
export function resolveQualifiedSurface(
  record: ReferenceCandidate,
  subject: string,
  kind: SurfaceKind,
): SelectorMemberResolution {
  if (!record.selectorMembersComplete || !record.selectorMemberOccurrences) {
    return { status: "unavailable", candidates: [record] };
  }
  const parsed = qualifiedSurfaceSubject(subject, kind);
  if (!parsed) return { status: "invalid-subject" };
  const { parts } = record.record.entry;
  const resolution = resolveSurface(parts, parsed.owner, parsed.surface, kind);
  const keys = matchingSurfaceKeys(parts, parsed.owner, parsed.surface, kind);
  const direct = qualifiedSurfaceKey(subject, kind);
  if (keys.length === 0 && direct?.status === "valid") keys.push(direct.key);
  const candidates = matchingOccurrences(record, record.selectorMemberOccurrences, keys, kind);
  if (!candidates) return { status: "unavailable", candidates: [record] };
  if (resolution.status === "ambiguous") {
    return { status: "ambiguous", stage: "member", candidates };
  }
  return resolveMemberCandidates(candidates);
}

/** Resolves an owner and surface according to its kind. */
function resolveSurface(
  parts: readonly CssPart[],
  owner: string,
  surface: string,
  kind: SurfaceKind,
) {
  if (kind === "pseudo-element") return resolvePartPseudoSubject(parts, owner, surface);
  if (kind === "state") return resolvePartStateSubject(parts, owner, surface);
  return resolvePartModifierSubject(parts, owner, surface);
}

/** Finds each owner's CSS identity, retaining duplicate owners for ambiguity detection. */
function matchingSurfaceKeys(
  parts: readonly CssPart[],
  owner: string,
  surface: string,
  kind: SurfaceKind,
): string[] {
  const keys: string[] = [];
  for (const part of parts) {
    const resolved = resolveSurface([part], owner, surface, kind);
    if (resolved.status !== "resolved") continue;
    const key =
      "pseudo" in resolved
        ? partPseudoKey(resolved.part, resolved.pseudo)
        : "state" in resolved
          ? partStateKey(resolved.part, resolved.state)
          : partModifierKey(resolved.part, resolved.modifier);
    if (key.status === "valid") keys.push(key.key);
  }
  return keys;
}

/** Matches complete occurrences against owner identities, retaining unsupported evidence as unknown. */
function matchingOccurrences(
  record: ReferenceCandidate,
  occurrences: readonly SelectorMemberOccurrence[],
  keys: readonly string[],
  kind: SurfaceKind,
): SelectorMemberCandidate[] | undefined {
  const candidates: SelectorMemberCandidate[] = [];
  for (const occurrence of occurrences) {
    if (occurrence.kind !== kind) continue;
    const key =
      qualifiedSurfaceKey(occurrence.selector, kind) ?? selectorKey(occurrence.selector, kind);
    if (key.status !== "valid") return undefined;
    candidates.push(
      ...keys.filter((ownerKey) => key.key === ownerKey).map(() => ({ record, occurrence })),
    );
  }
  return candidates;
}
