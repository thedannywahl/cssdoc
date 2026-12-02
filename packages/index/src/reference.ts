import {
  CssDocConfiguration,
  scanInlineMetadata,
  type CssAnimation,
  type CssDocEntry,
  type CssDocProseLink,
  type CssDocReference,
  type CssFunction,
  type CssLayer,
  type CssPart,
  type CssPropertyDeclared,
  type CssSlot,
  type CssTokenConsumed,
  type ReferenceMemberKind,
} from "@cssdoc/core";
import {
  explicitModifierTarget,
  identifierKey,
  queryKey,
  scopeKey,
  selectorKey,
  supportsKey,
  type QueryKey,
  type SelectorKey,
  type SupportsKey,
} from "@cssdoc/core/selectors";

import type {
  ContainerOccurrence,
  CssDocIndex,
  MediaOccurrence,
  RecordInfo,
  ScopeOccurrence,
  SourceSpan,
  SupportsOccurrence,
} from "./index.ts";

/** Formats a modifier relationship using the caller's selector and prose conventions. */
export function formatModifierRelationship(
  relationship: { canonical?: string; target?: string; note?: string },
  selectorFor: (canonical: string) => string,
  formatTarget: (target: string) => string,
  formatNote: (note: string | undefined) => string,
): string {
  return relationship.canonical
    ? formatTarget(
        explicitModifierTarget(relationship.target) ?? selectorFor(relationship.canonical),
      )
    : formatNote(relationship.note);
}

/** Maps each supported named-member kind to its model type. */
type NamedMemberByKind = {
  csspart: CssPart;
  slot: CssSlot;
  property: CssPropertyDeclared;
  token: CssTokenConsumed;
  function: CssFunction;
  keyframes: CssAnimation;
  layer: CssLayer;
};

/** One occurrence of a named surface, before model deduplication. */
export type NamedMemberOccurrence = {
  [K in keyof NamedMemberByKind]: {
    /** Typed surface represented by this occurrence. */
    kind: K;
    /** The surface at this occurrence. */
    member: NamedMemberByKind[K];
    /** Source range of the occurrence, when available. */
    span?: SourceSpan;
  };
}[keyof NamedMemberByKind];

/** A selector-backed surface before model deduplication or documentation aliasing. */
export interface SelectorMemberOccurrence {
  /** Typed surface represented by this occurrence. */
  kind: "modifier" | "part" | "wrapper" | "state" | "pseudo-element";
  /** Original CSS selector identifying the surface. */
  selector: string;
  /** Source range of the occurrence, when available. */
  span?: SourceSpan;
}

/** Targeted deprecation or alias guidance preserved from a remarks block. */
export interface TargetedModifierRemark {
  /** Relationship that the remark describes. */
  kind: "deprecation" | "alias";
  /** Authored prose body. */
  text: string;
  /** Effective prose interpretation. */
  mode: "plain" | "markdown";
  /** Resolved links within the authored prose. */
  links?: readonly CssDocProseLink[];
  /** Source range used to keep this remark out of record-level sections. */
  span: { start: number; end: number };
}

/** Targeted modifier remarks resolved for rendering. */
export interface TargetedModifierRemarks {
  /** Guidance associated with each model modifier name. */
  byModifier: ReadonlyMap<string, readonly TargetedModifierRemark[]>;
  /** True when the effective record remarks were consumed by a valid targeted modifier remark. */
  omitRecordRemarks: boolean;
}

/** Lists source spans consumed by targeted modifier guidance. */
export function targetedModifierRemarkSpans(
  byModifier: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
): ReadonlySet<string> {
  return new Set(
    [...byModifier.values()].flatMap((remarks) =>
      remarks.map(({ span }) => `${span.start}:${span.end}`),
    ),
  );
}

/** Extracts a `{@for}` selector from one parsed remarks header. */
function targetedModifierSubject(
  header: string,
  configuration: CssDocConfiguration,
): string | undefined {
  const metadata = scanInlineMetadata(header, configuration).find((item) => item.tag === "for");
  return metadata
    ? header.slice(metadata.nameEnd, metadata.end - (metadata.closed ? 1 : 0)).trim()
    : undefined;
}

/** Checks whether one modifier has the relationship described by a targeted remark. */
function hasModifierRelationship(
  modifier: CssDocEntry["modifiers"][number],
  kind: "deprecation" | "alias",
): boolean {
  return kind === "deprecation" ? modifier.deprecated !== undefined : modifier.alias !== undefined;
}

/** Resolves a model selector to an equivalent selector key. */
function modifierSelectorKey(modifier: CssDocEntry["modifiers"][number]): SelectorKey {
  return selectorKey(modifier.selector ?? `.${modifier.name}`, "modifier");
}

/** Returns the modifier uniquely identified by a targeted remark subject. */
function resolveTargetedRemarkModifier(
  entry: CssDocEntry,
  kind: "deprecation" | "alias",
  subject: string,
): CssDocEntry["modifiers"][number] | undefined {
  const subjectKey = selectorKey(subject, "modifier");
  if (subjectKey.status !== "valid") return undefined;
  const candidates = entry.modifiers.filter((modifier) => {
    if (!hasModifierRelationship(modifier, kind)) return false;
    const key = modifierSelectorKey(modifier);
    return key.status === "valid" && key.key === subjectKey.key;
  });
  return candidates.length === 1 ? candidates[0] : undefined;
}

/** Narrows one remarks body to public targeted modifier guidance. */
function targetedRemarkKind(
  body: NonNullable<CssDocEntry["prose"]>[number],
  includePrivate: boolean,
): "deprecation" | "alias" | undefined {
  if (
    body.tag !== "remarks" ||
    body.enabled === false ||
    (body.private === true && !includePrivate)
  ) {
    return undefined;
  }
  return body.remarkKind === "deprecation" || body.remarkKind === "alias"
    ? body.remarkKind
    : undefined;
}

/**
 * Resolves valid `@remarks deprecation|alias {@for ...}` blocks to one matching modifier.
 *
 * Public-model projection removes private prose before this helper runs. When private output is
 * explicitly requested, `includePrivate` retains the corresponding targeted guidance.
 */
export function resolveTargetedModifierRemarks(
  entry: CssDocEntry,
  options: { includePrivate?: boolean; configuration?: CssDocConfiguration } = {},
): TargetedModifierRemarks {
  const configuration = options.configuration ?? new CssDocConfiguration();
  const byModifier = new Map<string, TargetedModifierRemark[]>();
  let omitRecordRemarks = false;

  for (const body of entry.prose ?? []) {
    if (
      !appendTargetedModifierRemark(
        entry,
        body,
        options.includePrivate === true,
        configuration,
        byModifier,
      )
    ) {
      continue;
    }
    if (body.field === "remarks" && entry.remarks === body.text) omitRecordRemarks = true;
  }

  return { byModifier, omitRecordRemarks };
}

/** Attaches targeted prose to a resolved modifier and reports whether it matched. */
function appendTargetedModifierRemark(
  entry: CssDocEntry,
  body: NonNullable<CssDocEntry["prose"]>[number],
  includePrivate: boolean,
  configuration: CssDocConfiguration,
  byModifier: Map<string, TargetedModifierRemark[]>,
): boolean {
  const kind = targetedRemarkKind(body, includePrivate);
  if (!kind) return false;
  const subject = targetedModifierSubject(body.header, configuration);
  if (!subject) return false;
  const modifier = resolveTargetedRemarkModifier(entry, kind, subject);
  if (modifier === undefined) return false;
  const remarks = byModifier.get(modifier.name) ?? [];
  remarks.push({
    kind,
    text: body.text,
    mode: body.mode,
    span: body.span,
    ...(body.links ? { links: body.links } : {}),
  });
  byModifier.set(modifier.name, remarks);
  return true;
}

/** One indexed source and its explicitly assigned portable source key, when available. */
export interface ReferenceSource {
  /** Index whose records are candidates in this source. */
  index: CssDocIndex;
  /** Project-relative or explicitly assigned virtual key; never inferred from an absolute path. */
  sourceKey?: string;
  /** Whether named member occurrences are complete, either in the model or the occurrence map. */
  membersComplete?: boolean;
  /**
   * Occurrences for records whose model has collapsed duplicates. When provided, a record missing
   * from this map has unavailable members; use an empty list if it has no named surfaces.
   */
  namedMemberOccurrences?: ReadonlyMap<RecordInfo, readonly NamedMemberOccurrence[]>;
  /**
   * Selector occurrences, keyed by the source index's records. An absent record is unavailable,
   * not empty; provide an empty list for a complete record with no selector-backed surfaces.
   */
  selectorMemberOccurrences?: ReadonlyMap<RecordInfo, readonly SelectorMemberOccurrence[]>;
  /** Whether the selector occurrence map contains every relevant occurrence. Defaults to false. */
  selectorMembersComplete?: boolean;
}

/** A lookup scope and whether its candidate set is complete. */
export interface ReferenceLookupScope {
  /** Indexed sources available in this scope. */
  sources: readonly ReferenceSource[];
  /** False if loading or analysis left the candidate set incomplete. */
  complete: boolean;
  /** Consumer-configured page URL prefix for a provider, when supplied. */
  baseHref?: string;
}

/** Workspace and provider scopes used for reference resolution. */
export interface ReferenceLookup {
  /** Candidate set used by unqualified and local source-qualified references. */
  workspace: ReferenceLookupScope;
  /** Provider candidate sets keyed by the consumer-side provider ID. */
  providers?: ReadonlyMap<string, ReferenceLookupScope>;
}

/** A record candidate with its portable source provenance. */
export interface ReferenceCandidate {
  /** Indexed record, including its source spans where available. */
  record: RecordInfo;
  /** Source key explicitly supplied for its index. */
  sourceKey?: string;
  /** Provider ID for a provider-scoped lookup. */
  providerId?: string;
  /** Whether this source retains all named member occurrences. */
  membersComplete?: boolean;
  /** Named occurrences supplied for this particular record, before deduplication. */
  namedMemberOccurrences?: readonly NamedMemberOccurrence[];
  /** Whether a supplied named-occurrence map contains this record. */
  namedMembersAvailable?: boolean;
  /** Selector occurrences supplied for this particular record. */
  selectorMemberOccurrences?: readonly SelectorMemberOccurrence[];
  /** Whether the selector occurrences are complete. */
  selectorMembersComplete?: boolean;
}

/** Result of resolving the record portion of a reference. */
export type RecordReferenceResolution =
  | {
      /** Exactly one record matches in a complete lookup scope. */
      status: "resolved";
      /** Matching record and its source provenance. */
      candidate: ReferenceCandidate;
    }
  | {
      /** No record matches in a complete lookup scope. */
      status: "missing";
    }
  | {
      /** Multiple records match in a complete lookup scope. */
      status: "ambiguous";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The required scope or source provenance is incomplete. */
      status: "unavailable";
      /** Known record candidates; their uniqueness cannot be established. */
      candidates: readonly ReferenceCandidate[];
    };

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
  if (!scope) return { status: "unavailable", candidates: [] };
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

/** Adds the record-ambiguity stage to member-resolution results. */
type MemberRecordResolution =
  | Exclude<RecordReferenceResolution, { status: "ambiguous" }>
  | {
      status: "ambiguous";
      stage: "record";
      candidates: readonly ReferenceCandidate[];
    };

/** Resolves the owning record for a typed member reference. */
function resolveMemberRecord(
  reference: CssDocReference,
  lookup: ReferenceLookup,
): MemberRecordResolution {
  const resolution = resolveRecordReference(reference, lookup);
  return resolution.status === "ambiguous" ? { ...resolution, stage: "record" } : resolution;
}

/** Describes missing, ambiguous, or unique member candidates. */
type MemberCandidatesResolution<Candidate> =
  | { status: "missing" }
  | { status: "ambiguous"; stage: "member"; candidates: Candidate[] }
  | { status: "resolved"; candidate: Candidate };

/** Carries a resolved record and validated key into member lookup. */
type PreparedMemberReference<Key extends { status: "valid" }> =
  | { status: "invalid-subject" }
  | { status: "unavailable"; candidates: [] }
  | Exclude<MemberRecordResolution, { status: "resolved" }>
  | { status: "resolved"; candidate: ReferenceCandidate; key: Key };

/** Memoized normalization for an occurrence, invalidated if its authored text changes. */
type OccurrenceKeyCache<Key> = WeakMap<object, { input: string; key: Key }>;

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

/** Classifies a member candidate list by its cardinality. */
function resolveMemberCandidates<Candidate>(
  candidates: Candidate[],
): MemberCandidatesResolution<Candidate> {
  if (candidates.length === 0) return { status: "missing" };
  if (candidates.length > 1) return { status: "ambiguous", stage: "member", candidates };
  return { status: "resolved", candidate: candidates[0] };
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

/** One named member and the record that owns it. */
export interface NamedMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Member type from the authored reference. */
  kind: ReferenceMemberKind;
  /** The matching modeled surface. */
  member:
    | CssPart
    | CssSlot
    | CssPropertyDeclared
    | CssTokenConsumed
    | CssFunction
    | CssAnimation
    | CssLayer;
  /** Source range of this occurrence, when supplied. */
  span?: SourceSpan;
}

/** Resolution of the named-member forms supported by {@link resolveNamedMemberReference}. */
export type NamedMemberResolution =
  | {
      /** Exactly one named-member occurrence matches. */
      status: "resolved";
      /** Matching named member and its owning record. */
      candidate: NamedMemberCandidate;
    }
  | {
      /** No record or named member matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple named-member occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching named-member occurrences retained without deduplication. */
      candidates: readonly NamedMemberCandidate[];
    }
  | {
      /** Required records or named-member occurrences are incomplete or unsupported. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is invalid for the requested named-member type. */
      status: "invalid-subject";
    };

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

/** One selector-backed occurrence and its owning record. */
export interface SelectorMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** The original, occurrence-preserving selector surface. */
  occurrence: SelectorMemberOccurrence;
}

/** Resolution of a selector-backed member reference. */
export type SelectorMemberResolution =
  | {
      /** Exactly one selector-backed occurrence matches. */
      status: "resolved";
      /** Matching selector occurrence and its owning record. */
      candidate: SelectorMemberCandidate;
    }
  | {
      /** No record or selector occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple selector-backed occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching selector occurrences retained without deduplication. */
      candidates: readonly SelectorMemberCandidate[];
    }
  | {
      /** Required records, selector occurrences, or selector syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid selector for the requested member type. */
      status: "invalid-subject";
    };

/** CSS selector subject classification and its normalized identity when supported. */
export type SelectorMemberSubjectKey = SelectorKey;

/** Parses and normalizes a selector-backed member subject without resolving its source occurrence. */
export function normalizeSelectorMemberSubject(
  subject: string,
  kind: SelectorMemberOccurrence["kind"],
): SelectorMemberSubjectKey {
  return selectorKey(subject, kind);
}

/** Classifies a selector-backed member subject without resolving it against a source index. */
export function validateSelectorMemberSubject(
  subject: string,
  kind: SelectorMemberOccurrence["kind"],
): SelectorKey["status"] {
  return normalizeSelectorMemberSubject(subject, kind).status;
}

/** Narrows member kinds to selector-backed surfaces. */
function isSelectorMemberKind(kind: ReferenceMemberKind): kind is SelectorMemberOccurrence["kind"] {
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
      (selector) => selectorKey(selector, occurrence.kind),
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
    selectorKey(member.subject, member.kind),
  );
  if (prepared.status !== "resolved") return prepared;
  return resolveSelectorOccurrences(prepared.candidate, member.kind, prepared.key.key);
}

/** One CSS `@scope` occurrence and its owning record. */
export interface ScopeMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Source occurrence of the CSS scope. */
  occurrence: ScopeOccurrence;
}

/** Resolution of a CSS scope member reference. */
export type ScopeMemberResolution =
  | {
      /** Exactly one CSS scope occurrence matches. */
      status: "resolved";
      /** Matching scope occurrence and its owning record. */
      candidate: ScopeMemberCandidate;
    }
  | {
      /** No record or scope occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple scope occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching scope occurrences retained without deduplication. */
      candidates: readonly ScopeMemberCandidate[];
    }
  | {
      /** Required records, scope occurrences, or scope syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid CSS scope prelude. */
      status: "invalid-subject";
    };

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

/** One CSS `@media` occurrence and its owning record. */
export interface MediaMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Source occurrence of the CSS media rule. */
  occurrence: MediaOccurrence;
}

/** Resolution of a CSS media member reference. */
export type MediaMemberResolution =
  | {
      /** Exactly one CSS media occurrence matches. */
      status: "resolved";
      /** Matching media occurrence and its owning record. */
      candidate: MediaMemberCandidate;
    }
  | {
      /** No record or media occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple media occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching media occurrences retained without deduplication. */
      candidates: readonly MediaMemberCandidate[];
    }
  | {
      /** Required records, media occurrences, or media syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid CSS media prelude. */
      status: "invalid-subject";
    };

/** One CSS `@container` occurrence and its owning record. */
export interface ContainerMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Source occurrence of the CSS container rule. */
  occurrence: ContainerOccurrence;
}

/** Resolution of a CSS container member reference. */
export type ContainerMemberResolution =
  | {
      /** Exactly one CSS container occurrence matches. */
      status: "resolved";
      /** Matching container occurrence and its owning record. */
      candidate: ContainerMemberCandidate;
    }
  | {
      /** No record or container occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple container occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching container occurrences retained without deduplication. */
      candidates: readonly ContainerMemberCandidate[];
    }
  | {
      /** Required records, container occurrences, or container syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid CSS container prelude. */
      status: "invalid-subject";
    };

/** One CSS `@supports` occurrence and its owning record. */
export interface SupportsMemberCandidate {
  /** Owning record and its source provenance. */
  record: ReferenceCandidate;
  /** Source occurrence of the CSS supports rule. */
  occurrence: SupportsOccurrence;
}

/** Resolution of a CSS supports member reference. */
export type SupportsMemberResolution =
  | {
      /** Exactly one CSS supports occurrence matches. */
      status: "resolved";
      /** Matching supports occurrence and its owning record. */
      candidate: SupportsMemberCandidate;
    }
  | {
      /** No record or supports occurrence matches in a complete lookup. */
      status: "missing";
    }
  | {
      /** Multiple records match before member lookup. */
      status: "ambiguous";
      /** Record identity caused the ambiguity. */
      stage: "record";
      /** Matching records retained without deduplication. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** Multiple supports occurrences match in one record. */
      status: "ambiguous";
      /** Member occurrences caused the ambiguity. */
      stage: "member";
      /** Matching supports occurrences retained without deduplication. */
      candidates: readonly SupportsMemberCandidate[];
    }
  | {
      /** Required records, supports occurrences, or supports syntax are unavailable. */
      status: "unavailable";
      /** Known records whose member lookup could not be completed. */
      candidates: readonly ReferenceCandidate[];
    }
  | {
      /** The authored subject is not a valid CSS supports prelude. */
      status: "invalid-subject";
    };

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
    (candidate, subject) => candidate.numericKey === subject.numericKey,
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
    (candidate, subject) =>
      candidate.opaque || subject.opaque || candidate.numericKey === subject.numericKey,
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
    (candidate, subject) => candidate.caseFoldedKey === subject.caseFoldedKey,
  );
}
