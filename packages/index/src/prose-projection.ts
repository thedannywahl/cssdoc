import {
  CssDocConfiguration,
  type CssDocEntry,
  type CssDocProseLink,
  type CssDocReference,
  type DocCommentProse,
} from "@cssdoc/core";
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

import type { PublicProseContext } from "./public-model.ts";
import {
  resolveContainerMemberReference,
  resolveNamedMemberReference,
  resolveMediaMemberReference,
  resolveRecordReference,
  resolveScopeMemberReference,
  resolveSelectorMemberReference,
  resolveSupportsMemberReference,
  type ReferenceCandidate,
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
export type ResolvedProseLink = CssDocProseLink;

/** A link whose authored syntax could not be represented as a structured target. */
export interface InvalidProseLink {
  /** Inclusive offset of the invalid inline tag. */
  start: number;
  /** Exclusive offset of the invalid inline tag. */
  end: number;
  /** Syntax or target error suitable for a diagnostic. */
  error: string;
}

/** Retains the uniquely resolved record identity for later destination lookup. */
function resolvedTarget(
  reference: CssDocReference,
  candidate: ReferenceCandidate,
): CssDocReference {
  const { sourceKey } = candidate;
  const scope =
    sourceKey === undefined
      ? reference.scope
      : reference.scope.kind === "provider"
        ? { ...reference.scope, sourceKey }
        : { kind: "source" as const, sourceKey };
  return { ...reference, kind: candidate.record.entry.kind, scope };
}

/** Resolves a record or member while retaining the identity of a unique match. */
function resolveProseReference(reference: CssDocReference, lookup: ReferenceLookup) {
  if (reference.member) {
    const result = resolveVisibilityMember(reference, lookup);
    return {
      status: result.status,
      target:
        result.status === "resolved"
          ? resolvedTarget(reference, result.candidate.record)
          : reference,
    };
  }
  const result = resolveRecordReference(reference, lookup);
  return {
    status: result.status,
    target: result.status === "resolved" ? resolvedTarget(reference, result.candidate) : reference,
  };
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
  const result = resolveProseReference(reference, lookup);
  if (result.status === "invalid-subject") {
    return { invalid: { ...range, error: result.status } };
  }
  return {
    link: {
      ...range,
      label: link.label ?? reference.member?.subject.trim() ?? reference.name,
      target: result.target,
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

/** An invalid authored link and its path in an entry. */
export interface EntryLinkDiagnostic extends InvalidProseLink {
  /** Model path of the original prose body. */
  path: string;
}

/**
 * Attach structured links to an entry's authored prose without changing its text.
 *
 * This is an authoring model. Public output must project both text and structured targets.
 *
 * @param entry - Original or merged record.
 * @param lookupFor - Selects the lookup belonging to each prose body's author.
 * @param configuration - Active inline-tag vocabulary.
 * @returns A copied entry and any invalid link syntax.
 */
export function resolveEntryProseLinks(
  entry: CssDocEntry,
  lookupFor: (context: PublicProseContext) => ReferenceLookup,
  configuration?: CssDocConfiguration,
): { entry: CssDocEntry; invalid: EntryLinkDiagnostic[] } {
  const invalid: EntryLinkDiagnostic[] = [];
  const resolveBody = <T extends Omit<DocCommentProse, "exampleIndex">>(
    body: T,
    path: string,
    origin = body.inheritedFrom,
  ): T => {
    const lookup = lookupFor({
      entry,
      path,
      inheritedFrom: origin?.name,
      inheritedFromFile: origin?.file,
      ...(origin?.providerId ? { inheritedFromProvider: origin.providerId } : {}),
    });
    const result = resolveProseLinks(body.text, body.mode, lookup, configuration);
    invalid.push(...result.invalid.map((diagnostic) => ({ ...diagnostic, path })));
    const links = result.links.map((link) => rebaseAuthorLink(link, origin?.providerId));
    return { ...body, links };
  };
  return {
    entry: {
      ...entry,
      ...(entry.prose
        ? { prose: entry.prose.map((body, index) => resolveBody(body, `prose[${index}]`)) }
        : {}),
      examples: entry.examples.map((example, index) => ({
        ...example,
        ...(example.prose
          ? {
              prose: resolveBody(
                example.prose,
                `examples[${index}].prose`,
                example.inheritedFrom ?? example.prose.inheritedFrom,
              ),
            }
          : {}),
      })),
    },
    invalid,
  };
}

/** Identifies provider-local references in the consumer's portable scope. */
function rebaseAuthorLink(link: ResolvedProseLink, providerId?: string): ResolvedProseLink {
  if (!providerId || "url" in link.target || link.target.scope.kind === "provider") return link;
  const sourceKey = link.target.scope.kind === "source" ? link.target.scope.sourceKey : undefined;
  return {
    ...link,
    target: {
      ...link.target,
      scope: { kind: "provider", providerId, ...(sourceKey ? { sourceKey } : {}) },
    },
  };
}

/** Determines whether a resolved link can retain its target in public output. */
function publicLinkTarget(
  link: ResolvedProseLink,
  lookup: ReferenceLookup,
  providerId: string | undefined,
): ResolvedProseLink["target"] | undefined {
  if (link.status !== "resolved") return undefined;
  if ("url" in link.target) return link.target;
  const reference = link.target;
  if (referenceVisibility(reference, lookup) !== "public") return undefined;
  if (!providerId) return reference;
  if (reference.scope.kind === "provider") return undefined;
  return {
    ...reference,
    scope: {
      kind: "provider",
      providerId,
      ...(reference.scope.kind === "source" ? { sourceKey: reference.scope.sourceKey } : {}),
    },
  };
}

/** Reads the authored label of a resolved link, failing if its source tag is inconsistent. */
function resolvedLinkLabel(
  text: string,
  tag: ReturnType<typeof scanInlineTagsOutsideCode>[number] | undefined,
): string | undefined {
  if (!tag) throw new Error("Resolved link is missing its authored tag.");
  const parsed = parseInlineLink(text, tag);
  if (!parsed.ok) throw new Error("Resolved link has invalid authored syntax.");
  return parsed.label;
}

/** Keeps unavailable targets as literal prose rather than exposing their identities. */
function literalLinkText(
  link: ResolvedProseLink,
  authoredLabel: string | undefined,
  literalText: ((text: string) => string) | undefined,
): string {
  const label = authoredLabel ?? (link.status === "missing" ? link.label : "reference");
  return literalText?.(label) ?? label;
}

/**
 * Project links and rebase their offsets after private or unavailable targets become labels.
 *
 * A provider's unqualified references are rebased to its consumer-side provider ID. References
 * to another provider can't be safely rebased and are retained only as literal labels.
 *
 * @param text - Authored prose.
 * @param mode - Effective prose mode.
 * @param lookup - Lookup in the author's source context.
 * @param options - Optional provider identity, vocabulary, and literal-text encoding.
 * @returns Public prose and its remaining structured links.
 */
export function projectResolvedProse(
  text: string,
  mode: "plain" | "markdown",
  lookup: ReferenceLookup,
  options: {
    providerId?: string;
    configuration?: CssDocConfiguration;
    literalText?: (text: string) => string;
  } = {},
): { text: string; links: ResolvedProseLink[] } {
  const configuration = options.configuration ?? new CssDocConfiguration();
  const { links } = resolveProseLinks(text, mode, lookup, configuration);
  const protectedRanges =
    mode === "markdown" ? markdownCodeRanges(text, configuration) : fencedProseRanges(text);
  const tags = new Map(
    scanInlineTagsOutsideCode(text, protectedRanges, configuration)
      .filter((tag) => tag.tag === "link")
      .map((tag) => [tag.start, tag]),
  );
  const publicLinks: ResolvedProseLink[] = [];
  let cursor = 0;
  let output = "";
  for (const link of links) {
    output += text.slice(cursor, link.start);
    const authoredLabel = resolvedLinkLabel(text, tags.get(link.start));
    const target = publicLinkTarget(link, lookup, options.providerId);
    if (target) {
      const start = output.length;
      output += text.slice(link.start, link.end);
      publicLinks.push({ ...link, start, end: output.length, target });
    } else {
      output += literalLinkText(link, authoredLabel, options.literalText);
    }
    cursor = link.end;
  }
  output += text.slice(cursor);
  return { text: output, links: publicLinks };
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
