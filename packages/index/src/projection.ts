import type { CssDocConfiguration, CssDocReference } from "@cssdoc/core";
import { projectPrivateLinks, type PublicProseProjection } from "@cssdoc/core/prose";

import {
  resolveContainerMemberReference,
  resolveNamedMemberReference,
  resolveMediaMemberReference,
  resolveRecordReference,
  resolveScopeMemberReference,
  resolveSelectorMemberReference,
  resolveSupportsMemberReference,
  type ReferenceLookup,
} from "./reference.ts";

/** Checks whether a member kind resolves through selector-derived member metadata. */
function selectorMember(kind: NonNullable<CssDocReference["member"]>["kind"]): boolean {
  return ["modifier", "part", "wrapper", "state", "pseudo-element"].includes(kind);
}

/** Dispatches member visibility lookups to the resolver for their reference kind. */
function resolveVisibilityMember(reference: CssDocReference, lookup: ReferenceLookup) {
  switch (reference.member?.kind) {
    case "scope":
      return resolveScopeMemberReference(reference, lookup);
    case "media":
      return resolveMediaMemberReference(reference, lookup);
    case "container":
      return resolveContainerMemberReference(reference, lookup);
    case "supports":
      return resolveSupportsMemberReference(reference, lookup);
    case "modifier":
    case "part":
    case "wrapper":
    case "state":
    case "pseudo-element":
      return resolveSelectorMemberReference(reference, lookup);
    default:
      return resolveNamedMemberReference(reference, lookup);
  }
}

/** Resolves record visibility, treating unresolved record-like names as unavailable. */
function recordVisibility(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): "public" | "private" | "unavailable" {
  if (reference.name.startsWith("-") || reference.name.includes("--")) return "public";
  const result = resolveRecordReference(reference, lookup);
  if (result.status !== "resolved") return "unavailable";
  return result.candidate.record.entry.visibility === "internal" ? "private" : "public";
}

/**
 * Determine a reference's visibility using its complete source and provider lookup context.
 *
 * Missing, ambiguous, unsupported, or incomplete targets are unavailable, not public.
 *
 * @param reference - The authored structured reference.
 * @param lookup - The original prose's source and provider lookup context.
 * @returns The resolved visibility or unavailable if the target cannot be established.
 */
export function referenceVisibility(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): "public" | "private" | "unavailable" {
  const { member } = reference;
  if (!member) return recordVisibility(reference, lookup);
  const record = resolveRecordReference(reference, lookup);
  if (record.status !== "resolved") return "unavailable";
  const result = resolveVisibilityMember(reference, lookup);
  if (result.status !== "resolved") {
    const memberComplete = selectorMember(member.kind)
      ? record.candidate.selectorMembersComplete
      : record.candidate.membersComplete;
    if (memberComplete !== undefined) return "unavailable";
    return record.candidate.record.entry.visibility === "internal" ? "unavailable" : "public";
  }
  return result.candidate.record.record.entry.visibility === "internal" ? "private" : "public";
}

/**
 * Project private-target links in prose using the source's reference lookup.
 *
 * Callers must handle the returned unavailable flag before publishing the result. Inherited prose
 * must use its original source's lookup, not the inheriting record's lookup.
 *
 * @param text - Authored prose.
 * @param mode - Effective prose mode.
 * @param lookup - The original prose's source and provider lookup context.
 * @param configuration - Active inline-tag vocabulary.
 * @returns Public prose fragments and lookup availability.
 */
export function projectPrivateLinksInLookup(
  text: string,
  mode: "plain" | "markdown",
  lookup: ReferenceLookup,
  configuration?: CssDocConfiguration,
): PublicProseProjection {
  return projectPrivateLinks(
    text,
    mode,
    (reference) => referenceVisibility(reference, lookup),
    configuration,
  );
}
