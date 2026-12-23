import {
  parseAffectsHeader,
  parseReference,
  stateSelector,
  structureSelectorOccurrences,
  type CssDocReference,
  type StructureNode,
} from "@cssdoc/core";
import { parsePartModifierArg } from "@cssdoc/core/lite";
import {
  classSelector,
  matchSelectorSubject,
  modifiersMatchingSelector,
  partPseudoSurfaces,
  partStateSurfaces,
  resolvePartModifierSubject,
} from "@cssdoc/core/selectors";
import {
  memberKey,
  partModifierMemberKey,
  partPseudoMemberKey,
  partStateMemberKey,
  normalizeSelectorMemberSubject,
  resolveContainerMemberReference,
  resolveMediaMemberReference,
  resolveNamedMemberReference,
  resolveRecordReference,
  resolveScopeMemberReference,
  resolveSelectorMemberReference,
  resolveSupportsMemberReference,
  type NamedMemberOccurrence,
  type MembershipResolution,
  type ReferenceLookup,
  type ReferenceLookupScope,
  type ReferenceSource,
  type RecordInfo,
  type SelectorMemberOccurrence,
} from "@cssdoc/index";
import { AT_CHAR } from "@cssdoc/regex";

import { isEnabledAuthoredTag } from "../diagnostics/grammar.ts";
import type { Diagnostic } from "../types.ts";
import { warn } from "./diagnostics.ts";
import type { RecordModelContext } from "./record-context.ts";
import { parentStructureReferences, structureGroups, structureWarning } from "./structure.ts";
import { atRuleSurfaceOccurrences, type AuthoredRecordTag } from "./surface.ts";

/** Resolves the uniquely named parent for an authored `@memberOf` relationship. */
function memberOfParent(
  info: RecordInfo,
  relation: NonNullable<RecordInfo["entry"]["memberOf"]>,
  context: RecordModelContext,
): { parent: RecordInfo } | { diagnostics: Diagnostic[] } {
  const resolution = resolveMembershipReference(relation.component, context);
  const unknownProvider = unknownProviderDiagnostic(info, "memberOf", resolution);
  if (unknownProvider) return { diagnostics: [unknownProvider] };
  if (resolution?.status === "missing") {
    return {
      diagnostics: [
        structureWarning(
          info,
          "reference-not-found",
          `${AT_CHAR}memberOf references "${relation.component}", but no documented record with that name was found.`,
          undefined,
          "memberOf",
        ),
      ],
    };
  }
  if (resolution?.status === "ambiguous") {
    return {
      diagnostics: [
        ambiguousRecordReference(
          info,
          relation.component,
          resolution.candidates.length,
          "memberOf",
          `${AT_CHAR}memberOf`,
        ),
      ],
    };
  }
  return resolution?.status === "resolved"
    ? { parent: resolution.candidate.record }
    : { diagnostics: [] };
}

/** Resolves a membership target within the active workspace and provider scopes. */
function resolveMembershipReference(name: string, context: RecordModelContext) {
  const parsed = parseReference(name);
  if (!parsed.ok || parsed.reference.member) return undefined;
  return resolveRecordReference(parsed.reference, context.referenceLookup);
}

/** Reports a provider ID absent from an explicitly supplied provider registry. */
function unknownProviderDiagnostic(
  info: RecordInfo,
  tag: string,
  resolution: ReturnType<typeof resolveRecordReference> | undefined,
): Diagnostic | undefined {
  if (resolution?.status !== "unavailable" || resolution.reason !== "unknown-provider") {
    return undefined;
  }
  return structureWarning(
    info,
    "reference-not-found",
    `Unknown provider "${resolution.providerId}".`,
    undefined,
    tag,
  );
}

/** Reports missing, ambiguous, self, or cyclic documentation inheritance targets. */
export function documentationInheritanceDiagnostics(
  info: RecordInfo,
  context: RecordModelContext,
): Diagnostic[] {
  const target = info.entry.extends?.trim();
  if (!target) return [];
  const parsed = parseReference(target);
  if (!parsed.ok || parsed.reference.member) {
    return [
      structureWarning(
        info,
        "malformed-tag-header",
        `Invalid @extends record reference "${target}".`,
        undefined,
        "extends",
      ),
    ];
  }
  const resolution = resolveRecordReference(parsed.reference, context.referenceLookup);
  const unknownProvider = unknownProviderDiagnostic(info, "extends", resolution);
  if (unknownProvider) return [unknownProvider];
  if (resolution.status === "missing") {
    return [
      structureWarning(
        info,
        "reference-not-found",
        `@extends references "${target}", but no documented record with that name was found.`,
        undefined,
        "extends",
      ),
    ];
  }
  if (resolution.status === "ambiguous") {
    return [
      ambiguousRecordReference(info, target, resolution.candidates.length, "extends", "@extends"),
    ];
  }
  if (resolution.status !== "resolved" || context.inheritance.get(info)?.status !== "cycle") {
    return [];
  }
  return [
    structureWarning(
      info,
      "inheritance-cycle",
      `Documentation inheritance for "${info.entry.name}" contains a cycle through "${resolution.candidate.record.entry.name}".`,
      undefined,
      "extends",
    ),
  ];
}

/** Finds the membership resolution for a record or its shared entry. */
function membershipResolution(info: RecordInfo, context: RecordModelContext) {
  return context.membershipGraph.get(info) ?? context.membershipByEntry.get(info.entry);
}

/** Reports conflicting child-side membership claims. */
function childMembershipConflict(
  info: RecordInfo,
  resolution: MembershipResolution | undefined,
): Diagnostic | undefined {
  if (
    resolution?.status !== "unresolved" ||
    resolution.reason !== "conflict" ||
    resolution.claims.some((claim) => claim.side !== "child") ||
    resolution.claims.length < 2
  ) {
    return undefined;
  }
  return structureWarning(
    info,
    "relationship-conflict",
    `Membership declarations for "${info.entry.name}" name conflicting parents.`,
    undefined,
    "memberOf",
  );
}

/** Checks a resolved child's reciprocity and restriction requirements. */
function resolvedChildMembershipDiagnostics(
  info: RecordInfo,
  resolution: Extract<MembershipResolution, { status: "resolved" }>,
): Diagnostic[] {
  const { parent } = resolution;
  const selectedChildClaim = resolution.claims.find(
    (claim) =>
      claim.side === "child" &&
      claim.resolution.status === "resolved" &&
      claim.resolution.candidate.record === parent,
  );
  if (!selectedChildClaim) return [];
  const diagnostics: Diagnostic[] = [];
  if (resolution.missingReciprocity) {
    diagnostics.push(
      structureWarning(
        info,
        "missing-membership-reciprocity",
        `${AT_CHAR}memberOf "${parent.entry.name}" isn't reflected by the parent's ${AT_CHAR}member declaration.`,
        undefined,
        "memberOf",
      ),
    );
  }
  if (resolution.restricted && !parentStructureReferences(parent, info)) {
    diagnostics.push(
      restrictedMemberOutsideStructure(
        info,
        info.entry.name,
        selectedChildClaim.target,
        "memberOf",
      ),
    );
  }
  return diagnostics;
}

/** Checks child-side membership resolution, reciprocity, and restrictions. */
export function memberOfRelationDiagnostics(
  info: RecordInfo,
  context: RecordModelContext,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const relation of info.entry.memberOfDeclarations ??
    (info.entry.memberOf ? [info.entry.memberOf] : [])) {
    const target = memberOfParent(info, relation, context);
    if ("diagnostics" in target) diagnostics.push(...target.diagnostics);
  }
  const resolution = membershipResolution(info, context);
  const conflict = childMembershipConflict(info, resolution);
  if (conflict) diagnostics.push(conflict);
  if (resolution?.status === "resolved") {
    diagnostics.push(...resolvedChildMembershipDiagnostics(info, resolution));
  }
  return diagnostics;
}

/** Reports member names that do not resolve to documented records. */
export function unknownMembersDiagnostics(
  info: RecordInfo,
  context: RecordModelContext,
): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const memberName of info.entry.members ?? []) {
    const resolution = resolveMembershipReference(memberName, context);
    const unknownProvider = unknownProviderDiagnostic(info, "member", resolution);
    if (unknownProvider) {
      result.push(unknownProvider);
      continue;
    }
    if (resolution?.status === "missing") {
      result.push(
        structureWarning(
          info,
          "reference-not-found",
          `${AT_CHAR}member references "${memberName}", but no documented record with that name was found.`,
          undefined,
          "member",
        ),
      );
    } else if (resolution?.status === "ambiguous") {
      result.push(
        ambiguousRecordReference(
          info,
          memberName,
          resolution.candidates.length,
          "member",
          `${AT_CHAR}member`,
        ),
      );
    }
  }
  return result;
}

/** Reports an unqualified record reference that matches multiple indexed records. */
function ambiguousRecordReference(
  info: RecordInfo,
  name: string,
  count: number,
  tag: string,
  reference: string,
): Diagnostic {
  return structureWarning(
    info,
    "ambiguous-reference",
    `${reference} references "${name}", but ${count} documented records with that name make the reference ambiguous.`,
    undefined,
    tag,
  );
}

/** Checks parent-side member declarations against their target records. */
export function parentMemberDeclarationDiagnostics(
  info: RecordInfo,
  context: RecordModelContext,
): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const declaration of coalescedMemberDeclarations(info)) {
    const resolved = resolveMembershipReference(declaration.name, context);
    if (resolved?.status !== "resolved") continue;
    const member = resolved.candidate.record;
    const membership = membershipResolution(member, context);
    if (!membership || membership.status === "none") continue;
    result.push(...parentMemberClaimDiagnostics(info, declaration, member, membership));
  }
  return result;
}

/** Merges repeated parent-side declarations, preserving restrictions. */
function coalescedMemberDeclarations(info: RecordInfo) {
  const declarations = new Map<string, { name: string; private: boolean }>();
  for (const claim of info.entry.memberDeclarations ?? []) {
    const existing = declarations.get(claim.name);
    if (existing) existing.private ||= claim.private;
    else declarations.set(claim.name, { ...claim });
  }
  return declarations.values();
}

/** Collects the distinct parent names claimed by a membership. */
function membershipParentNames(
  membership: Exclude<MembershipResolution, { status: "none" }>,
): string[] {
  const parents = new Set(
    membership.claims
      .filter((claim) => claim.side === "parent")
      .map((claim) => claim.owner.entry.name),
  );
  for (const claim of membership.claims) {
    if (claim.side === "child" && claim.resolution.status === "resolved") {
      parents.add(claim.resolution.candidate.record.entry.name);
    }
  }
  return [...parents].toSorted();
}

/** Checks a parent-side membership declaration against the child's explicit relationship. */
function parentMemberClaimDiagnostics(
  info: RecordInfo,
  declaration: NonNullable<RecordInfo["entry"]["memberDeclarations"]>[number],
  member: RecordInfo,
  membership: Exclude<MembershipResolution, { status: "none" }>,
): Diagnostic[] {
  const conflict =
    membership.status === "resolved" ? membership.conflict : membership.reason === "conflict";
  const diagnostics: Diagnostic[] = [];
  if (conflict) {
    const parentClaim = membership.claims.find((claim) => claim.side === "parent");
    if (parentClaim?.owner.entry === info.entry) {
      const parents = membershipParentNames(membership);
      diagnostics.push(
        structureWarning(
          info,
          "relationship-conflict",
          `Membership declarations for "${declaration.name}" name conflicting parents (${parents.join(", ")}).`,
          undefined,
          "member",
        ),
      );
    }
  }
  if (membership.status !== "resolved" || membership.parent.entry !== info.entry) {
    return diagnostics;
  }
  if (!membership.reciprocal) {
    diagnostics.push(...missingChildMembershipDiagnostics(info, declaration, member, membership));
    return diagnostics;
  }
  if (!membership.restrictionMismatch) return diagnostics;
  diagnostics.push(
    structureWarning(
      info,
      "restriction-mismatch",
      `${AT_CHAR}member "${declaration.name}" and its ${AT_CHAR}memberOf declaration disagree about whether membership is restricted.`,
      undefined,
      "member",
    ),
  );
  return diagnostics;
}

/** Reports required reciprocity and invalid restricted membership for an unclaimed child. */
function missingChildMembershipDiagnostics(
  info: RecordInfo,
  declaration: NonNullable<RecordInfo["entry"]["memberDeclarations"]>[number],
  member: RecordInfo,
  membership: Extract<MembershipResolution, { status: "resolved" }>,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (membership.missingReciprocity) {
    diagnostics.push(
      structureWarning(
        info,
        "missing-membership-reciprocity",
        `${AT_CHAR}member "${declaration.name}" isn't reflected by the child's ${AT_CHAR}memberOf declaration.`,
        undefined,
        "member",
      ),
    );
  }
  if (membership.restricted && !parentStructureReferences(info, member)) {
    diagnostics.push(
      restrictedMemberOutsideStructure(info, declaration.name, info.entry.name, "member"),
    );
  }
  return diagnostics;
}

/** Collects structure nodes whose selectors are backed by the record's CSS. */
function wrapperEffectOccurrences(info: RecordInfo): SelectorMemberOccurrence[] {
  const sources = info.selectorSources;
  if (!sources) return [];
  return structureSelectorOccurrences(structureGroups(info).flat()).flatMap(({ selector }) =>
    matchSelectorSubject(selector, sources, "wrapper") === "found"
      ? [{ kind: "wrapper" as const, selector }]
      : [],
  );
}

/** Collects source-backed occurrences of part-owned states and pseudo-elements. */
function partSurfaceEffectOccurrences(
  info: RecordInfo,
  index: ReferenceSource["index"],
): SelectorMemberOccurrence[] {
  const surfaces = [
    ...info.entry.parts.flatMap((part) =>
      (part.modifiers ?? []).flatMap((modifier) => {
        const selector = modifier.selector ?? index.matcher.selectorFor(modifier.name);
        const key = partModifierMemberKey(part, modifier);
        return [
          { kind: "modifier" as const, selector, key },
          {
            kind: "modifier" as const,
            selector: `${part.selector ?? classSelector(part.name)}${selector}`,
            key,
          },
        ];
      }),
    ),
    ...partPseudoSurfaces(info.entry.parts).map(({ part, pseudo, selector }) => ({
      kind: "pseudo-element" as const,
      selector,
      key: partPseudoMemberKey(part, pseudo),
    })),
    ...partStateSurfaces(info.entry.parts).map(({ part, state, selector }) => ({
      kind: "state" as const,
      selector,
      key: partStateMemberKey(part, state),
    })),
  ];
  return surfaces.flatMap(({ kind, selector, key }) => {
    const span = key === undefined ? undefined : info.memberSpans.get(key);
    return span ? [{ kind, selector, span }] : [];
  });
}

/** Builds source-backed selector occurrences for effect target resolution. */
function effectSource(source: ReferenceSource): ReferenceSource {
  const { index } = source;
  const occurrences = new Map<RecordInfo, SelectorMemberOccurrence[]>();
  const named = new Map<RecordInfo, NamedMemberOccurrence[]>();
  for (const info of index.records) {
    if (!info.docCommentSpan || !info.selectorText.trim()) continue;
    occurrences.set(info, [
      ...info.entry.modifiers.map((item) => ({
        kind: "modifier" as const,
        selector: item.selector ?? index.matcher.selectorFor(item.name),
      })),
      ...info.entry.parts.map((item) => ({
        kind: "part" as const,
        selector: item.selector ?? `.${item.name}`,
      })),
      ...wrapperEffectOccurrences(info),
      ...info.entry.states
        .filter((item) => info.memberSpans.has(memberKey("state", item.name)))
        .map((item) => ({ kind: "state" as const, selector: stateSelector(item) })),
      ...info.entry.pseudoElements
        .filter((item) => info.memberSpans.has(memberKey("pseudo-element", item.name)))
        .map((item) => ({
          kind: "pseudo-element" as const,
          selector: `::${item.name}`,
        })),
      ...partSurfaceEffectOccurrences(info, index),
    ]);
    named.set(info, [
      ...info.entry.shadowParts.map((member) => ({ kind: "csspart" as const, member })),
      ...info.entry.slots.map((member) => ({ kind: "slot" as const, member })),
      ...info.entry.cssPropertiesDeclared.map((member) => ({ kind: "property" as const, member })),
      ...info.entry.cssPropertiesConsumed.map((member) => ({ kind: "token" as const, member })),
      ...atRuleSurfaceOccurrences(info),
    ]);
  }
  return {
    ...source,
    membersComplete: source.membersComplete ?? source.namedMemberOccurrences === undefined,
    namedMemberOccurrences: source.namedMemberOccurrences ?? named,
    selectorMembersComplete:
      source.selectorMembersComplete ?? source.selectorMemberOccurrences === undefined,
    selectorMemberOccurrences: source.selectorMemberOccurrences ?? occurrences,
  };
}

/** Adds effect occurrences without changing scope completeness or source provenance. */
function effectScope(scope: ReferenceLookupScope): ReferenceLookupScope {
  return { ...scope, sources: scope.sources.map(effectSource) };
}

/** Builds effect lookups once for each record-diagnostic context. */
function effectLookup(context: RecordModelContext): ReferenceLookup {
  if (context.effectLookup) return context.effectLookup;
  const { workspace, providers } = context.referenceLookup;
  context.effectLookup = {
    workspace: effectScope(workspace),
    ...(providers
      ? { providers: new Map([...providers].map(([id, scope]) => [id, effectScope(scope)])) }
      : {}),
  };
  return context.effectLookup;
}

/** Checks whether an otherwise matching structure node has indeterminate CSS backing. */
function wrapperBackingUnavailable(
  nodes: StructureNode[],
  sources: readonly string[],
  subjectKey: string,
): boolean {
  return structureSelectorOccurrences(nodes).some(({ selector }) => {
    const key = normalizeSelectorMemberSubject(selector, "wrapper");
    return (
      key.status === "valid" &&
      key.key === subjectKey &&
      matchSelectorSubject(selector, sources, "wrapper") === "unavailable"
    );
  });
}

/** Resolves a wrapper only when its structure and CSS evidence are sufficient. */
function resolveWrapperEffect(
  reference: CssDocReference,
  subjectText: string,
  lookup: ReferenceLookup,
) {
  const resolution = resolveSelectorMemberReference(reference, lookup);
  if (resolution.status === "invalid-subject" || resolution.status === "unavailable") {
    return resolution;
  }
  const record = resolveRecordReference(reference, lookup);
  if (record.status !== "resolved") return resolution;
  const info = record.candidate.record;
  const nodes = structureGroups(info).flat();
  if (nodes.length === 0 || !info.selectorSources) {
    return { status: "unavailable" as const };
  }
  const subject = normalizeSelectorMemberSubject(subjectText, "wrapper");
  if (subject.status !== "valid") return { status: "unavailable" as const };
  if (
    resolution.status !== "ambiguous" &&
    wrapperBackingUnavailable(nodes, info.selectorSources, subject.key)
  ) {
    return { status: "unavailable" as const };
  }
  return resolution;
}

/** Checks whether an effect member kind uses the selector-member resolver. */
function isSelectorEffectKind(kind: string): boolean {
  return kind === "modifier" || kind === "part" || kind === "state" || kind === "pseudo-element";
}

/** Resolves a record or its typed target through the shared reference resolver. */
function resolveEffectTarget(reference: CssDocReference, lookup: ReferenceLookup) {
  if (reference.member?.kind === undefined) return resolveRecordReference(reference, lookup);
  if (isSelectorEffectKind(reference.member.kind)) {
    return resolveSelectorMemberReference(reference, lookup);
  }
  if (reference.member.kind === "wrapper") {
    return resolveWrapperEffect(reference, reference.member.subject, lookup);
  }
  if (reference.member.kind === "scope") return resolveScopeMemberReference(reference, lookup);
  if (reference.member.kind === "media") return resolveMediaMemberReference(reference, lookup);
  if (reference.member.kind === "supports") {
    return resolveSupportsMemberReference(reference, lookup);
  }
  if (reference.member.kind === "container") {
    return resolveContainerMemberReference(reference, lookup);
  }
  return resolveNamedMemberReference(reference, lookup);
}

/** Reports one effect diagnostic at its authored tag. */
function effectWarning(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  rule: string,
  message: string,
): Diagnostic {
  return warn({
    aspect: "record",
    rule,
    tag: "affects",
    message,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

/** Validates one shared record or member reference in an effects block. */
function effectTargetDiagnostics(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  target: string,
  lookup: ReferenceLookup,
): Diagnostic[] {
  const parsed = parseReference(target);
  if (!parsed.ok) {
    return [
      effectWarning(info, tag, "malformed-tag-header", `Invalid @affects target "${target}".`),
    ];
  }
  const owner = resolveRecordReference(parsed.reference, lookup);
  if (owner.status === "unavailable" && owner.reason === "unknown-provider") {
    return [
      effectWarning(info, tag, "reference-not-found", `Unknown provider "${owner.providerId}".`),
    ];
  }
  const result = resolveEffectTarget(parsed.reference, lookup);
  if (result.status === "resolved" || result.status === "unavailable") return [];
  const rule = effectResolutionRule(result);
  return [effectWarning(info, tag, rule, `@affects target "${target}" is ${result.status}.`)];
}

/** Maps a failed effect resolution to its diagnostic rule. */
function effectResolutionRule(
  result: Exclude<ReturnType<typeof resolveEffectTarget>, { status: "resolved" | "unavailable" }>,
): string {
  if (result.status === "missing") return "reference-not-found";
  if (result.status === "invalid-subject") return "invalid-surface-subject";
  return "stage" in result && result.stage === "member"
    ? "ambiguous-surface"
    : "ambiguous-reference";
}

/** Validates an owner-qualified effect source. */
function qualifiedEffectSourceDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  subject: string,
  qualified: NonNullable<ReturnType<typeof parsePartModifierArg>>,
): Diagnostic | undefined {
  const found = resolvePartModifierSubject(info.entry.parts, qualified.owner, qualified.modifier);
  if (found.status === "resolved" || !info.selectorText.trim()) return undefined;
  const rule =
    found.status === "ambiguous"
      ? "ambiguous-surface"
      : found.status === "invalid-subject"
        ? "invalid-surface-subject"
        : "surface-not-found";
  return effectWarning(info, tag, rule, `Modifier "${subject}" is not unique in this record.`);
}

/** Validates the modifier that owns an authored effect. */
function effectSourceDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  subject: string,
  context: RecordModelContext,
): Diagnostic | undefined {
  const qualified = parsePartModifierArg(subject);
  if (qualified) return qualifiedEffectSourceDiagnostic(info, tag, subject, qualified);
  const source = normalizeSelectorMemberSubject(subject, "modifier");
  const matches =
    source.status === "valid"
      ? modifiersMatchingSelector(
          [...info.entry.modifiers, ...info.entry.parts.flatMap((part) => part.modifiers ?? [])],
          source.key,
          (name) => context.siblingIndex.matcher.selectorFor(name),
        )
      : [];
  return source.status === "invalid"
    ? effectWarning(info, tag, "invalid-surface-subject", `Invalid modifier "${subject}".`)
    : source.status === "valid" && matches.length === 0 && info.selectorText.trim()
      ? effectWarning(
          info,
          tag,
          "surface-not-found",
          `Modifier "${subject}" is not defined in this record.`,
        )
      : matches.length > 1
        ? effectWarning(
            info,
            tag,
            "ambiguous-surface",
            `Modifier "${subject}" is ambiguous in this record.`,
          )
        : undefined;
}

/** Reports malformed or unresolvable authored effect references. */
export function affectsDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const tags = (info.authoredDocTags ?? []).filter((tag) => isEnabledAuthoredTag(tag, "affects"));
  if (tags.length === 0) return [];
  const lookup = effectLookup(context);
  return tags.flatMap((tag) => {
    const header = parseAffectsHeader(tag.argument);
    if (!header) {
      return [effectWarning(info, tag, "malformed-tag-header", "Invalid @affects header.")];
    }
    const sourceDiagnostic = effectSourceDiagnostic(info, tag, header.source, context);
    return [
      ...(sourceDiagnostic ? [sourceDiagnostic] : []),
      ...header.targets.flatMap((target) => effectTargetDiagnostics(info, tag, target, lookup)),
    ];
  });
}

/** Creates the restriction diagnostic at the tag that authored the claim. */
function restrictedMemberOutsideStructure(
  info: RecordInfo,
  memberName: string,
  parentName: string,
  tag: string,
): Diagnostic {
  return structureWarning(
    info,
    "restricted-member-outside-structure",
    `"${memberName}" is restricted to "${parentName}", but the parent's ${AT_CHAR}structure doesn't reference it.`,
    undefined,
    tag,
  );
}
