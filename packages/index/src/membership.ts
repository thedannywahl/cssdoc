import {
  parseRecordReferenceList,
  parseReference,
  type CssDocEntry,
  type CssMembership,
} from "@cssdoc/core";

import type { RecordInfo, SourceSpan } from "./model-types.ts";
import { resolveRecordReference, type ReferenceLookup, type ReferenceSource } from "./reference.ts";

/** Policy for selecting a parent when explicit declarations conflict. */
export interface MembershipPolicy {
  /** Select neither side, the child, or the sole parent-side claimant. */
  conflicts?: "unresolved" | "prefer-child" | "prefer-unique-parent";
  /** Whether a missing reciprocal declaration is allowed. */
  reciprocity?: "infer" | "require";
}

/** One authored membership claim with its source and resolved target when available. */
export interface MembershipClaim {
  /** Whether the claim was authored by the child or the parent. */
  side: "child" | "parent";
  /** Record containing the declaration. */
  owner: RecordInfo;
  /** Authored target reference. */
  target: string;
  /** Whether this claim restricts the relationship. */
  restricted: boolean;
  /** Source key explicitly assigned to the owner. */
  sourceKey?: string;
  /** Provider containing the owner, when applicable. */
  providerId?: string;
  /** Source range when the declaration can be located unambiguously. */
  span?: SourceSpan;
  /** Target resolution, including unavailable and ambiguous outcomes. */
  resolution: ReturnType<typeof resolveRecordReference> | { status: "invalid" };
}

/** Membership resolution for a child record. */
export type MembershipResolution =
  | {
      /** A single parent was established under the configured policy. */
      status: "resolved";
      /** Selected parent record. */
      parent: RecordInfo;
      /** Effective restriction from either explicit side of the selected pair. */
      restricted: boolean;
      /** The relationship came from a dotted name rather than an authored claim. */
      implied: boolean;
      /** Both sides explicitly declare this pair. */
      reciprocal: boolean;
      /** Policy requires, but the pair lacks, reciprocal declarations. */
      missingReciprocity: boolean;
      /** Explicit claims disagree even though the policy selected a parent. */
      conflict: boolean;
      /** Both sides explicitly declare the pair with different restriction markers. */
      restrictionMismatch: boolean;
      /** All relevant authored claims, including competing claims. */
      claims: readonly MembershipClaim[];
    }
  | {
      /** Claims cannot establish a unique parent, or a required scope is unavailable. */
      status: "unresolved";
      /** Why no parent can be selected. */
      reason: "conflict" | "incomplete" | "invalid";
      /** All known relevant claims. */
      claims: readonly MembershipClaim[];
    }
  | {
      /** No explicit or implied parent is established. */
      status: "none";
      /** Known explicit claims, if any. */
      claims: readonly MembershipClaim[];
    };

/** A record paired with its source and authoring lookup. */
interface IndexedRecord {
  record: RecordInfo;
  source: ReferenceSource;
  providerId?: string;
  lookup: ReferenceLookup;
}

/** Describes each workspace and provider record in its own authoring scope. */
function indexedRecords(lookup: ReferenceLookup): IndexedRecord[] {
  const records: IndexedRecord[] = lookup.workspace.sources.flatMap((source) =>
    source.index.records.map((record) => ({ record, source, lookup })),
  );
  for (const [providerId, scope] of lookup.providers ?? []) {
    const providerLookup: ReferenceLookup = { workspace: scope, providers: lookup.providers };
    for (const source of scope.sources) {
      for (const record of source.index.records) {
        records.push({ record, source, providerId, lookup: providerLookup });
      }
    }
  }
  return records;
}

/** Associates list entries with their source tag, omitting spans if the claims don't align. */
function claimSpans(
  record: RecordInfo,
  tag: "member" | "memberOf",
  targets: readonly string[],
): Array<SourceSpan | undefined> {
  const occurrences = record.authoredDocTags
    ?.filter((item) => item.canonicalName === tag && item.known && item.enabled)
    .flatMap((item) => {
      const marker = item.headerMetadata.find(
        (metadata) =>
          metadata.tag === "restricted" &&
          metadata.closed &&
          metadata.start > 0 &&
          item.headerText[metadata.start - 1].trim() === "" &&
          item.headerText.slice(metadata.end).trim() === "",
      );
      const header = item.headerText.slice(item.name.length + 1, marker?.start).trim();
      const names = parseRecordReferenceList(header);
      if (!names || (tag === "memberOf" && names.length !== 1)) return [];
      return names.map((name) => ({ name, span: item.span }));
    });
  if (
    !occurrences ||
    occurrences.length !== targets.length ||
    occurrences.some((item, index) => item.name !== targets[index])
  ) {
    return [];
  }
  return occurrences.map((item) => item.span);
}

/** Parses and resolves one authored target without treating incomplete scopes as missing. */
function resolveClaim(name: string, lookup: ReferenceLookup): MembershipClaim["resolution"] {
  const parsed = parseReference(name);
  if (!parsed.ok || parsed.reference.member) return { status: "invalid" };
  return resolveRecordReference(parsed.reference, lookup);
}

/** Collects child- and parent-side claims in source order. */
function collectClaims(item: IndexedRecord): MembershipClaim[] {
  const { entry } = item.record;
  const hasMemberOfTag = item.record.authoredDocTags?.some(
    (tag) => tag.canonicalName === "memberOf" && tag.known && tag.enabled,
  );
  const children =
    entry.memberOfDeclarations ??
    (entry.memberOf && (hasMemberOfTag || !item.record.authoredDocTags) ? [entry.memberOf] : []);
  const parents =
    entry.memberDeclarations ?? entry.members?.map((name) => ({ name, private: false })) ?? [];
  const childSpans = claimSpans(
    item.record,
    "memberOf",
    children.map((value) => value.component),
  );
  const parentSpans = claimSpans(
    item.record,
    "member",
    parents.map((value) => value.name),
  );
  const claim = (
    side: MembershipClaim["side"],
    target: string,
    restricted: boolean,
    span: SourceSpan | undefined,
  ): MembershipClaim => ({
    side,
    owner: item.record,
    target,
    restricted,
    ...(item.source.sourceKey ? { sourceKey: item.source.sourceKey } : {}),
    ...(item.providerId ? { providerId: item.providerId } : {}),
    ...(span ? { span } : {}),
    resolution: resolveClaim(target, item.lookup),
  });
  return [
    ...children.map((value, i) => claim("child", value.component, value.private, childSpans[i])),
    ...parents.map((value, i) => claim("parent", value.name, value.private, parentSpans[i])),
  ];
}

/** Child-owned and inbound parent claims indexed by record. */
interface ClaimsByRecord {
  own: Map<RecordInfo, MembershipClaim[]>;
  inbound: Map<RecordInfo, MembershipClaim[]>;
}

/** Appends a claim to a record's indexed claims. */
function addClaim(
  map: Map<RecordInfo, MembershipClaim[]>,
  record: RecordInfo,
  claim: MembershipClaim,
) {
  const list = map.get(record) ?? [];
  list.push(claim);
  map.set(record, list);
}

/** Retains all possible targets of a parent-side claim. */
function parentClaimTargets(claim: MembershipClaim): Set<RecordInfo> {
  const { resolution } = claim;
  if (resolution.status === "resolved") return new Set([resolution.candidate.record]);
  if (resolution.status === "ambiguous" || resolution.status === "unavailable") {
    return new Set(resolution.candidates.map((candidate) => candidate.record));
  }
  return new Set();
}

/** Index claims once while retaining every candidate of ambiguous/unavailable parent references.
 * Restricting this map to resolved targets would incorrectly permit dotted-name implication for
 * a child that already has an explicit but inconclusive parent-side claim. */
function indexClaims(claims: readonly MembershipClaim[]): ClaimsByRecord {
  const result: ClaimsByRecord = { own: new Map(), inbound: new Map() };
  for (const claim of claims) {
    if (claim.side === "child") {
      addClaim(result.own, claim.owner, claim);
      continue;
    }
    for (const record of parentClaimTargets(claim)) addClaim(result.inbound, record, claim);
  }
  return result;
}

/** Selects a parent according to explicit claims and the configured conflict policy. */
function selectedParent(
  childParents: ReadonlySet<RecordInfo>,
  parentOwners: ReadonlySet<RecordInfo>,
  policy: MembershipPolicy,
): { parent?: RecordInfo; conflict: boolean } {
  const child = [...childParents][0];
  const parent = [...parentOwners][0];
  const conflict =
    parentOwners.size > 1 ||
    (child !== undefined && [...parentOwners].some((item) => item !== child));
  if (!conflict) return { parent: child ?? parent, conflict: false };
  if (policy.conflicts === "prefer-child" && child !== undefined) {
    return { parent: child, conflict: true };
  }
  if (policy.conflicts === "prefer-unique-parent" && parentOwners.size === 1) {
    return { parent, conflict: true };
  }
  return { conflict: true };
}

/** Returns the immediate dotted-name parent only in a complete authoring scope. */
function impliedParent(item: IndexedRecord): ReturnType<typeof resolveRecordReference> | undefined {
  const { name } = item.record.entry;
  const dot = name.lastIndexOf(".");
  if (dot < 1) return undefined;
  return resolveRecordReference(
    { scope: { kind: "workspace" }, name: name.slice(0, dot) },
    item.lookup,
  );
}

/** Classifies incomplete, ambiguous, or invalid authored claims. */
function claimFailure(
  own: readonly MembershipClaim[],
  inbound: readonly MembershipClaim[],
  claims: readonly MembershipClaim[],
  scopeComplete: boolean,
  hasAuthoredTag: boolean | undefined,
  memberOfInvalid: boolean | undefined,
): MembershipResolution | undefined {
  if (!scopeComplete || inbound.some((claim) => claim.resolution.status === "unavailable")) {
    return { status: "unresolved", reason: "incomplete", claims };
  }
  if (own.some((claim) => claim.resolution.status === "unavailable" && !claim.resolution.reason)) {
    return { status: "unresolved", reason: "incomplete", claims };
  }
  if (inbound.some((claim) => claim.resolution.status === "ambiguous")) {
    return { status: "unresolved", reason: "conflict", claims };
  }
  if (
    own.some((claim) => claim.resolution.status !== "resolved") ||
    (hasAuthoredTag && own.length === 0) ||
    memberOfInvalid
  ) {
    return { status: "unresolved", reason: "invalid", claims };
  }
  return undefined;
}

/** Classifies an inconclusive inferred parent. */
function inferredFailure(
  inferred: ReturnType<typeof resolveRecordReference> | undefined,
  claims: readonly MembershipClaim[],
): MembershipResolution | undefined {
  if (inferred?.status === "ambiguous") return { status: "unresolved", reason: "conflict", claims };
  if (inferred?.status === "unavailable") {
    return { status: "unresolved", reason: "incomplete", claims };
  }
  return undefined;
}

/** Resolves the selected or implied parent after validating claims. */
function completeSelection(
  item: IndexedRecord,
  chosen: { parent?: RecordInfo; conflict: boolean },
  own: readonly MembershipClaim[],
  inbound: readonly MembershipClaim[],
  hasAuthoredTag: boolean | undefined,
  policy: MembershipPolicy,
): MembershipResolution {
  const claims = [...own, ...inbound];
  const implied = claims.length === 0 && !hasAuthoredTag;
  const inferred = implied ? impliedParent(item) : undefined;
  const failure = inferredFailure(inferred, claims);
  if (failure) return failure;
  const parent =
    chosen.parent ?? (inferred?.status === "resolved" ? inferred.candidate.record : undefined);
  if (!parent) return { status: "none", claims };
  return resolvedPair(parent, own, inbound, claims, implied, chosen.conflict, policy);
}

/** Resolves one record's relationship while retaining its competing claims. */
function resolveChild(
  item: IndexedRecord,
  indexed: ClaimsByRecord,
  scopeComplete: boolean,
  policy: MembershipPolicy,
): MembershipResolution {
  const child = item.record;
  const own = indexed.own.get(child) ?? [];
  const inbound = indexed.inbound.get(child) ?? [];
  const claims = [...own, ...inbound];
  const hasAuthoredTag = child.authoredDocTags?.some(
    (tag) => tag.canonicalName === "memberOf" && tag.known && tag.enabled,
  );
  const failure = claimFailure(
    own,
    inbound,
    claims,
    scopeComplete,
    hasAuthoredTag,
    child.entry.memberOfInvalid,
  );
  if (failure) return failure;
  const childParents = new Set(
    own.flatMap((claim) =>
      claim.resolution.status === "resolved" ? [claim.resolution.candidate.record] : [],
    ),
  );
  if (childParents.size > 1) return { status: "unresolved", reason: "conflict", claims };
  const parentOwners = new Set(inbound.map((claim) => claim.owner));
  const chosen = selectedParent(childParents, parentOwners, policy);
  if (chosen.conflict && !chosen.parent) {
    return { status: "unresolved", reason: "conflict", claims };
  }
  return completeSelection(item, chosen, own, inbound, hasAuthoredTag, policy);
}

/** Summarizes the selected parent-child pair and its claim agreement. */
function resolvedPair(
  parent: RecordInfo,
  own: readonly MembershipClaim[],
  inbound: readonly MembershipClaim[],
  claims: readonly MembershipClaim[],
  implied: boolean,
  conflict: boolean,
  policy: MembershipPolicy,
): MembershipResolution {
  const parentClaims = inbound.filter((claim) => claim.owner === parent);
  const childClaims = own.filter(
    (claim) =>
      claim.resolution.status === "resolved" && claim.resolution.candidate.record === parent,
  );
  const childRestricted = childClaims.some((claim) => claim.restricted);
  const parentRestricted = parentClaims.some((claim) => claim.restricted);
  const reciprocal = childClaims.length > 0 && parentClaims.length > 0;
  return {
    status: "resolved",
    parent,
    restricted: childRestricted || parentRestricted,
    implied,
    reciprocal,
    missingReciprocity: !implied && !reciprocal && policy.reciprocity === "require",
    conflict,
    restrictionMismatch: reciprocal && childRestricted !== parentRestricted,
    claims,
  };
}

/**
 * Resolves all known membership claims, preserving incomplete and conflicting results.
 *
 * Results are keyed by the original records and retain private authoring data.
 *
 * @param lookup - Workspace and provider sources with their completeness.
 * @param policy - Conflict and reciprocity choices.
 * @returns One resolution per indexed record.
 */
export function resolveMembershipGraph(
  lookup: ReferenceLookup,
  policy: MembershipPolicy = {},
): ReadonlyMap<RecordInfo, MembershipResolution> {
  const records = indexedRecords(lookup);
  const seen = new Set<RecordInfo>();
  const duplicated = new Set<RecordInfo>();
  for (const { record } of records) {
    if (seen.has(record)) duplicated.add(record);
    seen.add(record);
  }

  const allClaims = records
    .flatMap((record) => collectClaims(record))
    .map((claim) => {
      if (
        claim.resolution.status !== "resolved" ||
        !duplicated.has(claim.resolution.candidate.record)
      ) {
        return claim;
      }

      return {
        ...claim,
        resolution: { status: "unavailable" as const, candidates: [claim.resolution.candidate] },
      };
    });
  const claims = indexClaims(allClaims);
  return new Map(
    records.map((item) => {
      const result = resolveChild(item, claims, item.lookup.workspace.complete, policy);
      if (
        duplicated.has(item.record) ||
        (result.status === "resolved" && duplicated.has(result.parent))
      ) {
        return [item.record, { status: "unresolved", reason: "incomplete", claims: result.claims }];
      }
      return [item.record, result];
    }),
  );
}

/**
 * Attach serializable membership outcomes to indexed workspace entries.
 *
 * @param lookup - Authoring workspace and provider scopes.
 * @param policy - Conflict and reciprocity choices.
 * @returns Entries keyed by the original workspace records.
 */
export function resolveMembershipEntries(
  lookup: ReferenceLookup,
  policy: MembershipPolicy = {},
): ReadonlyMap<RecordInfo, CssDocEntry> {
  const graph = resolveMembershipGraph(lookup, policy);
  const origins = new Map(indexedRecords(lookup).map((item) => [item.record, item]));
  return new Map(
    lookup.workspace.sources.flatMap((source) =>
      source.index.records.map((record) => {
        const resolution = graph.get(record);
        if (!resolution) {
          throw new Error(`Missing membership resolution for "${record.entry.name}".`);
        }
        const { membership: _previous, ...entry } = record.entry;
        if (resolution.status === "none") return [record, entry];
        let membership: CssMembership;
        if (resolution.status === "unresolved") {
          membership = { status: "unresolved", reason: resolution.reason };
        } else {
          const parent = origins.get(resolution.parent);
          if (!parent) {
            throw new Error(`Missing membership parent provenance for "${record.entry.name}".`);
          }
          membership = {
            status: "resolved",
            parent: {
              name: resolution.parent.entry.name,
              kind: resolution.parent.entry.kind,
              ...(parent.source.sourceKey ? { sourceKey: parent.source.sourceKey } : {}),
              ...(parent.providerId ? { providerId: parent.providerId } : {}),
            },
            restricted: resolution.restricted,
            implied: resolution.implied,
            reciprocal: resolution.reciprocal,
            missingReciprocity: resolution.missingReciprocity,
            conflict: resolution.conflict,
            restrictionMismatch: resolution.restrictionMismatch,
          };
        }
        return [record, { ...entry, membership }];
      }),
    ),
  );
}
