import {
  CssDocConfiguration,
  scanInlineMetadata,
  type CssAnimation,
  type CssDocEntry,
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
  generate,
  ident,
  parse,
  tokenTypes,
  tokenize,
  walk,
  type Condition,
  type CssNode,
  type Identifier,
  type StringNode,
} from "css-tree";

import type {
  ContainerOccurrence,
  CssDocIndex,
  MediaOccurrence,
  RecordInfo,
  ScopeOccurrence,
  SourceSpan,
  SupportsOccurrence,
} from "./index.ts";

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
  remarks.push({ kind, text: body.text, mode: body.mode, span: body.span });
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
  return source.index.records.filter(
    (record) =>
      record.entry.name === reference.name &&
      (reference.kind === undefined || record.entry.kind === reference.kind),
  );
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
    const candidateKey = parseKey(occurrence.prelude);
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

/** Tokenizes a CSS identifier or dotted layer name into decoded segments. */
function identifierParts(input: string, layer: boolean): string[] | undefined {
  const parts: string[] = [];
  let expectingName = true;
  let invalid = false;
  tokenize(input, (type, start, end) => {
    if (type === tokenTypes.Comment || type === tokenTypes.WhiteSpace) return;
    if (expectingName && type === tokenTypes.Ident) {
      parts.push(ident.decode(input.slice(start, end)));
      expectingName = false;
    } else if (!expectingName && layer && type === tokenTypes.Delim && input[start] === ".") {
      expectingName = true;
    } else {
      invalid = true;
    }
  });
  return !invalid && !expectingName ? parts : undefined;
}

/** Checks that a parsed AST has the expected identifier or layer shape. */
function validIdentifierAst(ast: CssNode, layer: boolean): boolean {
  if (layer) {
    if (ast.type !== "AtrulePrelude" || ast.children.size !== 1) return false;
    const list = ast.children.first;
    return list?.type === "LayerList" && list.children.size === 1;
  }
  return (
    ast.type === "Value" && ast.children.size === 1 && ast.children.first?.type === "Identifier"
  );
}

/** Parses and canonicalizes a member identifier for exact comparison. */
function identifierKey(input: string, layer: boolean, empty: boolean): string[] | undefined {
  if (empty) {
    let hasToken = false;
    tokenize(input, (type) => {
      if (type !== tokenTypes.Comment && type !== tokenTypes.WhiteSpace) hasToken = true;
    });
    if (!hasToken) return [];
  }
  try {
    const ast = parse(input, {
      context: layer ? "atrulePrelude" : "value",
      ...(layer ? { atrule: "layer" } : {}),
      onParseError(error) {
        throw error;
      },
    });
    if (!validIdentifierAst(ast, layer)) return undefined;
    return identifierParts(input, layer);
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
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

/** Represents a valid, invalid, or unsupported normalized selector key. */
type SelectorKey =
  | { status: "valid"; key: string }
  | { status: "invalid" }
  | { status: "unsupported" };

/** CSS selector subject classification and its normalized identity when supported. */
export type SelectorMemberSubjectKey = SelectorKey;

/** Matches ASCII uppercase letters for CSS name normalization. */
const ASCII_UPPER = /[A-Z]/gu;
/** Lowercases ASCII letters without locale-dependent transformations. */
const asciiLower = (text: string): string =>
  text.replaceAll(ASCII_UPPER, (char) => char.toLowerCase());

/** Tracks unsupported selector syntax and nodes normalized by kind. */
interface SelectorNormalization {
  invalid: boolean;
  unsupported: boolean;
  normalizedRaw: Set<object>;
}

/** Validates and canonicalizes the argument of a state pseudo-class. */
function normalizeStateSelector(node: CssNode, state: SelectorNormalization): void {
  if (node.type !== "PseudoClassSelector" || asciiLower(ident.decode(node.name)) !== "state") {
    return;
  }
  const raw = node.children?.first;
  if (node.children?.size !== 1 || raw?.type !== "Raw") {
    state.invalid = true;
    return;
  }
  const value = identifierKey(raw.value, false, false);
  if (!value) {
    state.invalid = true;
    return;
  }
  raw.value = ident.encode(value[0]);
  state.normalizedRaw.add(raw);
}

/** Normalizes one selector AST node or marks it unsupported. */
function normalizeSelectorNode(node: CssNode, state: SelectorNormalization): void {
  normalizeStateSelector(node, state);
  switch (node.type) {
    case "ClassSelector":
    case "IdSelector":
    case "PseudoClassSelector":
    case "PseudoElementSelector":
      normalizeSelectorName(node);
      return;
    case "Identifier":
      normalizeSelectorIdentifier(node, state);
      return;
    case "TypeSelector":
      if (node.name.includes("\\") || node.name.includes("|")) state.unsupported = true;
      return;
    case "AttributeSelector":
      normalizeSelectorAttribute(node);
      return;
    case "Raw":
      if (!state.normalizedRaw.has(node)) state.unsupported = true;
      break;
    default:
      break;
  }
}

/** Canonicalizes selector names while preserving class and ID case. */
function normalizeSelectorName(
  node: Extract<
    CssNode,
    {
      type: "ClassSelector" | "IdSelector" | "PseudoClassSelector" | "PseudoElementSelector";
    }
  >,
): void {
  const name = ident.decode(node.name);
  node.name = ident.encode(
    node.type === "PseudoClassSelector" || node.type === "PseudoElementSelector"
      ? asciiLower(name)
      : name,
  );
}

/** Decodes and re-encodes an identifier selector node. */
function normalizeSelectorIdentifier(node: Identifier, state: SelectorNormalization): void {
  if (node.name.includes("|")) state.unsupported = true;
  else node.name = ident.encode(ident.decode(node.name));
}

/** Normalizes attribute values, flags, and insensitive comparisons. */
function normalizeSelectorAttribute(node: Extract<CssNode, { type: "AttributeSelector" }>): void {
  if (node.value?.type === "Identifier") {
    node.value = { type: "String", value: ident.decode(node.value.name) };
  }
  if (node.flags) node.flags = asciiLower(node.flags);
  if (node.flags === "i" && node.value?.type === "String") {
    node.value.value = asciiLower(node.value.value);
  }
}

/** Checks selector structure allowed for the requested member kind. */
function isSimpleModifierSelector(node: CssNode | null | undefined): boolean {
  return (
    node?.type === "ClassSelector" ||
    node?.type === "AttributeSelector" ||
    node?.type === "IdSelector" ||
    node?.type === "PseudoClassSelector"
  );
}

/** Checks the selector node kinds accepted for a state subject. */
function isSimpleStateSelector(node: CssNode | null | undefined): boolean {
  return (
    node?.type === "ClassSelector" ||
    node?.type === "AttributeSelector" ||
    node?.type === "PseudoClassSelector"
  );
}

/** Checks selector structure allowed for the requested member kind. */
function validSelectorShape(
  ast: Extract<CssNode, { type: "Selector" }>,
  kind: SelectorMemberOccurrence["kind"],
): boolean {
  const { first } = ast.children;
  if (kind === "modifier") return ast.children.size === 1 && isSimpleModifierSelector(first);
  if (kind === "pseudo-element") {
    return ast.children.size === 1 && first?.type === "PseudoElementSelector" && !first.children;
  }
  if (kind === "state") return ast.children.size === 1 && isSimpleStateSelector(first);
  return true;
}

/** Builds a canonical selector key unless normalization is incomplete. */
function normalizedSelectorKey(ast: Extract<CssNode, { type: "Selector" }>): SelectorKey {
  const state: SelectorNormalization = {
    invalid: false,
    unsupported: false,
    normalizedRaw: new Set(),
  };
  walk(ast, (node) => normalizeSelectorNode(node, state));
  if (state.invalid) return { status: "invalid" };
  if (state.unsupported) return { status: "unsupported" };
  return { status: "valid", key: generate(ast) };
}

/** Parses and canonicalizes one selector-backed member subject. */
function selectorKey(input: string, kind: SelectorMemberOccurrence["kind"]): SelectorKey {
  try {
    const ast = parse(input, {
      context: "selector",
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "Selector" || ast.children.size === 0 || !validSelectorShape(ast, kind)) {
      return { status: "invalid" };
    }
    return normalizedSelectorKey(ast);
  } catch (error) {
    if (error instanceof SyntaxError) return { status: "invalid" };
    throw error;
  }
}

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
    const candidateKey = selectorKey(occurrence.selector, occurrence.kind);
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

/** Canonicalizes one root or limit selector list from a scope prelude. */
function scopeComponent(
  list: Extract<CssNode, { type: "Scope" }>["root"],
): { status: "valid"; selectors: string[] | null } | { status: "invalid" | "unsupported" } {
  if (!list) return { status: "valid", selectors: null };
  if (list.type !== "SelectorList") return { status: "unsupported" };
  const selectors: string[] = [];
  for (const selector of list.children) {
    if (selector.type !== "Selector") return { status: "unsupported" };
    const key = selectorKey(generate(selector), "part");
    if (key.status !== "valid") return key;
    selectors.push(key.key);
  }
  return { status: "valid", selectors };
}

/** Parses a scope prelude and builds its canonical root/limit key. */
function scopeKey(input: string): SelectorKey {
  try {
    const ast = parse(input, {
      context: "atrulePrelude",
      atrule: "scope",
      onParseError(error) {
        throw error;
      },
    });
    if (ast.type !== "AtrulePrelude" || ast.children.size !== 1) return { status: "invalid" };
    const scope = ast.children.first;
    if (scope?.type !== "Scope") return { status: "unsupported" };
    const components: Array<string[] | null> = [];
    for (const list of [scope.root, scope.limit]) {
      const component = scopeComponent(list);
      if (component.status !== "valid") return { status: component.status };
      components.push(component.selectors);
    }
    return { status: "valid", key: JSON.stringify(components) };
  } catch (error) {
    if (error instanceof SyntaxError) return { status: "invalid" };
    throw error;
  }
}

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

/** Converts a CSS numeric token to a precision-preserving canonical form. */
function canonicalCssNumber(text: string): string | undefined {
  const negative = text.startsWith("-");
  const unsigned = text.startsWith("-") || text.startsWith("+") ? text.slice(1) : text;
  const exponentAt = unsigned.toLowerCase().indexOf("e");
  const mantissa = exponentAt === -1 ? unsigned : unsigned.slice(0, exponentAt);
  const rawExponent = exponentAt === -1 ? "0" : unsigned.slice(exponentAt + 1);
  if (rawExponent.length > 1000) return undefined;
  const dot = mantissa.indexOf(".");
  const fractionLength = dot === -1 ? 0 : mantissa.length - dot - 1;
  const digits = dot === -1 ? mantissa : mantissa.slice(0, dot) + mantissa.slice(dot + 1);
  const start = firstNonZeroDigit(digits);
  if (start === digits.length) return "0";
  const end = lastNonZeroDigitEnd(digits);
  const exponent = BigInt(rawExponent) - BigInt(fractionLength) + BigInt(digits.length - end);
  return `${negative ? "-" : ""}${digits.slice(start, end)}e${exponent}`;
}

/** Finds the first significant digit in a decimal digit sequence. */
function firstNonZeroDigit(digits: string): number {
  let start = 0;
  while (start < digits.length && digits[start] === "0") start++;
  return start;
}

/** Finds the end of significant digits before trailing zeroes. */
function lastNonZeroDigitEnd(digits: string): number {
  let end = digits.length;
  while (digits[end - 1] === "0") end--;
  return end;
}

/** Distinguishes integer tokens from decimal or exponent numbers. */
function numberTokenType(text: string): "integer" | "number" {
  return text.includes(".") || text.toLowerCase().includes("e") ? "number" : "integer";
}

/** Validates the grammar of a parsed media or supports condition. */
function validQueryCondition(condition: Condition): boolean {
  const children = condition.children.toArray();
  const operator = (index: number): string | undefined => {
    const node = children[index];
    return node?.type === "Identifier" ? asciiLower(ident.decode(node.name)) : undefined;
  };
  if (operator(0) === "not") return children.length === 2 && operator(1) === undefined;
  if (children.length === 0 || children.length % 2 === 0) return false;
  return validQueryOperands(children, operator) && validQueryConnectors(children, operator);
}

/** Checks that condition operand positions are not logical operators. */
function validQueryOperands(
  children: readonly CssNode[],
  operator: (index: number) => string | undefined,
): boolean {
  for (let i = 0; i < children.length; i += 2) {
    if (operator(i) !== undefined) return false;
  }
  return true;
}

/** Checks that logical connectors use one consistent operator. */
function validQueryConnectors(
  children: readonly CssNode[],
  operator: (index: number) => string | undefined,
): boolean {
  let connector: string | undefined;
  for (let i = 1; i < children.length; i += 2) {
    const value = operator(i);
    if (value !== "and" && value !== "or") return false;
    if (connector !== undefined && connector !== value) return false;
    connector = value;
  }
  return true;
}

/** Classifies a condition as valid, invalid, or unsupported. */
function classifyQueryCondition(
  condition: Condition,
  nestedConditions: Set<Condition>,
): "valid" | "invalid" | "unsupported" {
  for (const child of condition.children) {
    if (child.type === "Condition") nestedConditions.add(child);
  }
  if (validQueryCondition(condition)) return "valid";
  if (nestedConditions.has(condition) && condition.children.first?.type === "Identifier") {
    return "unsupported";
  }
  return "invalid";
}

/** Detects nested functions or parentheses in a query prelude. */
function hasNestedQuery(input: string): boolean {
  let depth = 0;
  let nested = false;
  tokenize(input, (type) => {
    if (type === tokenTypes.LeftParenthesis || type === tokenTypes.Function) {
      depth++;
      if (depth > 1) nested = true;
    } else if (type === tokenTypes.RightParenthesis) {
      depth--;
    }
  });
  return nested;
}

/** Detects syntax that may be an unsupported general-enclosed query. */
function mayBeGeneralEnclosed(input: string): boolean {
  let afterOpening = false;
  let possible = false;
  tokenize(input, (type) => {
    if (type === tokenTypes.Comment || type === tokenTypes.WhiteSpace) return;
    if (type === tokenTypes.Function || (afterOpening && type === tokenTypes.Ident)) {
      possible = true;
    }
    afterOpening = type === tokenTypes.LeftParenthesis;
  });
  return possible;
}

/** Represents normalized supports syntax and its case-folded form. */
type SupportsKey =
  | { status: "valid"; key: string; caseFoldedKey: string }
  | { status: "invalid" }
  | { status: "unsupported" };

/** Represents a successfully parsed supports prelude or its failure state. */
type ParsedSupportsPrelude =
  | { status: "valid"; ast: Extract<CssNode, { type: "AtrulePrelude" }> }
  | { status: "invalid" | "unsupported" };

/** Tracks validity and case-sensitive values while normalizing supports syntax. */
interface SupportsNormalization {
  invalid: boolean;
  unsupported: boolean;
  valueIdentifiers: Identifier[];
  valueStrings: StringNode[];
  numberTypes: string[];
  operators: Set<Identifier>;
  nestedConditions: Set<Condition>;
}

/** Canonicalizes a supported selector() feature expression. */
function normalizeSupportsFeature(node: Extract<CssNode, { type: "FeatureFunction" }>): boolean {
  if (asciiLower(ident.decode(node.feature)) !== "selector" || node.value.type !== "Selector") {
    return false;
  }
  const selector = selectorKey(generate(node.value), "part");
  if (selector.status !== "valid") return false;
  const normalized = parse(selector.key, { context: "selector" });
  if (normalized.type !== "Selector") return false;
  node.feature = "selector";
  node.value = normalized;
  return true;
}

/** Validates a supports condition and tracks its operator identifiers. */
function normalizeSupportsCondition(node: Condition, state: SupportsNormalization): void {
  normalizeQueryCondition(node, state);
  for (const child of node.children) {
    if (child.type === "Identifier") state.operators.add(child);
  }
}

/** Classifies general-enclosed syntax as invalid or unsupported. */
function normalizeGeneralEnclosed(
  node: Extract<CssNode, { type: "GeneralEnclosed" }>,
  state: { invalid: boolean; unsupported: boolean },
): typeof walk.skip {
  if (mayBeGeneralEnclosed(generate(node))) state.unsupported = true;
  else state.invalid = true;
  return walk.skip;
}

/** Normalizes a supports declaration and rejects unsupported custom properties. */
function normalizeSupportsDeclaration(
  node: Extract<CssNode, { type: "Declaration" }>,
  state: SupportsNormalization,
): void {
  const property = ident.decode(node.property);
  if (property.startsWith("--")) state.unsupported = true;
  node.property = ident.encode(asciiLower(property));
}

/** Normalizes an identifier according to operator or value semantics. */
function normalizeSupportsIdentifier(node: Identifier, state: SupportsNormalization): void {
  node.name = ident.encode(ident.decode(node.name));
  if (state.operators.has(node)) node.name = ident.encode(asciiLower(ident.decode(node.name)));
  else state.valueIdentifiers.push(node);
}

/** Normalizes a feature-function node and skips its children. */
function normalizeSupportsFeatureNode(
  node: Extract<CssNode, { type: "FeatureFunction" }>,
  state: SupportsNormalization,
): typeof walk.skip {
  if (!normalizeSupportsFeature(node)) state.unsupported = true;
  return walk.skip;
}

/** Normalizes one supports AST node and records unsupported forms. */
function normalizeSupportsNode(
  node: CssNode,
  state: SupportsNormalization,
): typeof walk.skip | undefined {
  switch (node.type) {
    case "Condition":
      normalizeSupportsCondition(node, state);
      break;
    case "FeatureFunction":
      return normalizeSupportsFeatureNode(node, state);
    case "GeneralEnclosed":
      return normalizeGeneralEnclosed(node, state);
    case "Declaration":
      normalizeSupportsDeclaration(node, state);
      break;
    case "Identifier":
      normalizeSupportsIdentifier(node, state);
      break;
    case "String":
      state.valueStrings.push(node);
      break;
    case "Dimension":
    case "Number":
    case "Percentage":
      normalizeNumericValue(node, state, (unit) => ident.encode(asciiLower(ident.decode(unit))));
      break;
    case "AtrulePrelude":
    case "SupportsDeclaration":
    case "Value":
    case "Operator":
      break;
    default:
      state.unsupported = true;
  }
  return undefined;
}

/** Canonicalizes a CSS number and records its token type. */
function normalizeNumericValue(
  node: Extract<CssNode, { type: "Dimension" | "Number" | "Percentage" }>,
  state: { unsupported: boolean; numberTypes: string[] },
  normalizeUnit: (unit: string) => string,
): void {
  if (node.type === "Dimension") node.unit = normalizeUnit(node.unit);
  if (node.type === "Number") state.numberTypes.push(numberTokenType(node.value));
  const value = canonicalCssNumber(node.value);
  if (value === undefined) state.unsupported = true;
  else node.value = value;
}

/** Parses and classifies one supports condition prelude. */
function parseSupportsPrelude(input: string): ParsedSupportsPrelude {
  try {
    // Nested conditions use css-tree's recovery path; validate the resulting nodes below.
    const ast = parse(input, {
      context: "atrulePrelude",
      atrule: "supports",
    });
    if (ast.type !== "AtrulePrelude" || ast.children.size !== 1) return { status: "invalid" };
    const condition = ast.children.first;
    if (condition?.type !== "Condition") return { status: "unsupported" };
    return { status: "valid", ast };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        status: hasNestedQuery(input) || mayBeGeneralEnclosed(input) ? "unsupported" : "invalid",
      };
    }
    throw error;
  }
}

/** Builds a canonical key for a parsed supports prelude. */
function normalizeSupportsKey(ast: CssNode, state: SupportsNormalization): SupportsKey {
  walk(ast, (node) => normalizeSupportsNode(node, state));
  if (state.invalid) return { status: "invalid" };
  if (state.unsupported) return { status: "unsupported" };
  const key = JSON.stringify([generate(ast), state.numberTypes]);
  for (const node of state.valueIdentifiers) {
    node.name = ident.encode(asciiLower(ident.decode(node.name)));
  }
  for (const node of state.valueStrings) node.value = asciiLower(node.value);
  return { status: "valid", key, caseFoldedKey: generate(ast) };
}

/** Parses and normalizes a supports prelude for comparison. */
function supportsKey(input: string): SupportsKey {
  const parsed = parseSupportsPrelude(input);
  if (parsed.status !== "valid") return parsed;
  const state: SupportsNormalization = {
    invalid: false,
    unsupported: false,
    valueIdentifiers: [],
    valueStrings: [],
    numberTypes: [],
    operators: new Set(),
    nestedConditions: new Set(),
  };
  return normalizeSupportsKey(parsed.ast, state);
}

/** Represents a normalized query key and whether it contains opaque syntax. */
type QueryKey =
  | { status: "valid"; key: string; numericKey: string; opaque: boolean }
  | { status: "invalid" }
  | { status: "unsupported" };

/** Represents a valid media/container prelude and optional container name. */
type QueryPrelude =
  | { status: "valid"; containerName?: object }
  | { status: "invalid" | "unsupported" };

/** Lists identifiers that cannot name a CSS container. */
const RESERVED_CONTAINER_NAMES = new Set([
  "none",
  "and",
  "or",
  "not",
  "default",
  "initial",
  "inherit",
  "unset",
  "revert",
  "revert-layer",
]);

/** Validates the media-query-list shape of a parsed prelude. */
function mediaQueryPrelude(ast: Extract<CssNode, { type: "AtrulePrelude" }>): QueryPrelude {
  if (ast.children.size !== 1) return { status: "invalid" };
  const list = ast.children.first;
  return list?.type === "MediaQueryList" && list.children.size > 0
    ? { status: "valid" }
    : { status: "invalid" };
}

/** Checks whether a name is reserved in container query syntax. */
function reservedContainerName(name: string): boolean {
  return RESERVED_CONTAINER_NAMES.has(name);
}

/** Validates a container query prelude and extracts its name. */
function containerQueryPrelude(ast: Extract<CssNode, { type: "AtrulePrelude" }>): QueryPrelude {
  const children = ast.children.toArray();
  let containerName: object | undefined;
  if (children.length === 2 && children[0].type === "Identifier") {
    containerName = children[0];
    const name = asciiLower(ident.decode(children[0].name));
    if (reservedContainerName(name)) return { status: "invalid" };
  } else if (children.length !== 1) return { status: "invalid" };
  if (children.at(-1)?.type !== "Condition") return { status: "unsupported" };
  return { status: "valid", containerName };
}

/** Dispatches prelude validation to the media or container parser. */
function queryPrelude(
  ast: Extract<CssNode, { type: "AtrulePrelude" }>,
  kind: "media" | "container",
): QueryPrelude {
  return kind === "media" ? mediaQueryPrelude(ast) : containerQueryPrelude(ast);
}

/** Tracks state needed to normalize media and container query ASTs. */
interface QueryNormalization {
  kind: "media" | "container";
  containerName?: object;
  unsupported: boolean;
  invalid: boolean;
  opaque: boolean;
  numberTypes: string[];
  nestedConditions: Set<Condition>;
}

/** Normalizes a query keyword and flags unsupported custom identifiers. */
function queryKeyword(name: string, state: QueryNormalization): string {
  const decoded = ident.decode(name);
  if (decoded.startsWith("--")) state.unsupported = true;
  return ident.encode(asciiLower(decoded));
}

/** Normalizes the supported style() feature in container queries. */
function normalizeQueryFeature(
  node: Extract<CssNode, { type: "FeatureFunction" }>,
  state: QueryNormalization,
): void {
  if (
    state.kind !== "container" ||
    asciiLower(ident.decode(node.feature)) !== "style" ||
    node.value.type !== "Declaration"
  ) {
    state.unsupported = true;
    return;
  }
  node.feature = "style";
  const property = ident.decode(node.value.property);
  node.value.property = ident.encode(property.startsWith("--") ? property : asciiLower(property));
  state.opaque = true;
}

/** Canonicalizes media type and modifier names in a media query. */
function normalizeMediaQuery(
  node: Extract<CssNode, { type: "MediaQuery" }>,
  state: QueryNormalization,
): void {
  if (
    node.mediaType &&
    node.condition?.type === "Condition" &&
    node.condition.children.some(
      (child) => child.type === "Identifier" && asciiLower(ident.decode(child.name)) === "or",
    )
  ) {
    state.invalid = true;
  }
  if (node.mediaType) node.mediaType = queryKeyword(node.mediaType, state);
  if (node.modifier) node.modifier = asciiLower(node.modifier);
}

/** Normalizes query identifiers while preserving container-name case. */
function normalizeQueryIdentifier(node: Identifier, state: QueryNormalization): void {
  node.name =
    node === state.containerName
      ? ident.encode(ident.decode(node.name))
      : queryKeyword(node.name, state);
}

/** Validates a query condition and updates normalization state. */
function normalizeQueryCondition(
  node: Condition,
  state: Pick<QueryNormalization, "invalid" | "unsupported" | "nestedConditions">,
): void {
  const status = classifyQueryCondition(node, state.nestedConditions);
  if (status === "invalid") state.invalid = true;
  else if (status === "unsupported") state.unsupported = true;
}

/** Normalizes one media or container query AST node. */
function normalizeQueryNode(
  node: CssNode,
  state: QueryNormalization,
): typeof walk.skip | undefined {
  switch (node.type) {
    case "GeneralEnclosed":
      return normalizeGeneralEnclosed(node, state);
    case "FeatureFunction":
      normalizeQueryFeature(node, state);
      return walk.skip;
    case "MediaQuery":
      normalizeMediaQuery(node, state);
      break;
    case "Feature":
      node.name = queryKeyword(node.name, state);
      break;
    case "Identifier":
      normalizeQueryIdentifier(node, state);
      break;
    case "Dimension":
    case "Number":
      normalizeNumericValue(node, state, (unit) => queryKeyword(unit, state));
      break;
    case "Condition":
      normalizeQueryCondition(node, state);
      break;
    case "AtrulePrelude":
    case "MediaQueryList":
    case "FeatureRange":
    case "Ratio":
      break;
    default:
      state.unsupported = true;
  }
  return undefined;
}

/** Represents a parsed query and its optional container-name node. */
type ParsedQueryPrelude =
  | {
      status: "valid";
      ast: Extract<CssNode, { type: "AtrulePrelude" }>;
      containerName?: object;
    }
  | { status: "invalid" | "unsupported" };

/** Parses and validates a media or container query prelude. */
function parseQueryPrelude(input: string, kind: "media" | "container"): ParsedQueryPrelude {
  try {
    // Nested conditions use css-tree's recovery path; validate the resulting nodes below.
    const ast = parse(input, {
      context: "atrulePrelude",
      atrule: kind,
    });
    if (ast.type !== "AtrulePrelude") return { status: "invalid" };
    const prelude = queryPrelude(ast, kind);
    if (prelude.status !== "valid") return { status: prelude.status };
    return { status: "valid", ast, containerName: prelude.containerName };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        status: hasNestedQuery(input) || mayBeGeneralEnclosed(input) ? "unsupported" : "invalid",
      };
    }
    throw error;
  }
}

/** Builds canonical and numeric comparison keys for a query AST. */
function normalizeQueryKey(
  ast: Extract<CssNode, { type: "AtrulePrelude" }>,
  kind: "media" | "container",
  containerName: object | undefined,
): QueryKey {
  const state: QueryNormalization = {
    kind,
    containerName,
    unsupported: false,
    invalid: false,
    opaque: false,
    numberTypes: [],
    nestedConditions: new Set(),
  };
  walk(ast, (node) => normalizeQueryNode(node, state));
  if (state.invalid) return { status: "invalid" };
  if (state.unsupported) return { status: "unsupported" };
  const numericKey = generate(ast);
  return {
    status: "valid",
    key: JSON.stringify([numericKey, state.numberTypes]),
    numericKey,
    opaque: state.opaque,
  };
}

/** Parses and normalizes a media or container prelude for comparison. */
function queryKey(input: string, kind: "media" | "container"): QueryKey {
  const parsed = parseQueryPrelude(input, kind);
  if (parsed.status !== "valid") return parsed;
  return normalizeQueryKey(parsed.ast, kind, parsed.containerName);
}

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
    (candidate, subject) => candidate.caseFoldedKey === subject.caseFoldedKey,
  );
}
