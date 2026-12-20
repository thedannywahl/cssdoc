import { stateSelector } from "@cssdoc/core";
import { parsePartPseudoArg, parsePartStateArg } from "@cssdoc/core/lite";
import { identifierKey } from "@cssdoc/core/selectors";
import {
  memberKey,
  resolveNamedMemberReference,
  resolveSelectorMemberReference,
  type CssDocIndex,
  type NamedMemberOccurrence,
  type RecordInfo,
  type ReferenceLookup,
  type SelectorMemberOccurrence,
  type SourceSpan,
} from "@cssdoc/index";
import {
  AT_CHAR,
  BRACKET_OPEN_CHAR,
  COLON_CHAR,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  DOT_CHAR,
  PAREN_CLOSE_CHAR,
  PAREN_OPEN_CHAR,
} from "@cssdoc/regex";

import { headerArgumentWithoutMetadata } from "../diagnostics/grammar.ts";
import type { Diagnostic } from "../types.ts";
import { scaffoldDocLine, warn } from "./diagnostics.ts";
import { authoredPartPseudoDiagnostic, undocumentedPartPseudoDiagnostics } from "./part-pseudo.ts";
import { authoredPartStateDiagnostic, undocumentedPartStateDiagnostics } from "./part-state.ts";

// ── shadow parts (`::part()`) ─────────────────────────────────────────────────────────────────────

/** An authored tag retained in a record's source-preserving index metadata. */
export type AuthoredRecordTag = NonNullable<RecordInfo["authoredDocTags"]>[number];

/** Formats a shadow-part resolution into a diagnostic. */
function cssPartResolutionDiagnostic(
  resolution: ReturnType<typeof resolveNamedMemberReference>,
  recordName: string,
  name: string,
  span: Diagnostic["span"],
): Diagnostic | undefined {
  if (resolution.status === "resolved" || resolution.status === "unavailable") return undefined;
  if (resolution.status === "ambiguous") {
    const member = resolution.stage === "member";
    return warn({
      aspect: "css-part",
      rule: member ? "ambiguous-surface" : "ambiguous-reference",
      tag: "csspart",
      message: member
        ? `Documented shadow part "${name}" matches multiple CSS occurrences.`
        : `Record "${recordName}" is ambiguous in the CSS index.`,
      record: recordName,
      span,
    });
  }
  if (resolution.status === "invalid-subject") {
    return warn({
      aspect: "css-part",
      rule: "invalid-surface-subject",
      tag: "csspart",
      message: `Invalid @csspart subject ${JSON.stringify(name)}.`,
      record: recordName,
      span,
    });
  }
  return warn({
    aspect: "css-part",
    rule: "surface-not-found",
    tag: "csspart",
    message: `Documented shadow part "${name}" of "${recordName}" has no matching CSS ::part() selector.`,
    record: recordName,
    span,
  });
}

/** Returns the authoring diagnostic for one documented shadow-part subject, when needed. */
function authoredCssPartDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
): Diagnostic | undefined {
  const name = headerArgumentWithoutMetadata(tag);
  if (tag.canonicalName !== "csspart" || !tag.known || !tag.enabled || !tag.hasDivider || !name) {
    return undefined;
  }
  const span = tag.span ?? info.docCommentSpan ?? info.span;
  const resolution = resolveNamedMemberReference(
    {
      scope: { kind: "workspace" },
      name: info.entry.name,
      member: { kind: "csspart", subject: name },
    },
    lookup,
  );
  return cssPartResolutionDiagnostic(resolution, info.entry.name, name, span);
}

/** Providers for documented shadow parts. */
function authoredSurfaceDiagnostics(
  info: RecordInfo,
  lookup: ReferenceLookup,
  diagnose: (
    info: RecordInfo,
    tag: AuthoredRecordTag,
    lookup: ReferenceLookup,
  ) => Diagnostic | undefined,
): Diagnostic[] {
  return (info.authoredDocTags ?? []).flatMap((tag) => {
    const diagnostic = diagnose(info, tag, lookup);
    return diagnostic ? [diagnostic] : [];
  });
}

/** Builds complete named-member occurrences from AST-backed shadow-part source spans. */
function shadowPartLookup(index: CssDocIndex): ReferenceLookup {
  return namedSurfaceLookup(index, (info) =>
    info.entry.shadowParts.flatMap((member) => {
      const span = info.memberSpans.get(memberKey("shadow-part", member.name));
      return span ? [{ kind: "csspart", member, span }] : [];
    }),
  );
}

/** Creates a complete lookup for named surface occurrences. */
function namedSurfaceLookup(
  index: CssDocIndex,
  occurrencesFor: (info: RecordInfo) => NamedMemberOccurrence[],
): ReferenceLookup {
  return surfaceLookup(index, occurrencesFor, (namedMemberOccurrences) => ({
    index,
    membersComplete: true,
    namedMemberOccurrences,
  }));
}

/** Builds a complete workspace lookup from per-record surface occurrences. */
function surfaceLookup<T>(
  index: CssDocIndex,
  occurrencesFor: (info: RecordInfo) => T[],
  sourceFor: (occurrences: Map<RecordInfo, T[]>) => ReferenceLookup["workspace"]["sources"][number],
): ReferenceLookup {
  const occurrences = new Map<RecordInfo, T[]>();
  for (const info of index.records) occurrences.set(info, occurrencesFor(info));
  return { workspace: { complete: true, sources: [sourceFor(occurrences)] } };
}

/** Reports AST-derived shadow parts that lack an authored description. */
function undocumentedCssPartDiagnostics(info: RecordInfo): Diagnostic[] {
  return undocumentedNamedSurfaces(info, info.entry.shadowParts, {
    memberKind: "shadow-part",
    aspect: "css-part",
    tag: "csspart",
    hasPrivateDescription: (name) =>
      (info.authoredDocTags ?? []).some(
        (tag) =>
          tag.canonicalName === "csspart" &&
          tag.known &&
          tag.enabled &&
          tag.hasDivider &&
          Boolean(tag.prose?.text.trim()) &&
          tag.headerMetadata.some(
            (metadata) =>
              metadata.tag === "private" &&
              metadata.closed &&
              metadata.nameEnd === metadata.end - 1,
          ) &&
          JSON.stringify(identifierKey(headerArgumentWithoutMetadata(tag), false, false)) ===
            JSON.stringify(identifierKey(name, false, false)),
      ),
    message: (name) =>
      `Shadow part "${COLON_CHAR}${COLON_CHAR}part${PAREN_OPEN_CHAR}${name}${PAREN_CLOSE_CHAR}" of "${info.entry.name}" has no ${AT_CHAR}csspart description.`,
    scaffold: (name) => `${AT_CHAR}csspart ${name} — TODO.`,
  });
}

/** Reports named surfaces with source spans but no authored description. */
function undocumentedNamedSurfaces(
  info: RecordInfo,
  members: ReadonlyArray<{ name: string; description?: string }>,
  options: {
    memberKind: "shadow-part" | "pseudo-element";
    aspect: "css-part" | "record";
    tag: string;
    message: (name: string) => string;
    scaffold: (name: string) => string;
    hasPrivateDescription?: (name: string) => boolean;
  },
): Diagnostic[] {
  return members.flatMap((member) => {
    const key = memberKey(options.memberKind, member.name);
    if (
      !info.memberSpans.has(key) ||
      member.description?.trim() ||
      options.hasPrivateDescription?.(member.name)
    ) {
      return [];
    }
    return [
      warn({
        aspect: options.aspect,
        rule: "undocumented-surface",
        tag: options.tag,
        message: options.message(member.name),
        record: info.entry.name,
        span: info.memberSpans.get(key) ?? info.span,
        fix: scaffoldDocLine(info.span, options.scaffold(member.name)),
      }),
    ];
  });
}

/** Builds complete selector occurrences for AST-derived pseudo-elements. */
function pseudoElementLookup(index: CssDocIndex): ReferenceLookup {
  return selectorSurfaceLookup(index, (info) =>
    info.entry.pseudoElements.flatMap((pseudoElement) => {
      const span = info.memberSpans.get(memberKey("pseudo-element", pseudoElement.name));
      return span ? [{ kind: "pseudo-element", selector: `::${pseudoElement.name}`, span }] : [];
    }),
  );
}

/** Creates a complete lookup for selector-backed surface occurrences. */
function selectorSurfaceLookup(
  index: CssDocIndex,
  occurrencesFor: (info: RecordInfo) => SelectorMemberOccurrence[],
): ReferenceLookup {
  return surfaceLookup(index, occurrencesFor, (selectorMemberOccurrences) => ({
    index,
    selectorMembersComplete: true,
    selectorMemberOccurrences,
  }));
}

/** Formats a pseudo-element resolution into a diagnostic. */
function pseudoElementResolutionDiagnostic(
  resolution: ReturnType<typeof resolveSelectorMemberReference>,
  recordName: string,
  authoredSubject: string,
  span: Diagnostic["span"],
): Diagnostic | undefined {
  if (resolution.status === "resolved" || resolution.status === "unavailable") return undefined;
  if (resolution.status === "ambiguous") {
    const member = resolution.stage === "member";
    return warn({
      aspect: "record",
      rule: member ? "ambiguous-surface" : "ambiguous-reference",
      tag: "pseudo",
      message: member
        ? `Documented pseudo-element "${authoredSubject}" matches multiple CSS selectors.`
        : `Record "${recordName}" is ambiguous in the CSS index.`,
      record: recordName,
      span,
    });
  }
  if (resolution.status === "invalid-subject") {
    return warn({
      aspect: "record",
      rule: "invalid-surface-subject",
      tag: "pseudo",
      message: `Invalid @pseudo subject ${JSON.stringify(authoredSubject)}.`,
      record: recordName,
      span,
    });
  }
  return warn({
    aspect: "record",
    rule: "surface-not-found",
    tag: "pseudo",
    message: `Documented pseudo-element "${authoredSubject}" of "${recordName}" has no matching CSS selector.`,
    record: recordName,
    span,
  });
}

/** Reports invalid, missing, or ambiguous pseudo-element descriptions. */
function authoredPseudoElementDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
): Diagnostic | undefined {
  if (tag.canonicalName !== "pseudo" || !tag.known || !tag.enabled || !tag.hasDivider) {
    return undefined;
  }
  const authoredSubject = tag.argument.trim();
  const subject = authoredSubject.startsWith("::") ? authoredSubject : `::${authoredSubject}`;
  const span = tag.span ?? info.docCommentSpan ?? info.span;
  const resolution = resolveSelectorMemberReference(
    {
      scope: { kind: "workspace" },
      name: info.entry.name,
      member: { kind: "pseudo-element", subject },
    },
    lookup,
  );
  return pseudoElementResolutionDiagnostic(resolution, info.entry.name, authoredSubject, span);
}

/** Routes qualified pseudo subjects separately from root pseudo-elements. */
function authoredAnyPseudoDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
): Diagnostic | undefined {
  if (
    tag.canonicalName === "pseudo" &&
    tag.known &&
    tag.enabled &&
    tag.hasDivider &&
    parsePartPseudoArg(headerArgumentWithoutMetadata(tag))
  ) {
    return authoredPartPseudoDiagnostic(info, tag, lookup);
  }
  return authoredPseudoElementDiagnostic(info, tag, lookup);
}

/** Reports AST-derived pseudo-elements that have no authored description. */
function undocumentedPseudoElementDiagnostics(info: RecordInfo): Diagnostic[] {
  return undocumentedNamedSurfaces(info, info.entry.pseudoElements, {
    memberKind: "pseudo-element",
    aspect: "record",
    tag: "pseudo",
    message: (name) =>
      `Pseudo-element "${COLON_CHAR}${COLON_CHAR}${name}" of "${info.entry.name}" has no @pseudo description.`,
    scaffold: (name) => `${AT_CHAR}pseudo ::${name} — TODO.`,
  });
}

/** Reports AST-derived states that have no authored description. */
function undocumentedStateDiagnostics(info: RecordInfo): Diagnostic[] {
  return info.entry.states.flatMap((state) => {
    const subject =
      state.selector ??
      (state.kind === "pseudo-class"
        ? `:${state.name}`
        : state.kind === "custom"
          ? state.name
          : `.${state.name}`);
    return !info.memberSpans.has(memberKey("state", state.name)) || state.description?.trim()
      ? []
      : [
          warn({
            aspect: "record",
            rule: "undocumented-surface",
            tag: "cssstate",
            message: `CSS state "${subject}" of "${info.entry.name}" has no @cssstate description.`,
            record: info.entry.name,
            span: info.memberSpans.get(memberKey("state", state.name)) ?? info.span,
            fix: scaffoldDocLine(info.span, `${AT_CHAR}cssstate ${subject} — TODO.`),
          }),
        ];
  });
}

/** Builds complete selector occurrences for AST-derived states. */
function stateSurfaceLookup(index: CssDocIndex): ReferenceLookup {
  return selectorSurfaceLookup(index, (info) =>
    info.entry.states.flatMap((state) => {
      const span = info.memberSpans.get(memberKey("state", state.name));
      return span ? [{ kind: "state", selector: stateSelector(state), span }] : [];
    }),
  );
}

/** Reports invalid or unmatched authored state subjects. */
function authoredStateDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
): Diagnostic | undefined {
  if (tag.canonicalName !== "cssstate" || !tag.known || !tag.enabled || !tag.hasDivider) {
    return undefined;
  }
  if (parsePartStateArg(headerArgumentWithoutMetadata(tag))) {
    return authoredPartStateDiagnostic(info, tag, lookup);
  }
  const authoredSubject = tag.argument.trim();
  if (!authoredSubject || !info.selectorText.trim()) return undefined;
  const span = tag.span ?? info.docCommentSpan ?? info.span;
  const resolution = resolveSelectorMemberReference(
    {
      scope: { kind: "workspace" },
      name: info.entry.name,
      member: { kind: "state", subject: authoredStateSubject(authoredSubject) },
    },
    lookup,
  );
  return authoredStateResolutionDiagnostic(info, authoredSubject, span, resolution);
}

/** Returns the canonical selector spelling for an authored state tag subject. */
function authoredStateSubject(subject: string): string {
  return subject.startsWith(COLON_CHAR) ||
    subject.startsWith(BRACKET_OPEN_CHAR) ||
    subject.startsWith(DOT_CHAR)
    ? subject
    : `:state(${subject})`;
}

/** Maps authored state subject resolution to its diagnostic, if any. */
function authoredStateResolutionDiagnostic(
  info: RecordInfo,
  authoredSubject: string,
  span: Diagnostic["span"],
  resolution: ReturnType<typeof resolveSelectorMemberReference>,
): Diagnostic | undefined {
  if (resolution.status === "resolved" || resolution.status === "unavailable") return undefined;
  if (resolution.status === "ambiguous") {
    const isMemberAmbiguous = resolution.stage === "member";
    return warn({
      aspect: "record",
      rule: isMemberAmbiguous ? "ambiguous-surface" : "ambiguous-reference",
      tag: "cssstate",
      message: isMemberAmbiguous
        ? `Documented CSS state "${authoredSubject}" matches multiple selectors.`
        : `Record "${info.entry.name}" is ambiguous in the CSS index.`,
      record: info.entry.name,
      span,
    });
  }
  if (resolution.status === "invalid-subject") {
    return warn({
      aspect: "record",
      rule: "invalid-surface-subject",
      tag: "cssstate",
      message: `Invalid @cssstate subject ${JSON.stringify(authoredSubject)}.`,
      record: info.entry.name,
      span,
    });
  }
  return warn({
    aspect: "record",
    rule: "surface-not-found",
    tag: "cssstate",
    message: `Documented CSS state "${authoredSubject}" of "${info.entry.name}" has no matching selector.`,
    record: info.entry.name,
    span,
  });
}

/** A source kind and member-map key for an AST-derived at-rule surface. */
type AtRuleSurface = "function" | "keyframes" | "layer";

/** Returns the index member key for an AST-derived at-rule surface. */
function atRuleSurfaceMemberKey(surface: AtRuleSurface, name: string): string {
  const memberKind = surface === "keyframes" ? "animation" : surface;
  return memberKey(memberKind, name);
}

/** Builds complete named-member occurrences for AST-derived at-rule surfaces. */
function atRuleSurfaceLookup(index: CssDocIndex): ReferenceLookup {
  return namedSurfaceLookup(index, atRuleSurfaceOccurrences);
}

/** Returns indexed at-rule surfaces with their source spans. */
export function atRuleSurfaceOccurrences(info: RecordInfo): NamedMemberOccurrence[] {
  const occurrences = [
    ...info.entry.functions.map((member) => ({ kind: "function" as const, member })),
    ...info.entry.animations.map((member) => ({ kind: "keyframes" as const, member })),
    ...info.entry.layers.map((member) => ({ kind: "layer" as const, member })),
  ];
  return occurrences.flatMap((occurrence) => {
    const span = info.memberSpans.get(
      atRuleSurfaceMemberKey(occurrence.kind, occurrence.member.name),
    );
    return span ? [{ ...occurrence, span }] : [];
  });
}

/** Reports invalid, missing, or ambiguous authored at-rule surface subjects. */
function atRuleSurfaceDiagnostic(
  info: RecordInfo,
  surface: AtRuleSurface,
  rule: string,
  message: string,
  span: SourceSpan | undefined,
): Diagnostic {
  return warn({
    aspect: "record",
    rule,
    tag: surface,
    message,
    record: info.entry.name,
    span,
  });
}

/** Converts one named-member resolution into its at-rule surface diagnostic. */
function atRuleSurfaceResolutionDiagnostic(
  resolution: ReturnType<typeof resolveNamedMemberReference>,
  info: RecordInfo,
  surface: AtRuleSurface,
  subject: string,
  span: SourceSpan | undefined,
): Diagnostic | undefined {
  switch (resolution.status) {
    case "resolved":
    case "unavailable":
      return undefined;
    case "ambiguous": {
      const rule = resolution.stage === "member" ? "ambiguous-surface" : "ambiguous-reference";
      const message =
        resolution.stage === "member"
          ? `Documented @${surface} surface "${subject}" matches multiple CSS at-rules.`
          : `Record "${info.entry.name}" is ambiguous in the CSS index.`;
      return atRuleSurfaceDiagnostic(info, surface, rule, message, span);
    }
    case "invalid-subject":
      return atRuleSurfaceDiagnostic(
        info,
        surface,
        "invalid-surface-subject",
        `Invalid @${surface} subject ${JSON.stringify(subject)}.`,
        span,
      );
    case "missing":
      return atRuleSurfaceDiagnostic(
        info,
        surface,
        "surface-not-found",
        `Documented @${surface} surface "${subject}" has no matching CSS at-rule.`,
        span,
      );
    default:
      return undefined;
  }
}

/** Reports invalid, missing, or ambiguous authored at-rule surface subjects. */
function isAtRuleSurfaceTag(
  tag: AuthoredRecordTag,
): tag is AuthoredRecordTag & { canonicalName: AtRuleSurface } {
  return (
    (tag.canonicalName === "function" ||
      tag.canonicalName === "keyframes" ||
      tag.canonicalName === "layer") &&
    tag.known &&
    tag.enabled &&
    tag.hasDivider
  );
}

/** Reports invalid, missing, or ambiguous authored at-rule surface subjects. */
function authoredAtRuleSurfaceDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
  subject: string,
): Diagnostic | undefined {
  if (!isAtRuleSurfaceTag(tag)) return undefined;
  const { canonicalName: surface } = tag;
  const span = tag.span ?? info.docCommentSpan ?? info.span;
  if (surface === "function" && CSSDOC_CUSTOM_FUNCTION_PREFIX.exec(subject)?.[0] !== subject) {
    return atRuleSurfaceDiagnostic(
      info,
      surface,
      "invalid-surface-subject",
      `Invalid @${surface} subject ${JSON.stringify(subject)}.`,
      span,
    );
  }
  const kind = surface === "keyframes" ? "keyframes" : surface;
  const resolution = resolveNamedMemberReference(
    {
      scope: { kind: "workspace" },
      name: info.entry.name,
      member: { kind, subject },
    },
    lookup,
  );
  return atRuleSurfaceResolutionDiagnostic(resolution, info, surface, subject, span);
}

/** Validates each documented layer separately while sharing the tag's source span. */
function authoredAtRuleSurfaceDiagnostics(info: RecordInfo, lookup: ReferenceLookup): Diagnostic[] {
  return (info.authoredDocTags ?? []).flatMap((tag) => {
    if (!isAtRuleSurfaceTag(tag) || !tag.argument.trim()) return [];
    const subjects = tag.canonicalName === "layer" ? tag.argument.split(",") : [tag.argument];
    return subjects.flatMap((subject) => {
      const diagnostic = authoredAtRuleSurfaceDiagnostic(info, tag, lookup, subject.trim());
      return diagnostic ? [diagnostic] : [];
    });
  });
}

/** Reports AST-derived at-rule surfaces that lack an authored description. */
function undocumentedAtRuleSurfaceDiagnostics(info: RecordInfo): Diagnostic[] {
  const surfaces = [
    ...info.entry.functions.map(({ name, description }) => ({
      kind: "function" as const,
      name,
      description,
    })),
    ...info.entry.animations.map(({ name, description }) => ({
      kind: "keyframes" as const,
      name,
      description,
    })),
    ...info.entry.layers.map(({ name, description }) => ({
      kind: "layer" as const,
      name,
      description,
    })),
  ];
  return surfaces.flatMap(({ kind, name, description }) =>
    !info.memberSpans.has(atRuleSurfaceMemberKey(kind, name)) || description?.trim()
      ? []
      : [
          warn({
            aspect: "record",
            rule: "undocumented-surface",
            tag: kind,
            message: `CSS @${kind} surface "${name}" of "${info.entry.name}" has no @${kind} description.`,
            record: info.entry.name,
            span: info.memberSpans.get(atRuleSurfaceMemberKey(kind, name)) ?? info.span,
            fix: scaffoldDocLine(info.span, `@${kind} ${name} — TODO.`),
          }),
        ],
  );
}

/** Reports AST-derived registered properties without an authored description. */
function undocumentedCssPropertyDiagnostics(info: RecordInfo): Diagnostic[] {
  return info.entry.cssPropertiesDeclared.flatMap(({ name, description }) => {
    const span = info.memberSpans.get(memberKey("property", name));
    if (!span || description?.trim()) return [];
    return [
      warn({
        aspect: "custom-property",
        rule: "undocumented-surface",
        tag: "property",
        message: `Registered custom property "${name}" of "${info.entry.name}" has no @property description.`,
        record: info.entry.name,
        span,
        fix: scaffoldDocLine(info.span, `@property ${name} — TODO.`),
      }),
    ];
  });
}

/** Check shadow-part descriptions on indexed records. */
export function cssPartModel(index: CssDocIndex): Diagnostic[] {
  const lookup = shadowPartLookup(index);
  return index.records.flatMap((info) => [
    ...authoredSurfaceDiagnostics(info, lookup, authoredCssPartDiagnostic),
    ...undocumentedCssPartDiagnostics(info),
  ]);
}

/** Reuse the index-wide lookups while diagnosing each record's surfaces. */
export function createRecordSurfaceDiagnostics(
  index: CssDocIndex,
): (info: RecordInfo) => Diagnostic[] {
  const atRuleLookup = atRuleSurfaceLookup(index);
  const pseudoElementReferenceLookup = pseudoElementLookup(index);
  const stateLookup = stateSurfaceLookup(index);
  return (info) => [
    ...authoredSurfaceDiagnostics(info, pseudoElementReferenceLookup, authoredAnyPseudoDiagnostic),
    ...undocumentedPseudoElementDiagnostics(info),
    ...undocumentedPartPseudoDiagnostics(info),
    ...authoredSurfaceDiagnostics(info, stateLookup, authoredStateDiagnostic),
    ...undocumentedStateDiagnostics(info),
    ...undocumentedPartStateDiagnostics(info),
    ...authoredAtRuleSurfaceDiagnostics(info, atRuleLookup),
    ...undocumentedAtRuleSurfaceDiagnostics(info),
    ...undocumentedCssPropertyDiagnostics(info),
  ];
}
