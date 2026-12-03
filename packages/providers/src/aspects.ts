/**
 * The aspect modules. Each documented aspect contributes some of: author-side model diagnostics,
 * consumer-side usage diagnostics, completions, hover, and definitions. All six aspects the model
 * carries are represented; the component hover folds in the structure, state, and condition facts, and
 * the generators (phase 3) surface them further. `index.ts` aggregates these into the public API.
 *
 * @module
 */
import {
  type CssDocConfiguration,
  type CssDocReference,
  type ExampleFilter,
  type CssPropertyDeclared,
  type StructureNode,
  parseAffectsHeader,
  parseReference,
  splitModifierArg,
  splitPartArg,
  structureSelectorOccurrences,
} from "@cssdoc/core";
import { sanitizeMarkdownLinks } from "@cssdoc/core/prose";
import {
  explicitModifierTarget,
  matchSelectorSubject,
  modifiersMatchingSelector,
} from "@cssdoc/core/selectors";
import {
  type ClassUsage,
  type CssDocIndex,
  type Location,
  type NamedMemberOccurrence,
  type PropertyAssignment,
  type PropertyUsage,
  type ReferenceLookup,
  type RecordInfo,
  type SelectorMemberOccurrence,
  memberKey,
  normalizeSelectorMemberSubject,
  resolveNamedMemberReference,
  resolveContainerMemberReference,
  resolveMediaMemberReference,
  resolveRecordReference,
  resolveScopeMemberReference,
  resolveSelectorMemberReference,
  resolveSupportsMemberReference,
} from "@cssdoc/index";
import { AT_CHAR, DOT_CHAR, PAREN_CLOSE_CHAR, PAREN_OPEN_CHAR } from "@cssdoc/regex";

import { warn } from "./aspects/diagnostics.ts";
import { codeSpan, escapeHoverProse, linkedSyntax } from "./aspects/hover-format.ts";
import { modifierTargetSelector } from "./aspects/modifier.ts";
import { partModel } from "./aspects/part.ts";
import { recordModelContext, type RecordModelContext } from "./aspects/record-context.ts";
import {
  DEFAULT_HOVER_REFERENCES,
  editorViewEntry,
  hoverDescription,
  recordSummary,
  referencesForEntry,
  renderRecordHover,
  type HoverReferenceContext,
  type RecordHoverEntry,
} from "./aspects/record-hover.ts";
import { matchesSelectorDefinition, stripDot } from "./aspects/selector-matching.ts";
import {
  parentStructureReferences,
  structureDiagnostics,
  structureGroups,
  structureWarning,
} from "./aspects/structure.ts";
import {
  atRuleSurfaceOccurrences,
  createRecordSurfaceDiagnostics,
  cssPartModel,
  stateSelector,
  type AuthoredRecordTag,
} from "./aspects/surface.ts";
import { checkElementUsage, checkPartUsage, checkStateUsage } from "./aspects/usage.ts";
import { matchesSyntax } from "./syntax.ts";
import type {
  Completion,
  Diagnostic,
  Hover,
  HoverDetail,
  HoverPresentation,
  RuleOptions,
  HoverSectionOrder,
  HoverSections,
  ResolvedNaming,
  UsageOptions,
} from "./types.ts";

/** Adds a record description only when the header has an unambiguous bare name. */
function scaffoldRecordSummary(info: RecordInfo): Diagnostic["fix"] {
  const tag = info.authoredDocTags?.find(
    (item) =>
      ["component", "utility", "declaration"].includes(item.canonicalName ?? "") &&
      item.known &&
      item.enabled,
  );
  if (!tag?.span || tag.hasDivider || tag.argument.trim() !== info.entry.name) return undefined;
  const position = {
    line: tag.span.start.line,
    column: tag.span.start.column + tag.headerText.trimEnd().length,
  };
  return { edits: [{ span: { start: position, end: position }, text: " - TODO." }] };
}

/**
 * Whether `selectorText` (the record's concatenated selectors) defines the modifier/part `selector`.
 *
 * When `selector` starts with `.` the check is class-aware: literal class token match, then `class`
 * attribute selectors evaluated with their CSS operator semantics (`*=` substring, `$=` suffix,
 * `~=`/`=` exact word; `^=` is intentionally excluded as it anchors to the base class).
 *
 * Simple attribute selectors use CSS-tree identity matching before falling back to an exact substring
 * check. Other selector forms retain the exact-substring behavior.
 */
export const selectorDefines: (selectorText: string, selector: string) => boolean =
  matchesSelectorDefinition;

/** Reports duplicate record IDs within and across kinds. */
function duplicateRecordDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const result: Diagnostic[] = [];
  const { entry } = info;
  if ((context.sameKindCounts.get(`${entry.kind}:${entry.name}`) ?? 0) > 1) {
    result.push(
      warn({
        aspect: "record",
        rule: "duplicate-record-id",
        message: `Record id "${entry.name}" is duplicated for kind "${entry.kind}" in this scope.`,
        record: entry.name,
        span: info.span,
      }),
    );
  }
  const kinds = context.nameKinds.get(entry.name);
  if ((kinds?.size ?? 0) > 1) {
    result.push(
      warn({
        aspect: "record",
        rule: "duplicate-record-id-cross-kind",
        message: `Record id "${entry.name}" is shared across kinds (${[...(kinds ?? [])].toSorted().join(", ")}); use typed structure refs like ${AT_CHAR}component ${entry.name}.`,
        record: entry.name,
        span: info.span,
      }),
    );
  }
  return result;
}

/** Reports references without a matching annotation legend entry. */
function annotationRefDiagnostics(info: RecordInfo): Diagnostic[] {
  const refs = info.entry.refs ?? [];
  if (refs.length === 0) return [];
  const annotations = new Set((info.entry.annotations ?? []).map((annotation) => annotation.ref));
  const result: Diagnostic[] = [];
  for (const ref of refs) {
    const refId = typeof ref === "object" ? ref.ref : ref;
    if (annotations.has(refId)) continue;
    result.push(
      warn({
        aspect: "record",
        rule: "unknown-annotation-ref",
        message: `${AT_CHAR}ref ${refId} has no matching annotation legend entry in "${info.entry.name}".`,
        record: info.entry.name,
        span: info.span,
      }),
    );
  }
  return result;
}

/** Reports multiple values for properties on readonly or frozen records. */
function propertyValueDiagnostics(info: RecordInfo): Diagnostic[] {
  const decorators = new Set(info.entry.decorators);
  const result: Diagnostic[] = [];
  if (decorators.has("readonly") || decorators.has("frozen")) {
    const label = decorators.has("frozen") ? "frozen" : "readonly";
    for (const [property, values] of info.propertyValues ?? []) {
      if (values.size <= 1) continue;
      result.push(
        warn({
          aspect: "record",
          rule: "readonly-redefinition",
          message: `${AT_CHAR}${label} record "${info.entry.name}" redefines "${property}" with multiple values (${[...values].map((value) => codeSpan(value)).join(", ")}).`,
          record: info.entry.name,
          span: info.span,
        }),
      );
    }
  }
  return result;
}

/** Reports disallowed reset values on sealed or frozen properties. */
function sealedValueDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const decorators = new Set(info.entry.decorators);
  if (!decorators.has("sealed") && !decorators.has("frozen")) return [];
  const label = decorators.has("frozen") ? "frozen" : "sealed";
  const result: Diagnostic[] = [];
  for (const usage of info.resetValueUsages ?? []) {
    const keyword = context.disallowedKeyword(usage.value);
    if (!keyword) continue;
    result.push(
      warn({
        aspect: "record",
        rule: "sealed-reset-value",
        message: `${AT_CHAR}${label} record "${info.entry.name}" uses disallowed reset-like value keyword "${keyword}" on "${usage.property}".`,
        record: info.entry.name,
        span: usage.span ?? info.span,
      }),
    );
  }
  return result;
}

/** Reports missing summaries and configured component-name violations. */
function recordMetadataDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const result: Diagnostic[] = [];
  const deprecationDiagnostic = recordDeprecationDiagnostic(info);
  if (deprecationDiagnostic) result.push(deprecationDiagnostic);
  const stage = info.entry.releaseStage;
  if (stage !== undefined && !context.releaseStages.has(stage)) {
    result.push(
      warn({
        aspect: "record",
        rule: "unknown-release-stage",
        message: `Release stage "${stage}" isn't configured.`,
        record: info.entry.name,
        span: info.docCommentSpan ?? info.span,
      }),
    );
  }
  if (!info.entry.summary?.trim()) {
    result.push(
      warn({
        aspect: "record",
        rule: "missing-summary",
        message: `Record "${info.entry.name}" has no description in its header.`,
        record: info.entry.name,
        span: info.span,
        fix: scaffoldRecordSummary(info),
      }),
    );
  }
  const { naming } = context;
  if (
    naming?.component &&
    info.entry.kind === "component" &&
    info.entry.className.startsWith(DOT_CHAR) &&
    !naming.component.test(stripDot(info.entry.className))
  ) {
    result.push(
      warn({
        aspect: "record",
        rule: "component-name-case",
        message: `Component class "${info.entry.className}" doesn't match the configured name case.`,
        record: info.entry.name,
        span: info.span,
      }),
    );
  }
  return result;
}

/** Reports a bare record-level deprecation when replacement text is required. */
function recordDeprecationDiagnostic(info: RecordInfo): Diagnostic | undefined {
  const tag = info.authoredDocTags?.find(
    (authoredTag) => authoredTag.canonicalName === "deprecated",
  );
  if (!tag?.known || !tag.enabled || tag.argument.trim()) return undefined;
  return warn({
    aspect: "record",
    rule: "record-deprecation-requires-replacement",
    tag: "deprecated",
    message: `Deprecated record "${info.entry.name}" doesn't identify a replacement.`,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

/** Resolves the uniquely named parent for an authored `@memberOf` relationship. */
function memberOfParent(
  info: RecordInfo,
  relation: NonNullable<RecordInfo["entry"]["memberOf"]>,
  context: RecordModelContext,
): { parent: RecordInfo } | { diagnostics: Diagnostic[] } {
  const parentCount = context.siblingNameCounts.get(relation.component) ?? 0;
  if (parentCount === 0) {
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
  if (parentCount > 1) {
    return {
      diagnostics: [
        ambiguousRecordReference(
          info,
          relation.component,
          parentCount,
          "memberOf",
          `${AT_CHAR}memberOf`,
        ),
      ],
    };
  }
  const parent = context.siblingIndex.records.find(
    (record) => record.entry.name === relation.component,
  );
  return parent ? { parent } : { diagnostics: [] };
}

/** Reports missing, ambiguous, self, or cyclic documentation inheritance targets. */
function documentationInheritanceDiagnostics(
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

/** Returns a child-side missing-reciprocity diagnostic when the parent has no matching claim. */
function memberOfReciprocityDiagnostic(
  info: RecordInfo,
  parent: RecordInfo,
  context: RecordModelContext,
): Diagnostic | undefined {
  if (context.membership.reciprocity === "infer") return undefined;
  const declarations = parent.entry.memberDeclarations?.filter(
    (declaration) => declaration.name === info.entry.name,
  );
  if (declarations?.length) return undefined;
  return structureWarning(
    info,
    "missing-membership-reciprocity",
    `${AT_CHAR}memberOf "${parent.entry.name}" isn't reflected by the parent's ${AT_CHAR}member declaration.`,
    undefined,
    "memberOf",
  );
}

/** Detects an explicit parent-side claim that conflicts with the child's `@memberOf` target. */
function hasConflictingParentClaim(
  info: RecordInfo,
  relation: NonNullable<RecordInfo["entry"]["memberOf"]>,
  context: RecordModelContext,
): boolean {
  return (context.siblingMemberClaims.get(info.entry.name) ?? []).some(
    (claim) => claim.entry.name !== relation.component,
  );
}

/** Checks child-side membership resolution, reciprocity, and restrictions. */
function memberOfRelationDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const relation = info.entry.memberOf;
  if (!relation) return [];
  const resolution = memberOfParent(info, relation, context);
  if ("diagnostics" in resolution) return resolution.diagnostics;
  const { parent } = resolution;
  if (hasConflictingParentClaim(info, relation, context)) return [];
  const diagnostics: Diagnostic[] = [];
  const reciprocity = memberOfReciprocityDiagnostic(info, parent, context);
  if (reciprocity) diagnostics.push(reciprocity);
  const declarations = parent.entry.memberDeclarations?.filter(
    (declaration) => declaration.name === info.entry.name,
  );
  const restricted = relation.private || declarations?.some((declaration) => declaration.private);
  if (restricted && !parentStructureReferences(parent, info)) {
    diagnostics.push(
      restrictedMemberOutsideStructure(info, info.entry.name, relation.component, "memberOf"),
    );
  }
  return diagnostics;
}

/** Reports member names that do not resolve to documented records. */
function unknownMembersDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const memberName of info.entry.members ?? []) {
    const candidateCount = context.siblingNameCounts.get(memberName) ?? 0;
    if (candidateCount === 0) {
      result.push(
        structureWarning(
          info,
          "reference-not-found",
          `${AT_CHAR}member references "${memberName}", but no documented record with that name was found.`,
          undefined,
          "member",
        ),
      );
    } else if (candidateCount > 1) {
      result.push(
        ambiguousRecordReference(info, memberName, candidateCount, "member", `${AT_CHAR}member`),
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

/** Finds a named component record, preferring component-kind matches. */
function findMemberRecord(
  info: RecordInfo,
  name: string,
  index: CssDocIndex,
): RecordInfo | undefined {
  return (
    index.records.find(
      (record) => record.entry.name === name && record.entry.kind === "component",
    ) ?? index.records.find((record) => record.entry.name === name)
  );
}

/** Checks parent-side member declarations against their target records. */
function parentMemberDeclarationDiagnostics(
  info: RecordInfo,
  context: RecordModelContext,
): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const declaration of info.entry.memberDeclarations ?? []) {
    if ((context.siblingNameCounts.get(declaration.name) ?? 0) !== 1) continue;
    const member = findMemberRecord(info, declaration.name, context.siblingIndex);
    if (!member) continue;
    result.push(...parentMemberClaimDiagnostics(info, declaration, member, context));
  }
  return result;
}

/** Checks a parent-side membership declaration against the child's explicit relationship. */
function parentMemberClaimDiagnostics(
  info: RecordInfo,
  declaration: NonNullable<RecordInfo["entry"]["memberDeclarations"]>[number],
  member: RecordInfo,
  context: RecordModelContext,
): Diagnostic[] {
  const { memberOf } = member.entry;
  const claimedParents = [
    ...new Set(
      (context.siblingMemberClaims.get(declaration.name) ?? []).map((claim) => claim.entry.name),
    ),
  ].toSorted();
  const parents = new Set(claimedParents);
  if (memberOf) parents.add(memberOf.component);
  if (parents.size > 1) {
    if (claimedParents[0] !== info.entry.name) return [];
    return [
      structureWarning(
        info,
        "relationship-conflict",
        `Membership declarations for "${declaration.name}" name conflicting parents (${[...parents]
          .toSorted()
          .join(", ")}).`,
        undefined,
        "member",
      ),
    ];
  }
  if (!memberOf) {
    return missingChildMembershipDiagnostics(info, declaration, member, context);
  }
  if (declaration.private === memberOf.private) return [];
  return [
    structureWarning(
      info,
      "restriction-mismatch",
      `${AT_CHAR}member "${declaration.name}" and its ${AT_CHAR}memberOf declaration disagree about whether membership is restricted.`,
      undefined,
      "member",
    ),
  ];
}

/** Reports required reciprocity and invalid restricted membership for an unclaimed child. */
function missingChildMembershipDiagnostics(
  info: RecordInfo,
  declaration: NonNullable<RecordInfo["entry"]["memberDeclarations"]>[number],
  member: RecordInfo,
  context: RecordModelContext,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (context.membership.reciprocity === "require") {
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
  if (declaration.private && !parentStructureReferences(info, member)) {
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

/** Builds source-backed selector occurrences for effect target resolution. */
function effectLookup(index: CssDocIndex): ReferenceLookup {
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
    workspace: {
      complete: true,
      sources: [
        {
          index,
          membersComplete: true,
          namedMemberOccurrences: named,
          selectorMembersComplete: true,
          selectorMemberOccurrences: occurrences,
        },
      ],
    },
  };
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
function resolveWrapperEffect(reference: CssDocReference, lookup: ReferenceLookup) {
  const resolution = resolveSelectorMemberReference(reference, lookup);
  if (resolution.status === "invalid-subject" || resolution.status === "unavailable") {
    return resolution;
  }
  const record = resolveRecordReference(reference, lookup);
  if (record.status !== "resolved") return resolution;
  const info = record.candidate.record;
  const nodes = structureGroups(info).flat();
  if (nodes.length === 0 || !info.selectorSources || !reference.member) {
    return { status: "unavailable" as const };
  }
  const subject = normalizeSelectorMemberSubject(reference.member.subject, "wrapper");
  if (subject.status !== "valid") return { status: "unavailable" as const };
  if (
    resolution.status !== "ambiguous" &&
    wrapperBackingUnavailable(nodes, info.selectorSources, subject.key)
  ) {
    return { status: "unavailable" as const };
  }
  return resolution;
}

/** Resolves a record or its typed target through the shared reference resolver. */
function resolveEffectTarget(reference: CssDocReference, lookup: ReferenceLookup) {
  switch (reference.member?.kind) {
    case undefined:
      return resolveRecordReference(reference, lookup);
    case "modifier":
    case "part":
    case "state":
    case "pseudo-element":
      return resolveSelectorMemberReference(reference, lookup);
    case "wrapper":
      return resolveWrapperEffect(reference, lookup);
    case "scope":
      return resolveScopeMemberReference(reference, lookup);
    case "media":
      return resolveMediaMemberReference(reference, lookup);
    case "supports":
      return resolveSupportsMemberReference(reference, lookup);
    case "container":
      return resolveContainerMemberReference(reference, lookup);
    default:
      return resolveNamedMemberReference(reference, lookup);
  }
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
  const result = resolveEffectTarget(parsed.reference, lookup);
  if (result.status === "resolved" || result.status === "unavailable") return [];
  const rule =
    result.status === "missing"
      ? "reference-not-found"
      : result.status === "invalid-subject"
        ? "invalid-surface-subject"
        : "stage" in result && result.stage === "member"
          ? "ambiguous-surface"
          : "ambiguous-reference";
  return [effectWarning(info, tag, rule, `@affects target "${target}" is ${result.status}.`)];
}

/** Reports malformed or unresolvable authored effect references. */
function affectsDiagnostics(info: RecordInfo, context: RecordModelContext): Diagnostic[] {
  const tags = (info.authoredDocTags ?? []).filter(
    (tag) => tag.canonicalName === "affects" && tag.known && tag.enabled,
  );
  if (tags.length === 0) return [];
  const lookup = effectLookup(context.siblingIndex);
  return tags.flatMap((tag) => {
    const header = parseAffectsHeader(tag.argument);
    if (!header) {
      return [effectWarning(info, tag, "malformed-tag-header", "Invalid @affects header.")];
    }
    const source = normalizeSelectorMemberSubject(header.source, "modifier");
    const matches =
      source.status === "valid"
        ? modifiersMatchingSelector(info.entry.modifiers, source.key, (name) =>
            context.siblingIndex.matcher.selectorFor(name),
          )
        : [];
    const sourceDiagnostic =
      source.status === "invalid"
        ? effectWarning(
            info,
            tag,
            "invalid-surface-subject",
            `Invalid modifier "${header.source}".`,
          )
        : source.status === "valid" && matches.length === 0 && info.selectorText.trim()
          ? effectWarning(
              info,
              tag,
              "surface-not-found",
              `Modifier "${header.source}" is not defined in this record.`,
            )
          : matches.length > 1
            ? effectWarning(
                info,
                tag,
                "ambiguous-surface",
                `Modifier "${header.source}" is ambiguous in this record.`,
              )
            : undefined;
    return [
      ...(sourceDiagnostic ? [sourceDiagnostic] : []),
      ...header.targets.flatMap((target) => effectTargetDiagnostics(info, tag, target, lookup)),
    ];
  });
}

/** Validates CSS-backed endpoints of authored modifier relationships. */
function modifierRelationshipDiagnostics(info: RecordInfo, index: CssDocIndex): Diagnostic[] {
  if (!info.selectorText.trim()) return [];
  const authored = (info.authoredDocTags ?? []).flatMap((tag) => {
    if (tag.canonicalName !== "modifier" || !tag.known || !tag.enabled) return [];
    return tag.headerMetadata.flatMap((metadata) =>
      modifierRelationshipDiagnostic(info, index, tag, metadata),
    );
  });
  return [...authored, ...cssModifierRelationshipDiagnostics(info, index)];
}

/** Builds a documentation-name claim only when its selector is CSS-backed. */
function surfaceNameClaim(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
):
  | { kind: "modifier" | "part" | "wrapper"; name: string; key: string; tag: AuthoredRecordTag }
  | undefined {
  const kind = tag.canonicalName;
  if (
    !tag.known ||
    !tag.enabled ||
    (kind !== "modifier" && kind !== "part" && kind !== "wrapper")
  ) {
    return undefined;
  }
  const parsed = kind === "modifier" ? splitModifierArg(tag.argument) : splitPartArg(tag.argument);
  const selector =
    kind === "modifier" ? modifierTargetSelector(index, parsed.selector) : parsed.selector;
  const key = normalizeSelectorMemberSubject(selector, kind);
  if (
    key.status !== "valid" ||
    !info.selectorSources ||
    matchSelectorSubject(selector, info.selectorSources, kind) !== "found"
  ) {
    return undefined;
  }
  const name = kind === "modifier" ? index.matcher.normalizeMember(parsed.name) : parsed.name;
  return { kind, name, key: key.key, tag };
}

/** Reports CSS-backed selector annotations that assign one name to different surfaces. */
function surfaceNameCollisionDiagnostics(info: RecordInfo, index: CssDocIndex): Diagnostic[] {
  const claims = (info.authoredDocTags ?? []).flatMap((tag) => {
    const claim = surfaceNameClaim(info, index, tag);
    return claim ? [claim] : [];
  });
  return claims.flatMap((claim) => {
    const otherClaim = claims.some(
      (other) => other.kind === claim.kind && other.name === claim.name && other.key !== claim.key,
    );
    const surfaces =
      claim.kind === "modifier"
        ? info.entry.modifiers.map((item) => ({
            name: index.matcher.normalizeMember(item.name),
            selector: item.selector ?? index.matcher.selectorFor(item.name),
          }))
        : claim.kind === "part"
          ? info.entry.parts.map((item) => ({
              name: item.name,
              selector: item.selector ?? `.${item.name}`,
            }))
          : structureSelectorOccurrences(structureGroups(info).flat());
    const otherSurface = surfaces.some((surface) => {
      if (surface.name !== claim.name) return false;
      if (
        claim.kind === "wrapper" &&
        (!info.selectorSources ||
          matchSelectorSubject(surface.selector, info.selectorSources, "wrapper") !== "found")
      ) {
        return false;
      }
      const key = normalizeSelectorMemberSubject(surface.selector, claim.kind);
      return key.status === "valid" && key.key !== claim.key;
    });
    if (!otherClaim && !otherSurface) return [];
    return [
      warn({
        aspect: claim.kind === "wrapper" ? "record" : claim.kind,
        rule: "ambiguous-surface",
        tag: claim.kind,
        message: `The documentation name "${claim.name}" identifies multiple ${claim.kind} selectors.`,
        record: info.entry.name,
        span: claim.tag.span ?? info.docCommentSpan ?? info.span,
      }),
    ];
  });
}

/** Validates replacement targets supplied by inline CSS deprecation comments. */
function cssModifierRelationshipDiagnostics(info: RecordInfo, index: CssDocIndex): Diagnostic[] {
  return info.entry.modifiers.flatMap((modifier) => {
    const { deprecated } = modifier;
    if (deprecated?.canonicalSource !== "css" || !deprecated.target || !deprecated.targetSpan) {
      return [];
    }
    const rule = modifierTargetRule(info, index, deprecated.target);
    if (!rule) return [];
    return [
      warn({
        aspect: "modifier",
        rule,
        tag: "modifier",
        message: `CSS replacement "${deprecated.target}" cannot be uniquely resolved in this record.`,
        record: info.entry.name,
        span: deprecated.targetSpan,
      }),
    ];
  });
}

/** Validates one explicit alias or replacement endpoint. */
function modifierRelationshipDiagnostic(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  metadata: AuthoredRecordTag["headerMetadata"][number],
): Diagnostic[] {
  if (!isRelationshipMetadata(tag, metadata)) return [];
  const target = tag.headerText.slice(metadata.nameEnd, metadata.end - 1).trim();
  if (!target) return [];
  const endpoint = modifierEndpointDiagnostic(info, index, tag, metadata.tag, target);
  const selfReference =
    metadata.tag === "alias" ? modifierSelfAliasDiagnostic(info, index, tag, target) : undefined;
  const conflict =
    metadata.tag === "replacement"
      ? modifierReplacementConflict(info, index, tag, target)
      : undefined;
  return [endpoint, conflict, selfReference].filter(
    (diagnostic): diagnostic is Diagnostic => diagnostic !== undefined,
  );
}

/** Reports an invalid, missing, or ambiguous authored relationship endpoint. */
function modifierEndpointDiagnostic(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  kind: string,
  target: string,
): Diagnostic | undefined {
  const rule = modifierTargetRule(info, index, target);
  if (!rule) return undefined;
  const details = {
    "surface-not-found": "not defined in this record",
    "ambiguous-surface": "ambiguous",
    "invalid-surface-subject": "invalid",
  };
  return warn({
    aspect: "modifier",
    rule,
    tag: "modifier",
    message: `Modifier {@${kind}} target "${target}" is ${details[rule]}.`,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

/** An alias must name a different modifier from its source. */
function modifierSelfAliasDiagnostic(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  target: string,
): Diagnostic | undefined {
  const source = normalizeSelectorMemberSubject(
    modifierTargetSelector(index, splitModifierArg(tag.argument).selector),
    "modifier",
  );
  const destination = normalizeSelectorMemberSubject(
    modifierTargetSelector(index, target),
    "modifier",
  );
  if (
    source.status !== "valid" ||
    destination.status !== "valid" ||
    source.key !== destination.key
  ) {
    return undefined;
  }
  return warn({
    aspect: "modifier",
    rule: "relationship-conflict",
    tag: "modifier",
    message: `Modifier alias "${target}" must reference a different modifier.`,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

/** Reports an authored replacement that disagrees with CSS-owned deprecation metadata. */
function modifierReplacementConflict(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
  target: string,
): Diagnostic | undefined {
  const replacement = cssReplacementFor(info, index, tag);
  if (!replacement?.canonical) return undefined;
  const authoredKey = normalizeSelectorMemberSubject(
    modifierTargetSelector(index, target),
    "modifier",
  );
  const cssKey = normalizeSelectorMemberSubject(
    explicitModifierTarget(replacement.target) ?? index.matcher.selectorFor(replacement.canonical),
    "modifier",
  );
  if (
    authoredKey.status !== "valid" ||
    cssKey.status !== "valid" ||
    authoredKey.key === cssKey.key
  ) {
    return undefined;
  }
  return warn({
    aspect: "modifier",
    rule: "relationship-conflict",
    tag: "modifier",
    message: `Authored replacement "${target}" conflicts with CSS replacement "${replacement.target ?? replacement.canonical}".`,
    record: info.entry.name,
    span: tag.span ?? info.docCommentSpan ?? info.span,
  });
}

/** Reads the CSS-owned target for the uniquely matched documented modifier. */
function cssReplacementFor(
  info: RecordInfo,
  index: CssDocIndex,
  tag: AuthoredRecordTag,
): RecordInfo["entry"]["modifiers"][number]["deprecated"] {
  const source = splitModifierArg(tag.argument).selector;
  const key = normalizeSelectorMemberSubject(modifierTargetSelector(index, source), "modifier");
  if (key.status !== "valid") return undefined;
  const matches = modifiersMatchingSelector(info.entry.modifiers, key.key, (name) =>
    index.matcher.selectorFor(name),
  );
  const deprecated = matches.length === 1 ? matches[0].deprecated : undefined;
  return deprecated?.canonicalSource === "css" ? deprecated : undefined;
}

/** Filters metadata whose own grammar is valid enough to resolve. */
function isRelationshipMetadata(
  tag: AuthoredRecordTag,
  metadata: AuthoredRecordTag["headerMetadata"][number],
): boolean {
  if (!metadata.closed || (metadata.tag !== "alias" && metadata.tag !== "replacement")) {
    return false;
  }
  return (
    metadata.tag !== "replacement" ||
    tag.headerMetadata.some((item) => item.tag === "deprecated" && item.closed)
  );
}

/** Classifies a relationship target against this record's CSS-backed modifiers. */
function modifierTargetRule(
  info: RecordInfo,
  index: CssDocIndex,
  target: string,
): "invalid-surface-subject" | "surface-not-found" | "ambiguous-surface" | undefined {
  const selector = modifierTargetSelector(index, target);
  const key = normalizeSelectorMemberSubject(selector, "modifier");
  if (key.status === "unsupported") return undefined;
  if (key.status === "invalid") return "invalid-surface-subject";
  const matches = modifiersMatchingSelector(info.entry.modifiers, key.key, (name) =>
    index.matcher.selectorFor(name),
  );
  if (matches.length === 0) return "surface-not-found";
  if (matches.length > 1) return "ambiguous-surface";
  return undefined;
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

// ── record ──────────────────────────────────────────────────────────────────────────────────────

/** Providers for documented records and their usage. */
export const record = {
  /** Check record-level authoring rules, including structure references and naming. */
  model(
    index: CssDocIndex,
    naming?: ResolvedNaming,
    structureIgnore: readonly string[] = [],
    // Sibling components a structure tree may compose. Defaults to the linted index, so a single sheet
    // (all records in one file) works as before; the language server passes the project-wide index so a
    // component can reference a sibling defined in another file (see the prefix-derivation below).
    siblingIndex: CssDocIndex = index,
    ruleOptions?: RuleOptions,
    referenceLookup?: ReferenceLookup,
  ): Diagnostic[] {
    const context = recordModelContext(
      index,
      naming,
      structureIgnore,
      siblingIndex,
      ruleOptions,
      referenceLookup,
    );
    const recordSurfaceDiagnostics = createRecordSurfaceDiagnostics(index);
    const out: Diagnostic[] = [];
    for (const info of index.records) {
      const recordDiagnostics = [
        ...duplicateRecordDiagnostics(info, context),
        ...annotationRefDiagnostics(info),
        ...propertyValueDiagnostics(info),
        ...sealedValueDiagnostics(info, context),
        ...recordMetadataDiagnostics(info, context),
        ...documentationInheritanceDiagnostics(info, context),
        ...recordSurfaceDiagnostics(info),
      ];
      structureDiagnostics(info, context, recordDiagnostics);
      recordDiagnostics.push(
        ...memberOfRelationDiagnostics(info, context),
        ...unknownMembersDiagnostics(info, context),
        ...parentMemberDeclarationDiagnostics(info, context),
        ...affectsDiagnostics(info, context),
        ...modifierRelationshipDiagnostics(info, index),
        ...surfaceNameCollisionDiagnostics(info, index),
      );
      out.push(...recordDiagnostics);
    }
    return out;
  },

  /** Suggest indexed base classes without their leading dots. */
  completions(
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Completion[] {
    return index.entries.flatMap((original) => {
      const entry = editorViewEntry(original, index, references);
      if (!entry) return [];
      const view = references.viewForEntry?.(original) ?? references.view;
      const summary = recordSummary(entry, { ...references, view });
      const internal = entry.visibility === "internal";
      return [
        {
          label: stripDot(entry.className),
          kind: "component" as const,
          detail: internal ? `${entry.kind} · Internal` : entry.kind,
          documentation: summary ? sanitizeMarkdownLinks(escapeHoverProse(summary)) : summary,
          deprecated: Boolean(entry.deprecated),
          sortText: `${internal ? "1" : "0"}-${stripDot(entry.className)}`,
        },
      ];
    });
  },

  /** Render the matching record's hover card, or return `undefined` when no record matches. */
  hover(
    base: string,
    index: CssDocIndex,
    detail: HoverDetail = "full",
    sections?: HoverSections,
    sectionOrder?: HoverSectionOrder,
    exampleFilter?: ExampleFilter | null,
    presentation: HoverPresentation = "vscode",
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Hover | undefined {
    return renderRecordHover(
      base,
      index,
      detail,
      sections,
      sectionOrder,
      exampleFilter,
      presentation,
      references,
    );
  },

  /** Find the base record's source location, when indexed. */
  definition(base: string, index: CssDocIndex): Location | undefined {
    const entry = index.componentForClass(base);
    return entry ? index.location(entry.name, "record") : undefined;
  },
};

/** Suggest the active release-stage vocabulary for an `@stage` value. */
export function releaseStageCompletions(configuration: CssDocConfiguration): Completion[] {
  return configuration.releaseStageNames.map((stage) => ({
    label: stage,
    kind: "stage",
    detail: "release stage",
  }));
}

export { modifier, resolveAstBackedModifier } from "./aspects/modifier.ts";

// ── part ────────────────────────────────────────────────────────────────────────────────────────

/** Providers for documented class-based parts. */
export const part = {
  /** Check class-based part documentation and optional naming conventions. */
  model(index: CssDocIndex, naming?: ResolvedNaming): Diagnostic[] {
    return partModel(index, naming);
  },
};

// ── shadow parts (`::part()`) ─────────────────────────────────────────────────────────────────────

/** Providers for documented shadow parts. */
export const cssPart = {
  /** Check shadow-part descriptions on indexed records. */
  model(index: CssDocIndex): Diagnostic[] {
    return cssPartModel(index);
  },
};

// ── consumer-side state / element usage ───────────────────────────────────────────────────────

/** A component class used on an element disallowed by the record's default `@element` profile. */
export function elementUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  return checkElementUsage(usage, index);
}

/** A host-document class that looks like a state (via `statePrefixes`) but isn't a documented state. */
export function stateUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  return checkStateUsage(usage, index);
}

/** A host-document class that looks like a BEM element (`base<sep>…`) but isn't a documented part. */
export function partUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  return checkPartUsage(usage, index);
}

// ── custom-property ─────────────────────────────────────────────────────────────────────────────

/** Finds a declared custom property and its index in the owning record. */
function findProperty(
  index: CssDocIndex,
  name: string,
): { record: RecordInfo; index: number } | undefined {
  for (const rec of index.records) {
    const i = rec.entry.cssPropertiesDeclared.findIndex((p) => p.name === name);
    if (i !== -1) return { record: rec, index: i };
  }
  return undefined;
}

/** Adds a resolved custom-property value to the hover when available. */
function appendPropertyHoverValue(lines: string[], label: string, value: string | undefined): void {
  if (value) lines.push("", `${label}: ${codeSpan(value)}`);
}

/** Appends the registered/current value and any distinct authored documentation default. */
function appendDocumentedPropertyValues(
  lines: string[],
  declared: string | undefined,
  initialValue: string | undefined,
  defaultValue: string | undefined,
): void {
  appendPropertyHoverValue(lines, "Value", declared ?? initialValue ?? defaultValue);
  if (defaultValue !== undefined && defaultValue !== initialValue) {
    appendPropertyHoverValue(lines, "Default", defaultValue);
  }
}

/** Builds the property card from projected documentation and resolved values. */
function propertyHoverCard(
  name: string,
  declared: string | undefined,
  resolved: string | undefined,
  property: CssPropertyDeclared | undefined,
  entry: RecordHoverEntry | undefined,
  references: HoverReferenceContext,
): Hover {
  const lines = [
    `${codeSpan(name)}${property?.syntax ? ` — ${linkedSyntax(property.syntax)}` : ""}`,
  ];
  appendDocumentedPropertyValues(lines, declared, property?.initialValue, property?.defaultValue);
  appendPropertyHoverValue(lines, "Resolves to", resolved);
  if (property?.description && entry) {
    lines.push("", hoverDescription(entry, property.description, references));
  }
  return { contents: sanitizeMarkdownLinks(lines.join("\n")) };
}

/** Validates one registered initial value or authored documentation default. */
function propertyValueDiagnostic(
  property: CssPropertyDeclared,
  recordName: string,
  label: string,
  value: string,
  span: Diagnostic["span"],
): Diagnostic | undefined {
  if (!property.syntax) return undefined;
  const match = matchesSyntax(property.syntax, value);
  if (match.skipped || match.ok) return undefined;
  return warn({
    aspect: "custom-property",
    rule: "invalid-default-value",
    message: `${label} ${codeSpan(value)} of ${codeSpan(property.name)} doesn't match its syntax ${codeSpan(property.syntax)}.`,
    record: recordName,
    span,
  });
}

/** Providers for custom property documentation and usage. */
export const customProperty = {
  /** Author-side: registered initial values and authored defaults must match their syntax. */
  model(index: CssDocIndex): Diagnostic[] {
    const out: Diagnostic[] = [];
    for (const { property, record: propertyRecord } of index.allCustomProperties()) {
      const span = index.location(propertyRecord, memberKey("property", property.name))?.span;
      for (const [label, value] of [
        ["Initial value", property.initialValue],
        ["Default", property.defaultValue],
      ] as const) {
        if (value === undefined) continue;
        const diagnostic = propertyValueDiagnostic(property, propertyRecord, label, value, span);
        if (diagnostic) out.push(diagnostic);
      }
    }
    return out;
  },

  /** Consumer-side: an assignment `--name: value` must match the property's declared syntax. */
  assignment(a: PropertyAssignment, index: CssDocIndex): Diagnostic[] {
    const found = findProperty(index, a.name);
    if (!found) return [];
    const property = found.record.entry.cssPropertiesDeclared[found.index];
    if (!property.syntax) return [];
    const m = matchesSyntax(property.syntax, a.value);
    if (m.skipped || m.ok) return [];
    return [
      warn({
        aspect: "custom-property",
        rule: "invalid-property-value",
        message: `${codeSpan(a.value)} doesn't match the declared syntax ${codeSpan(property.syntax)} of ${codeSpan(a.name)}.`,
        record: found.record.entry.name,
        span: a.loc,
      }),
    ];
  },

  /** Check a property reference's fallback and, when configured, whether its name is known. */
  propertyUsage(usage: PropertyUsage, index: CssDocIndex, options: UsageOptions): Diagnostic[] {
    const out: Diagnostic[] = [];
    // A `var(--x, fallback)` fallback must match --x's declared syntax.
    if (usage.fallback) {
      const found = findProperty(index, usage.name);
      const property = found?.record.entry.cssPropertiesDeclared[found.index];
      if (property?.syntax) {
        const m = matchesSyntax(property.syntax, usage.fallback);
        if (!m.skipped && !m.ok) {
          out.push(
            warn({
              aspect: "custom-property",
              rule: "invalid-fallback-value",
              message: `${codeSpan(`var${PAREN_OPEN_CHAR}${usage.name}, …${PAREN_CLOSE_CHAR}`)} fallback ${codeSpan(usage.fallback)} doesn't match the declared syntax ${codeSpan(property.syntax)}.`,
              span: usage.loc,
            }),
          );
        }
      }
    }
    // Unknown custom property (opt-in via prefix).
    if (
      options.propertyPrefix &&
      usage.name.startsWith(options.propertyPrefix) &&
      !findProperty(index, usage.name)
    ) {
      out.push(
        warn({
          aspect: "custom-property",
          rule: "unknown-custom-property",
          message: `${codeSpan(usage.name)} is not a documented custom property.`,
          span: usage.loc,
        }),
      );
    }
    return out;
  },

  /** Suggest declared custom properties from the index. */
  completions(
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Completion[] {
    return index.records.flatMap(({ entry: original }) => {
      const entry = editorViewEntry(original, index, references);
      if (!entry) return [];
      const ownerReferences = referencesForEntry(references, original);
      return entry.cssPropertiesDeclared.map((property) => ({
        label: property.name,
        kind: "property" as const,
        detail: property.syntax,
        documentation: property.description
          ? sanitizeMarkdownLinks(hoverDescription(entry, property.description, ownerReferences))
          : undefined,
      }));
    });
  },

  /** Render property documentation and resolved values, when available. */
  hover(
    name: string,
    index: CssDocIndex,
    valueIndex: CssDocIndex = index,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Hover | undefined {
    const found = findProperty(index, name);
    const { declared, resolved } = valueIndex.resolveCustomProperty(name);
    // Hover a documented `@property`, or any custom property the value graph knows.
    if (!found && declared === undefined) return undefined;
    const entry = found && editorViewEntry(found.record.entry, index, references);
    if (found && !entry) return undefined;
    const property = found && entry ? entry.cssPropertiesDeclared[found.index] : undefined;
    return propertyHoverCard(
      name,
      declared,
      resolved,
      property,
      entry,
      referencesForEntry(references, found?.record.entry),
    );
  },

  /** Find a custom property's source location, when indexed. */
  definition(name: string, index: CssDocIndex): Location | undefined {
    const found = findProperty(index, name);
    return found ? index.location(found.record.entry.name, memberKey("property", name)) : undefined;
  },
};

// ── function ────────────────────────────────────────────────────────────────────────────────────

/** Providers for documented CSS functions. */
export const func = {
  /** Suggest documented custom functions from the index. */
  completions(
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Completion[] {
    return index.records.flatMap(({ entry: original }) => {
      const entry = editorViewEntry(original, index, references);
      if (!entry) return [];
      const ownerReferences = referencesForEntry(references, original);
      return entry.functions.map((fn) => ({
        label: fn.name,
        kind: "function" as const,
        detail: fn.result
          ? `${PAREN_OPEN_CHAR}${fn.parameters.join(", ")}${PAREN_CLOSE_CHAR} → ${fn.result}`
          : `${PAREN_OPEN_CHAR}${fn.parameters.join(", ")}${PAREN_CLOSE_CHAR}`,
        documentation: fn.description
          ? sanitizeMarkdownLinks(hoverDescription(entry, fn.description, ownerReferences))
          : undefined,
      }));
    });
  },

  /** Render the first matching function's signature and description. */
  hover(
    name: string,
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Hover | undefined {
    const owner = index.records.find((info) => info.entry.functions.some((fn) => fn.name === name));
    const entry = owner && editorViewEntry(owner.entry, index, references);
    const fn = entry?.functions.find((item) => item.name === name);
    if (!fn || !entry) return undefined;
    const ownerReferences = referencesForEntry(references, owner.entry);
    const sig = `${codeSpan(`${fn.name}${PAREN_OPEN_CHAR}${fn.parameters.join(", ")}${PAREN_CLOSE_CHAR}`)}${fn.result ? ` → ${codeSpan(fn.result)}` : ""}`;
    return {
      contents: sanitizeMarkdownLinks(
        fn.description
          ? `${sig}\n\n${hoverDescription(entry, fn.description, ownerReferences)}`
          : sig,
      ),
    };
  },

  /** Find the first matching custom function's source location, when indexed. */
  definition(name: string, index: CssDocIndex): Location | undefined {
    const match = index.allFunctions().find(({ fn }) => fn.name === name);
    return match ? index.location(match.record, memberKey("function", name)) : undefined;
  },
};
