import type { CssDocReference, ReferenceMemberKind } from "@cssdoc/core";
import {
  identifierKey,
  indeterminatePreludeKeys,
  queryKey,
  scopeKey,
  selectorKey,
  supportsKey,
  type QueryKey,
  type SelectorKey,
  type SupportsKey,
} from "@cssdoc/core/selectors";

import { resolveMemberCandidates } from "./member-resolution.ts";
import type { RecordInfo, SourceSpan } from "./model-types.ts";
import {
  qualifiedSurfaceKey,
  qualifiedSurfaceSubject,
  resolveQualifiedSurface,
} from "./part-surface-reference.ts";
import type {
  SelectorMemberOccurrence,
  ReferenceSource,
  ReferenceLookupScope,
  ReferenceLookup,
  ReferenceCandidate,
  RecordReferenceResolution,
  MemberRecordResolution,
  MemberCandidatesResolution,
  PreparedMemberReference,
  OccurrenceKeyCache,
  NamedMemberCandidate,
  NamedMemberResolution,
  SelectorMemberCandidate,
  SelectorMemberResolution,
  SelectorMemberSubjectKey,
  ScopeMemberResolution,
  MediaMemberResolution,
  ContainerMemberResolution,
  SupportsMemberResolution,
} from "./reference-types.ts";

export {
  formatModifierRelationship,
  partModifierRemarks,
  resolveTargetedModifierRemarks,
  targetedModifierRemarkSpans,
} from "./targeted-remarks.ts";
export type { TargetedModifierRemark, TargetedModifierRemarks } from "./targeted-remarks.ts";
export type {
  NamedMemberOccurrence,
  SelectorMemberOccurrence,
  ReferenceSource,
  ReferenceLookupScope,
  ReferenceLookup,
  ReferenceCandidate,
  RecordReferenceResolution,
  NamedMemberCandidate,
  NamedMemberResolution,
  SelectorMemberCandidate,
  SelectorMemberResolution,
  SelectorMemberSubjectKey,
  ScopeMemberCandidate,
  ScopeMemberResolution,
  MediaMemberCandidate,
  MediaMemberResolution,
  ContainerMemberCandidate,
  ContainerMemberResolution,
  SupportsMemberCandidate,
  SupportsMemberResolution,
} from "./reference-types.ts";

/**
 * Replace one keyed workspace source with a live index.
 *
 * Occurrence maps are keyed by the old records and cannot describe the replacement.
 *
 * @param lookup - Project and provider scopes.
 * @param sourceKey - Unique key of the source to replace.
 * @param index - Live index for that source.
 * @returns A lookup containing the replacement.
 * @throws If the source key doesn't identify exactly one workspace source.
 */
export function replaceReferenceSource(
  lookup: ReferenceLookup,
  sourceKey: string,
  index: ReferenceSource["index"],
): ReferenceLookup {
  const matching = lookup.workspace.sources.filter((source) => source.sourceKey === sourceKey);
  if (matching.length !== 1) {
    throw new Error(`Expected exactly one workspace source for ${JSON.stringify(sourceKey)}.`);
  }
  const source = matching[0];
  return {
    ...lookup,
    workspace: {
      ...lookup.workspace,
      sources: lookup.workspace.sources.map((candidate) =>
        candidate === source
          ? {
              index,
              sourceKey,
              ...(source.namedMemberOccurrences
                ? { membersComplete: false }
                : { membersComplete: source.membersComplete }),
              ...(source.selectorMemberOccurrences
                ? { selectorMembersComplete: false }
                : { selectorMembersComplete: source.selectorMembersComplete }),
            }
          : candidate,
      ),
    },
  };
}

/** Adds source provenance and occurrence completeness to a record candidate. */
function referenceCandidate(
  source: ReferenceSource,
  record: RecordInfo,
  providerId: string | undefined,
): ReferenceCandidate {
  const candidate: ReferenceCandidate = { record };
  if (source.sourceKey !== undefined) candidate.sourceKey = source.sourceKey;
  if (providerId !== undefined) candidate.providerId = providerId;
  if (source.membersComplete !== undefined) candidate.membersComplete = source.membersComplete;
  if (source.namedMemberOccurrences) {
    candidate.namedMembersAvailable = source.namedMemberOccurrences.has(record);
    if (candidate.namedMembersAvailable) {
      candidate.namedMemberOccurrences = source.namedMemberOccurrences.get(record)!;
    }
  }
  if (source.selectorMemberOccurrences?.has(record)) {
    candidate.selectorMemberOccurrences = source.selectorMemberOccurrences.get(record)!;
  }
  if (source.selectorMembersComplete !== undefined) {
    candidate.selectorMembersComplete = source.selectorMembersComplete;
  }
  return candidate;
}

/** Selects records matching the reference name and optional kind. */
function matchingRecords(source: ReferenceSource, reference: CssDocReference): RecordInfo[] {
  return source.index
    .recordsForName(reference.name)
    .filter((record) => reference.kind === undefined || record.entry.kind === reference.kind);
}

/** Collects matching records and notes missing source provenance. */
function collectReferenceCandidates(
  scope: ReferenceLookupScope,
  reference: CssDocReference,
  sourceKey: string | undefined,
  providerId: string | undefined,
): { candidates: ReferenceCandidate[]; unknownSource: boolean } {
  const candidates: ReferenceCandidate[] = [];
  let unknownSource = false;
  for (const source of scope.sources) {
    if (
      sourceKey !== undefined &&
      source.sourceKey !== undefined &&
      source.sourceKey !== sourceKey
    ) {
      continue;
    }
    for (const record of matchingRecords(source, reference)) {
      if (sourceKey !== undefined && source.sourceKey === undefined) unknownSource = true;
      candidates.push(referenceCandidate(source, record, providerId));
    }
  }
  return { candidates, unknownSource };
}

/** Distinguishes an unknown provider from an unavailable provider registry. */
function unavailableProviderScope(
  providerId: string | undefined,
  providers: ReferenceLookup["providers"],
): RecordReferenceResolution {
  return providerId !== undefined && providers !== undefined
    ? { status: "unavailable", candidates: [], reason: "unknown-provider", providerId }
    : { status: "unavailable", candidates: [] };
}

/**
 * Resolve a reference's record identity without discarding duplicates.
 *
 * This resolves only the record portion; callers must separately resolve any typed member. An
 * incomplete or absent required scope is unavailable even when its known candidates appear unique.
 * A source-qualified lookup is also unavailable when a matching record lacks a source key.
 *
 * @param reference - Parsed record reference.
 * @param lookup - Explicit source provenance and scope completeness.
 * @returns A unique record, missing or ambiguous candidates, or an unavailable scope.
 */
export function resolveRecordReference(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): RecordReferenceResolution {
  const providerId = reference.scope.kind === "provider" ? reference.scope.providerId : undefined;
  const scope = providerId === undefined ? lookup.workspace : lookup.providers?.get(providerId);
  if (!scope) return unavailableProviderScope(providerId, lookup.providers);
  const sourceKey = reference.scope.kind === "workspace" ? undefined : reference.scope.sourceKey;
  const { candidates, unknownSource } = collectReferenceCandidates(
    scope,
    reference,
    sourceKey,
    providerId,
  );
  if (!scope.complete || unknownSource) return { status: "unavailable", candidates };
  if (candidates.length === 0) return { status: "missing" };
  if (candidates.length > 1) return { status: "ambiguous", candidates };
  return { status: "resolved", candidate: candidates[0] };
}

/** Resolves the owning record for a typed member reference. */
function resolveMemberRecord(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): MemberRecordResolution {
  const resolution = resolveRecordReference(reference, lookup);
  return resolution.status === "ambiguous" ? { ...resolution, stage: "record" } : resolution;
}

/** Reuses a parsed key while retaining no source occurrences after their index is released. */
function occurrenceKey<Key>(
  cache: OccurrenceKeyCache<Key>,
  occurrence: object,
  input: string,
  parseKey: (value: string) => Key,
): Key {
  const cached = cache.get(occurrence);
  if (cached?.input === input) return cached.key;
  const key = parseKey(input);
  cache.set(occurrence, { input, key });
  return key;
}

/** Validates a member subject before resolving its owning record. */
function prepareMemberReference<Key extends { status: "valid" }>(
  reference: CssDocReference,
  lookup: ReferenceLookup,
  key: Key | { status: "invalid" } | { status: "unsupported" },
): PreparedMemberReference<Key> {
  if (key.status === "invalid") return { status: "invalid-subject" };
  if (key.status === "unsupported") return { status: "unavailable", candidates: [] };
  const resolution = resolveMemberRecord(reference, lookup);
  if (resolution.status !== "resolved") return resolution;
  return { status: "resolved", candidate: resolution.candidate, key };
}

/** Resolves a member whose identity is a parsed CSS at-rule prelude. */
function resolvePreludeMember<
  Occurrence extends { prelude: string },
  Key extends { status: "valid"; key: string },
>(
  reference: CssDocReference,
  lookup: ReferenceLookup,
  subject: string,
  getOccurrences: (record: RecordInfo) => readonly Occurrence[] | undefined,
  parseKey: (input: string) => Key | { status: "invalid" } | { status: "unsupported" },
  cache: OccurrenceKeyCache<Key | { status: "invalid" } | { status: "unsupported" }>,
  isIndeterminate: (candidate: Key, subject: Key) => boolean = () => false,
):
  | Exclude<MemberRecordResolution, { status: "resolved" }>
  | { status: "invalid-subject" }
  | MemberCandidatesResolution<{ record: ReferenceCandidate; occurrence: Occurrence }> {
  const prepared = prepareMemberReference(reference, lookup, parseKey(subject));
  if (prepared.status !== "resolved") return prepared;
  const { key, candidate: record } = prepared;
  const occurrences = getOccurrences(record.record);
  if (!occurrences) return { status: "unavailable", candidates: [record] };
  const candidates: Array<{ record: ReferenceCandidate; occurrence: Occurrence }> = [];
  for (const occurrence of occurrences) {
    const candidateKey = occurrenceKey(cache, occurrence, occurrence.prelude, parseKey);
    if (candidateKey.status !== "valid") return { status: "unavailable", candidates: [record] };
    if (candidateKey.key === key.key) candidates.push({ record, occurrence });
    else if (isIndeterminate(candidateKey, key)) {
      return { status: "unavailable", candidates: [record] };
    }
  }
  return resolveMemberCandidates(candidates);
}

/** Selects modeled members for the requested named-member kind. */
function modeledNamedMembers(
  entry: RecordInfo["entry"],
  kind: ReferenceMemberKind,
): Array<NamedMemberCandidate["member"]> {
  switch (kind) {
    case "csspart":
      return entry.shadowParts;
    case "slot":
      return entry.slots;
    case "property":
      return entry.cssPropertiesDeclared;
    case "token":
      return entry.cssPropertiesConsumed;
    case "function":
      return entry.functions;
    case "keyframes":
      return entry.animations;
    default:
      return entry.layers;
  }
}

/** Finds named-member occurrences with an equivalent canonical key. */
function matchingNamedMembers(
  record: ReferenceCandidate,
  kind: ReferenceMemberKind,
  key: string[],
): NamedMemberResolution {
  const members: ReadonlyArray<{ member: NamedMemberCandidate["member"]; span?: SourceSpan }> =
    record.namedMemberOccurrences
      ? record.namedMemberOccurrences.filter((occurrence) => occurrence.kind === kind)
      : modeledNamedMembers(record.record.entry, kind).map((member) => ({ member }));
  const candidates: NamedMemberCandidate[] = [];
  for (const occurrence of members) {
    const candidateKey = identifierKey(occurrence.member.name, kind === "layer", kind === "slot");
    if (candidateKey === undefined) return { status: "unavailable", candidates: [record] };
    if (JSON.stringify(candidateKey) === JSON.stringify(key)) {
      candidates.push({
        record,
        kind,
        member: occurrence.member,
        ...(occurrence.span ? { span: occurrence.span } : {}),
      });
    }
  }
  return resolveMemberCandidates(candidates);
}

/**
 * Resolve a named typed member when its owning source retains all member occurrences.
 *
 * Selector and at-rule-prelude members aren't supported by this function. A source must establish
 * occurrence completeness, either in the model or in its supplied named-occurrence list.
 *
 * @param reference - A parsed reference with a typed member.
 * @param lookup - Explicit source provenance and completeness.
 * @returns A resolved member, missing or ambiguous candidates, an invalid subject, or unavailable.
 */
export function resolveNamedMemberReference(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): NamedMemberResolution {
  const { member } = reference;
  if (!member) return { status: "unavailable", candidates: [] };
  const { kind, subject } = member;
  const supported = ["csspart", "slot", "property", "token", "function", "keyframes", "layer"];
  if (!supported.includes(kind)) return { status: "unavailable", candidates: [] };
  const key = identifierKey(subject, kind === "layer", kind === "slot");
  if (key === undefined) return { status: "invalid-subject" };
  if (
    (kind === "property" || kind === "token" || kind === "function") &&
    (!key[0].startsWith("--") || key[0].length <= 2)
  ) {
    return { status: "invalid-subject" };
  }
  const resolution = resolveMemberRecord(reference, lookup);
  if (resolution.status !== "resolved") return resolution;
  if (
    !resolution.candidate.membersComplete ||
    resolution.candidate.namedMembersAvailable === false
  ) {
    return { status: "unavailable", candidates: [resolution.candidate] };
  }
  return matchingNamedMembers(resolution.candidate, kind, key);
}

/** Parses and normalizes a selector-backed member subject without resolving its source occurrence. */
export function normalizeSelectorMemberSubject(
  subject: string,
  kind: SelectorMemberOccurrence["kind"],
): SelectorMemberSubjectKey {
  return (
    (kind === "pseudo-element" || kind === "state" || kind === "modifier"
      ? qualifiedSurfaceKey(subject, kind)
      : undefined) ?? selectorKey(subject, kind)
  );
}

/** Classifies a selector-backed member subject without resolving it against a source index. */
export function validateSelectorMemberSubject(
  subject: string,
  kind: SelectorMemberOccurrence["kind"],
): SelectorKey["status"] {
  return normalizeSelectorMemberSubject(subject, kind).status;
}

/** Narrows member kinds to selector-backed surfaces. */
export function isSelectorMemberKind(
  kind: ReferenceMemberKind,
): kind is SelectorMemberOccurrence["kind"] {
  return (
    kind === "modifier" ||
    kind === "part" ||
    kind === "wrapper" ||
    kind === "state" ||
    kind === "pseudo-element"
  );
}

/** Selector kinds use separate caches because their normalization rules differ. */
const selectorOccurrenceKeys: Record<
  SelectorMemberOccurrence["kind"],
  OccurrenceKeyCache<SelectorKey>
> = {
  modifier: new WeakMap(),
  part: new WeakMap(),
  wrapper: new WeakMap(),
  state: new WeakMap(),
  "pseudo-element": new WeakMap(),
};

/** Finds matching selector occurrences in a complete record source. */
function resolveSelectorOccurrences(
  record: ReferenceCandidate,
  memberKind: SelectorMemberOccurrence["kind"],
  key: string,
): SelectorMemberResolution {
  if (!record.selectorMembersComplete || !record.selectorMemberOccurrences) {
    return { status: "unavailable", candidates: [record] };
  }
  const candidates: SelectorMemberCandidate[] = [];
  for (const occurrence of record.selectorMemberOccurrences) {
    if (occurrence.kind !== memberKind) continue;
    const candidateKey = occurrenceKey(
      selectorOccurrenceKeys[occurrence.kind],
      occurrence,
      occurrence.selector,
      (selector) => normalizeSelectorMemberSubject(selector, occurrence.kind),
    );
    if (candidateKey.status !== "valid") return { status: "unavailable", candidates: [record] };
    if (candidateKey.key === key) candidates.push({ record, occurrence });
  }
  return resolveMemberCandidates(candidates);
}

/**
 * Resolve a selector surface from explicit, complete occurrences rather than derived model names.
 *
 * Unsupported CSS parser forms and unavailable occurrences produce an unavailable result rather
 * than guessing whether a selector is absent or unique.
 *
 * @param reference - A parsed reference with a selector-backed typed member.
 * @param lookup - Explicit source provenance, completeness, and occurrence lists.
 * @returns A resolved surface, missing or ambiguous candidates, an invalid subject, or unavailable.
 */
export function resolveSelectorMemberReference(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): SelectorMemberResolution {
  const { member } = reference;
  if (!member || !isSelectorMemberKind(member.kind)) {
    return { status: "unavailable", candidates: [] };
  }
  const prepared = prepareMemberReference(
    reference,
    lookup,
    normalizeSelectorMemberSubject(member.subject, member.kind),
  );
  if (prepared.status !== "resolved") return prepared;
  if (
    (member.kind === "pseudo-element" || member.kind === "state" || member.kind === "modifier") &&
    qualifiedSurfaceSubject(member.subject, member.kind)
  ) {
    return resolveQualifiedSurface(prepared.candidate, member.subject, member.kind);
  }
  return resolveSelectorOccurrences(prepared.candidate, member.kind, prepared.key.key);
}

/** Cached scope prelude keys keyed by source occurrence. */
const scopeOccurrenceKeys: OccurrenceKeyCache<SelectorKey> = new WeakMap();

/**
 * Resolve a CSS scope using occurrences collected from the record's owned rules.
 *
 * A model-only index has no scope occurrence data and returns unavailable.
 *
 * @param reference - A parsed reference with a `scope(...)` member.
 * @param lookup - Explicit source provenance and scope completeness.
 * @returns A resolved scope, missing or ambiguous candidates, an invalid subject, or unavailable.
 */
export function resolveScopeMemberReference(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): ScopeMemberResolution {
  if (reference.member?.kind !== "scope") return { status: "unavailable", candidates: [] };
  return resolvePreludeMember(
    reference,
    lookup,
    reference.member.subject,
    (record) => record.scopeOccurrences,
    scopeKey,
    scopeOccurrenceKeys,
  );
}

/** Cached media prelude keys keyed by source occurrence. */
const mediaOccurrenceKeys: OccurrenceKeyCache<QueryKey> = new WeakMap();
/** Cached container prelude keys keyed by source occurrence. */
const containerOccurrenceKeys: OccurrenceKeyCache<QueryKey> = new WeakMap();
/** Cached supports prelude keys keyed by source occurrence. */
const supportsOccurrenceKeys: OccurrenceKeyCache<SupportsKey> = new WeakMap();

/**
 * Resolve a CSS media query from source-preserved occurrences.
 *
 * Unsupported prelude forms return unavailable rather than a potentially incorrect missing or
 * unique result. CSS numbers are compared without losing decimal precision.
 *
 * @param reference - A parsed reference with a `media(...)` member.
 * @param lookup - Explicit source provenance and scope completeness.
 * @returns A resolved media rule, missing or ambiguous candidates, an invalid subject, or unavailable.
 */
export function resolveMediaMemberReference(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): MediaMemberResolution {
  if (reference.member?.kind !== "media") return { status: "unavailable", candidates: [] };
  return resolvePreludeMember(
    reference,
    lookup,
    reference.member.subject,
    (record) => record.mediaOccurrences,
    (input) => queryKey(input, "media"),
    mediaOccurrenceKeys,
    (candidate, subject) => indeterminatePreludeKeys(candidate, subject, "media"),
  );
}

/**
 * Resolve a CSS container query from source-preserved occurrences.
 *
 * Unsupported prelude forms return unavailable rather than a potentially incorrect result.
 *
 * @param reference - A parsed reference with a `container(...)` member.
 * @param lookup - Explicit source provenance and lookup completeness.
 * @returns A resolved container rule, missing or ambiguous candidates, an invalid subject, or unavailable.
 */
export function resolveContainerMemberReference(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): ContainerMemberResolution {
  if (reference.member?.kind !== "container") return { status: "unavailable", candidates: [] };
  return resolvePreludeMember(
    reference,
    lookup,
    reference.member.subject,
    (record) => record.containerOccurrences,
    (input) => queryKey(input, "container"),
    containerOccurrenceKeys,
    (candidate, subject) => indeterminatePreludeKeys(candidate, subject, "container"),
  );
}

/**
 * Resolve a CSS supports query from source-preserved occurrences.
 *
 * Values whose case sensitivity can't be established don't produce a definite match or absence.
 * Unsupported query forms make the lookup unavailable.
 *
 * @param reference - A parsed reference with a `supports(...)` member.
 * @param lookup - Explicit source provenance and lookup completeness.
 * @returns A resolved supports rule, missing or ambiguous candidates, an invalid subject, or unavailable.
 */
export function resolveSupportsMemberReference(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): SupportsMemberResolution {
  if (reference.member?.kind !== "supports") return { status: "unavailable", candidates: [] };
  return resolvePreludeMember(
    reference,
    lookup,
    reference.member.subject,
    (record) => record.supportsOccurrences,
    supportsKey,
    supportsOccurrenceKeys,
    (candidate, subject) => indeterminatePreludeKeys(candidate, subject, "supports"),
  );
}
