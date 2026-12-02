import { CssDocConfiguration, type CssDocReference } from "@cssdoc/core";
import {
  fencedProseRanges,
  parseInlineLink,
  parseReference,
  scanInlineTagsOutsideCode,
  type InlineTag,
} from "@cssdoc/core/lite";
import {
  markdownCodeRanges,
  projectPrivateLinks,
  type PublicProseProjection,
} from "@cssdoc/core/prose";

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

/** A link resolved in the context of its authored prose. Offsets are UTF-16. */
export interface ResolvedProseLink {
  /** Inclusive offset of the inline tag within its prose. */
  start: number;
  /** Exclusive offset of the inline tag within its prose. */
  end: number;
  /** Authored label or default display text. */
  label: string;
  /** Portable record reference or URL, without a renderer-specific href. */
  target: CssDocReference | { url: string };
  /** Resolution outcome within the supplied lookup. */
  status: "resolved" | "missing" | "ambiguous" | "unavailable";
}

/** A link whose authored syntax could not be represented as a structured target. */
export interface InvalidProseLink {
  /** Inclusive offset of the invalid inline tag. */
  start: number;
  /** Exclusive offset of the invalid inline tag. */
  end: number;
  /** Syntax or target error suitable for a diagnostic. */
  error: string;
}

/** Resolves one parsed tag or retains its invalid syntax for diagnostics. */
function resolveProseLink(
  text: string,
  tag: InlineTag,
  lookup: ReferenceLookup,
): { link: ResolvedProseLink } | { invalid: InvalidProseLink } {
  const range = { start: tag.start, end: tag.end };
  const link = parseInlineLink(text, tag);
  if (!link.ok) return { invalid: { ...range, error: link.error } };
  if (link.target.kind === "url") {
    return {
      link: {
        ...range,
        label: link.label ?? link.target.value,
        target: { url: link.target.value },
        status: "resolved",
      },
    };
  }
  const parsed = parseReference(link.target.value);
  if (!parsed.ok) return { invalid: { ...range, error: parsed.error } };
  const { reference } = parsed;
  const result = reference.member
    ? resolveVisibilityMember(reference, lookup)
    : resolveRecordReference(reference, lookup);
  if (result.status === "invalid-subject") {
    return { invalid: { ...range, error: result.status } };
  }
  return {
    link: {
      ...range,
      label: link.label ?? reference.member?.subject.trim() ?? reference.name,
      target: reference,
      status: result.status,
    },
  };
}

/**
 * Resolve links once in their original lookup context, preserving offsets and invalid syntax.
 *
 * This is an authoring result, not a public projection: callers must still remove private targets.
 *
 * @param text - Authored prose.
 * @param mode - Effective prose mode.
 * @param lookup - Original source and provider scopes.
 * @param configuration - Active inline-tag vocabulary.
 * @returns Resolved links and invalid link syntax.
 */
export function resolveProseLinks(
  text: string,
  mode: "plain" | "markdown",
  lookup: ReferenceLookup,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
): { links: ResolvedProseLink[]; invalid: InvalidProseLink[] } {
  const protectedRanges =
    mode === "markdown" ? markdownCodeRanges(text, configuration) : fencedProseRanges(text);
  const links: ResolvedProseLink[] = [];
  const invalid: InvalidProseLink[] = [];
  for (const tag of scanInlineTagsOutsideCode(text, protectedRanges, configuration)) {
    if (tag.tag !== "link") continue;
    const result = resolveProseLink(text, tag, lookup);
    if ("link" in result) links.push(result.link);
    else invalid.push(result.invalid);
  }
  return { links, invalid };
}

/** Resolves record visibility, treating unresolved record-like names as unavailable. */
function recordVisibility(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): "public" | "private" | "unavailable" {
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
  const result = resolveVisibilityMember(reference, lookup);
  if (result.status !== "resolved") return "unavailable";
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
