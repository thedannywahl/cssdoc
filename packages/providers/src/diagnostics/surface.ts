import type { CssDocReference } from "@cssdoc/core";
import { parseCssDocPropertyName } from "@cssdoc/core/lite";
import {
  normalizeCssPropertyValue,
  resolveContainerMemberReference,
  resolveMediaMemberReference,
  resolveScopeMemberReference,
  resolveSupportsMemberReference,
  type CssDocIndex,
  type ReferenceLookup,
} from "@cssdoc/index";

import { resolveAstBackedModifier } from "../aspects/modifier.ts";
import { propertySyntaxError, registrationSyntax } from "../property-syntax.ts";
import type { Diagnostic } from "../types.ts";
import {
  WHITESPACE_SEQUENCE,
  authoredTagRange,
  grammarDiagnostic,
  hasMeaningfulProse,
  headerArgumentWithoutMetadata,
  invalidRequiredForArgument,
  malformedTagHeaderDiagnostic,
  withAuthoredTag,
  type AuthoredTag,
} from "./grammar.ts";

/** Recognizes numeric local annotation identifiers. */
const NUMERIC_ANNOTATION_ID: RegExp = /^\d+$/u;
/** Descriptor fields that authored property metadata can declare. */
const PROPERTY_DESCRIPTOR_FIELDS: ReadonlySet<string> = new Set(["syntax", "initial", "inherits"]);
/** Parses a prefixed custom-property name when the complete argument is one token subject. */
function consumedTokenName(argument: string): string | undefined {
  const parsedName = parseCssDocPropertyName(argument);
  if (!parsedName?.prefixed || argument.slice(parsedName.authoredName.length).trim().length > 0) {
    return undefined;
  }
  return parsedName.canonicalName;
}

/** Splits a token tag's optional subject list into independently validated entries. */
function consumedTokenNames(argument: string): Array<{ subject: string; name?: string }> {
  if (!argument.trim()) return [];
  return argument.split(",").map((subject) => {
    const trimmed = subject.trim();
    const name = consumedTokenName(trimmed);
    return { subject: trimmed, ...(name ? { name } : {}) };
  });
}

/** Reports differing nonempty descriptions for one consumed token, retaining the first. */
export function conflictingTokenDescriptionDiagnostics(
  recordInfo: CssDocIndex["records"][number],
): Diagnostic[] {
  const firstDescriptions = new Map<string, string>();
  const consumedNames = new Set(recordInfo.entry.cssPropertiesConsumed.map(({ name }) => name));
  const diagnostics: Diagnostic[] = [];
  for (const tag of recordInfo.authoredDocTags ?? []) {
    if (
      tag.canonicalName !== "token" ||
      !tag.known ||
      !tag.enabled ||
      !hasMeaningfulProse(tag.proseText)
    ) {
      continue;
    }
    diagnostics.push(
      ...tokenDescriptionConflicts(recordInfo, tag, consumedNames, firstDescriptions),
    );
  }
  return diagnostics;
}

/** Reports repeated token descriptions that differ from their first nonempty value. */
function tokenDescriptionConflicts(
  recordInfo: CssDocIndex["records"][number],
  tag: AuthoredTag,
  consumedNames: Set<string>,
  firstDescriptions: Map<string, string>,
): Diagnostic[] {
  const description = tag.proseText.trim().replaceAll(/\r\n?/gu, "\n");
  return consumedTokenNames(tag.argument.trim()).flatMap(({ name }) => {
    if (
      !name ||
      !consumedNames.has(name) ||
      !hasConflictingDescription(firstDescriptions, name, description)
    ) {
      return [];
    }
    return [
      grammarDiagnostic(
        "conflicting-token-description",
        `Consumed token "${name}" has a conflicting description; the first nonempty description is retained.`,
        recordInfo.entry.name,
        tag.span,
        tag.canonicalName,
      ),
    ];
  });
}

/** Records the first description and detects later disagreements. */
function hasConflictingDescription(
  firstDescriptions: Map<string, string>,
  name: string,
  description: string,
): boolean {
  const first = firstDescriptions.get(name);
  if (first !== undefined) return first !== description;
  firstDescriptions.set(name, description);
  return false;
}

/** Reports malformed or unconsumed names authored by token tags. */
export function consumedTokenSurfaceDiagnostics(
  recordInfo: CssDocIndex["records"][number],
): Diagnostic[] {
  const consumedNames = new Set(recordInfo.entry.cssPropertiesConsumed.map(({ name }) => name));
  return (recordInfo.authoredDocTags ?? []).flatMap((tag) => {
    if (tag.canonicalName !== "token" || !tag.known || !tag.enabled || !tag.hasDivider) {
      return [];
    }
    const argument = tag.argument.trim();
    return consumedTokenNames(argument).flatMap(({ subject, name }) => {
      if (!name) {
        return [
          {
            ...grammarDiagnostic(
              "invalid-surface-subject",
              `Invalid consumed-token subject ${JSON.stringify(subject)}.`,
              recordInfo.entry.name,
              tag.span,
            ),
            tag: "token",
          },
        ];
      }
      if (consumedNames.has(name)) return [];
      return [
        {
          ...grammarDiagnostic(
            "surface-not-found",
            `Documented token "${name}" isn't consumed by a var() reference in "${recordInfo.entry.name}".`,
            recordInfo.entry.name,
            tag.span,
          ),
          tag: "token",
        },
      ];
    });
  });
}

/** Authored descriptor fields that can conflict with a CSS registration. */
type PropertyDescriptorField = "syntax" | "initial" | "inherits";

/** Whether a metadata tag declares a supported property descriptor. */
function isPropertyDescriptorField(tag: string): tag is PropertyDescriptorField {
  return PROPERTY_DESCRIPTOR_FIELDS.has(tag);
}

/** Removes matching quotes around a CSS syntax descriptor. */
function normalizedPropertyDescriptor(field: PropertyDescriptorField, value: string): string {
  const trimmed = value.trim();
  if (field === "syntax") return registrationSyntax(trimmed) ?? trimmed;
  if (field === "inherits") return trimmed.toLowerCase();
  return field === "initial" ? normalizeCssPropertyValue(trimmed) : trimmed;
}

/** Returns the registered descriptor for a documented custom property, when present. */
function registeredPropertyDescriptor(
  recordInfo: CssDocIndex["records"][number],
  name: string,
  field: PropertyDescriptorField,
): string | undefined {
  const registration =
    recordInfo.stylesheetPropertyRegistrations?.get(name) ??
    recordInfo.cssPropertyRegistrations?.get(name);
  if (!registration) return undefined;
  if (field === "syntax") return registration.syntax;
  if (field === "inherits") return registration.inherits;
  return registration.initialValue;
}

/** Creates a diagnostic when one authored descriptor disagrees with its CSS registration. */
function propertyDescriptorConflictDiagnostic(
  recordInfo: CssDocIndex["records"][number],
  tag: AuthoredTag,
  propertyName: string,
  field: PropertyDescriptorField,
  authoredValue: string,
  span: Diagnostic["span"] = tag.span,
): Diagnostic | undefined {
  const registeredValue = registeredPropertyDescriptor(recordInfo, propertyName, field);
  if (
    registeredValue === undefined ||
    normalizedPropertyDescriptor(field, authoredValue) ===
      normalizedPropertyDescriptor(field, registeredValue)
  ) {
    return undefined;
  }
  return grammarDiagnostic(
    "property-descriptor-conflict",
    `Authored ${field} "${authoredValue.trim()}" for "${propertyName}" conflicts with its @property descriptor "${registeredValue}".`,
    recordInfo.entry.name,
    span,
    tag.canonicalName,
  );
}

/** Checks a @property header's subject and metadata descriptor values. */
function cssPropertyTagDescriptorDiagnostics(
  recordInfo: CssDocIndex["records"][number],
  tag: AuthoredTag,
  propertyName: string,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const argument = headerArgumentWithoutMetadata(tag);
  const name = parseCssDocPropertyName(argument);
  if (tag.hasDivider && name && argument.slice(name.authoredName.length).trim()) {
    diagnostics.push(
      grammarDiagnostic(
        "invalid-surface-subject",
        `Invalid @property subject ${JSON.stringify(argument)}; use {@syntax ...} for descriptors.`,
        recordInfo.entry.name,
        tag.span,
        tag.canonicalName,
      ),
    );
  }

  for (const metadata of tag.headerMetadata) {
    const conflict = propertyMetadataConflict(recordInfo, tag, propertyName, metadata);
    if (conflict) diagnostics.push(conflict);
  }
  return diagnostics;
}

/** Compares one authored metadata descriptor with its CSS registration. */
function propertyMetadataConflict(
  recordInfo: CssDocIndex["records"][number],
  tag: AuthoredTag,
  propertyName: string,
  metadata: AuthoredTag["headerMetadata"][number],
): Diagnostic | undefined {
  if (!isPropertyDescriptorField(metadata.tag)) return undefined;
  const end = metadata.end - (metadata.closed ? 1 : 0);
  const value =
    tag.headerText.slice(metadata.nameEnd, end).trim() ||
    (metadata.tag === "inherits" ? "true" : "");
  if (!value) return undefined;
  return propertyDescriptorConflictDiagnostic(
    recordInfo,
    tag,
    propertyName,
    metadata.tag,
    value,
    authoredTagRange(tag, metadata.start, metadata.end),
  );
}

/** Reports authored custom-property descriptors that disagree with the CSS registration. */
export function propertyDescriptorConflictDiagnostics(
  recordInfo: CssDocIndex["records"][number],
): Diagnostic[] {
  const tags = recordInfo.authoredDocTags ?? [];
  const diagnostics: Diagnostic[] = [];
  for (const tag of tags) {
    if (!tag.known || !tag.enabled) continue;
    if (tag.canonicalName === "property") {
      const property = parseCssDocPropertyName(tag.argument);
      if (property) {
        diagnostics.push(
          ...cssPropertyTagDescriptorDiagnostics(recordInfo, tag, property.canonicalName),
        );
      }
    }
  }
  return diagnostics;
}

/** Reports invalid registration syntax and authored syntax metadata independently. */
export function invalidPropertySyntaxDiagnostics(
  recordInfo: CssDocIndex["records"][number],
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const [name, registration] of recordInfo.cssPropertyRegistrations ?? []) {
    if (registration.syntax === undefined) continue;
    const value = registrationSyntax(registration.syntax);
    const reason =
      value === undefined
        ? "The CSS syntax descriptor must be a single quoted string."
        : propertySyntaxError(value);
    if (reason) {
      diagnostics.push(
        grammarDiagnostic(
          "invalid-property-syntax",
          `Invalid syntax for "${name}": ${reason}`,
          recordInfo.entry.name,
          registration.syntaxSpan,
        ),
      );
    }
  }
  diagnostics.push(...invalidAuthoredPropertySyntaxDiagnostics(recordInfo));
  return diagnostics;
}

/** Checks authored property syntax metadata independently of registrations. */
function authoredPropertySyntaxDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const metadata of tag.headerMetadata) {
    if (metadata.tag !== "syntax") continue;
    const end = metadata.end - (metadata.closed ? 1 : 0);
    const raw = tag.headerText.slice(metadata.nameEnd, end).trim();
    const value = registrationSyntax(raw) ?? raw;
    const reason = propertySyntaxError(value);
    if (reason) {
      diagnostics.push(
        grammarDiagnostic(
          "invalid-property-syntax",
          `Invalid authored property syntax: ${reason}`,
          recordName,
          authoredTagRange(tag, metadata.start, metadata.end),
          "property",
        ),
      );
    }
  }
  return diagnostics;
}

/** Checks authored property syntax metadata independently of registrations. */
function invalidAuthoredPropertySyntaxDiagnostics(
  recordInfo: CssDocIndex["records"][number],
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const tag of recordInfo.authoredDocTags ?? []) {
    if (!tag.known || !tag.enabled || tag.canonicalName !== "property") continue;
    diagnostics.push(...authoredPropertySyntaxDiagnostics(tag, recordInfo.entry.name));
  }
  return diagnostics;
}

/** Condition tags that annotate AST-derived CSS at-rules. */
type ConditionTagName = "container" | "media" | "supports";

/** Source-preserved authoring tag for one supported CSS condition. */
type ConditionTag = AuthoredTag & { canonicalName: ConditionTagName };

/** Whether a block tag documents a CSS condition surface. */
function isConditionTag(tag: AuthoredTag): tag is ConditionTag {
  return (
    tag.canonicalName === "container" ||
    tag.canonicalName === "media" ||
    tag.canonicalName === "supports"
  );
}

/** Resolves one authored condition subject against the current index. */
function resolveConditionTag(
  tag: ConditionTag,
  entry: CssDocIndex["records"][number]["entry"],
  lookup: ReferenceLookup,
) {
  const reference: CssDocReference = {
    scope: { kind: "workspace" },
    name: entry.name,
    kind: entry.kind,
    member: { kind: tag.canonicalName, subject: tag.argument },
  };
  if (tag.canonicalName === "media") return resolveMediaMemberReference(reference, lookup);
  if (tag.canonicalName === "supports") return resolveSupportsMemberReference(reference, lookup);
  return resolveContainerMemberReference(reference, lookup);
}

/** Converts a condition-resolution result into its applicable authoring diagnostic. */
function conditionResolutionDiagnostic(
  resolution:
    | ReturnType<typeof resolveContainerMemberReference>
    | ReturnType<typeof resolveMediaMemberReference>
    | ReturnType<typeof resolveSupportsMemberReference>,
  tag: ConditionTag,
  recordName: string,
): Diagnostic | undefined {
  switch (resolution.status) {
    case "resolved":
    case "unavailable":
      return undefined;
    case "ambiguous":
      return grammarDiagnostic(
        resolution.stage === "member" ? "ambiguous-surface" : "ambiguous-reference",
        resolution.stage === "member"
          ? `Documented @${tag.canonicalName} condition matches multiple CSS occurrences.`
          : `Record "${recordName}" is ambiguous in the CSS index.`,
        recordName,
        tag.span,
      );
    case "invalid-subject":
      return grammarDiagnostic(
        "invalid-surface-subject",
        `Invalid @${tag.canonicalName} condition subject ${JSON.stringify(tag.argument)}.`,
        recordName,
        tag.span,
      );
    case "missing":
      return grammarDiagnostic(
        "surface-not-found",
        `Documented @${tag.canonicalName} condition has no matching CSS occurrence.`,
        recordName,
        tag.span,
      );
    default:
      return undefined;
  }
}

/** Resolves authored condition descriptions against the record's AST occurrences. */
export function conditionSurfaceDiagnostics(index: CssDocIndex): Diagnostic[] {
  return surfaceTagDiagnostics(index, (recordInfo, tag, lookup) => {
    if (
      !isConditionTag(tag) ||
      !tag.known ||
      !tag.enabled ||
      malformedTagHeaderDiagnostic(tag, recordInfo.entry.name)
    ) {
      return [];
    }
    const resolution = resolveConditionTag(tag, recordInfo.entry, lookup);
    const diagnostic = conditionResolutionDiagnostic(resolution, tag, recordInfo.entry.name);
    return diagnostic ? [diagnostic] : [];
  });
}

/** Runs scope or condition diagnostics across authored tags in an index. */
function surfaceTagDiagnostics(
  index: CssDocIndex,
  diagnose: (
    record: CssDocIndex["records"][number],
    tag: AuthoredTag,
    lookup: ReferenceLookup,
  ) => Diagnostic[],
): Diagnostic[] {
  const lookup: ReferenceLookup = {
    workspace: { complete: true, sources: [{ index }] },
  };
  return index.records.flatMap((recordInfo) =>
    (recordInfo.authoredDocTags ?? []).flatMap((tag) =>
      withAuthoredTag(diagnose(recordInfo, tag, lookup), tag),
    ),
  );
}

/** Converts one scope-resolution result into its applicable authoring diagnostic. */
function scopeDiagnostic(
  rule: string,
  message: string,
  recordName: string,
  span: Diagnostic["span"],
): Diagnostic {
  return { ...grammarDiagnostic(rule, message, recordName, span), tag: "scope" };
}

/** Resolves a subjectless scope tag only when its record has one occurrence. */
function subjectlessScopeDiagnostic(
  index: CssDocIndex,
  recordInfo: CssDocIndex["records"][number],
  tag: AuthoredTag,
): Diagnostic[] {
  const sameName = index
    .recordsForName(recordInfo.entry.name)
    .filter(({ entry }) => entry.kind === recordInfo.entry.kind);
  if (sameName.length > 1) {
    return [
      scopeDiagnostic(
        "ambiguous-reference",
        `Record "${recordInfo.entry.name}" is ambiguous in the CSS index.`,
        recordInfo.entry.name,
        tag.span,
      ),
    ];
  }
  const occurrences = recordInfo.scopeOccurrences;
  if (!occurrences) return [];
  if (occurrences.length === 0) {
    return [
      scopeDiagnostic(
        "surface-not-found",
        "Documented @scope has no matching CSS occurrence.",
        recordInfo.entry.name,
        tag.span,
      ),
    ];
  }
  return occurrences.length > 1
    ? [
        scopeDiagnostic(
          "ambiguous-surface",
          "Subjectless @scope matches multiple CSS occurrences.",
          recordInfo.entry.name,
          tag.span,
        ),
      ]
    : [];
}

/** Converts one scope-resolution result into its applicable authoring diagnostic. */
function scopeResolutionDiagnostic(
  resolution: ReturnType<typeof resolveScopeMemberReference>,
  tag: AuthoredTag,
  recordName: string,
): Diagnostic | undefined {
  switch (resolution.status) {
    case "resolved":
    case "unavailable":
      return undefined;
    case "ambiguous":
      return scopeDiagnostic(
        resolution.stage === "member" ? "ambiguous-surface" : "ambiguous-reference",
        resolution.stage === "member"
          ? "Documented @scope matches multiple CSS occurrences."
          : `Record "${recordName}" is ambiguous in the CSS index.`,
        recordName,
        tag.span,
      );
    case "invalid-subject":
      return scopeDiagnostic(
        "invalid-surface-subject",
        `Invalid @scope prelude ${JSON.stringify(tag.argument)}.`,
        recordName,
        tag.span,
      );
    case "missing":
      return scopeDiagnostic(
        "surface-not-found",
        "Documented @scope has no matching CSS occurrence.",
        recordName,
        tag.span,
      );
    default:
      return undefined;
  }
}

/** Resolves authored scope descriptions against the record's AST occurrences. */
export function scopeSurfaceDiagnostics(index: CssDocIndex): Diagnostic[] {
  return surfaceTagDiagnostics(index, (recordInfo, tag, lookup) => {
    if (
      tag.canonicalName !== "scope" ||
      !tag.known ||
      !tag.enabled ||
      !tag.hasDivider ||
      malformedTagHeaderDiagnostic(tag, recordInfo.entry.name)
    ) {
      return [];
    }
    if (!tag.argument.trim()) return subjectlessScopeDiagnostic(index, recordInfo, tag);
    const reference: CssDocReference = {
      scope: { kind: "workspace" },
      name: recordInfo.entry.name,
      kind: recordInfo.entry.kind,
      member: { kind: "scope", subject: tag.argument },
    };
    const resolution = resolveScopeMemberReference(reference, lookup);
    const diagnostic = scopeResolutionDiagnostic(resolution, tag, recordInfo.entry.name);
    return diagnostic ? [diagnostic] : [];
  });
}

/** Validates one targeted alias or deprecation remark. */
function modifierGuidanceSubjectDiagnostic(
  index: CssDocIndex,
  recordInfo: CssDocIndex["records"][number],
  remarkKind: "deprecation" | "alias",
  subject: string,
  range: Diagnostic["span"],
): Diagnostic[] {
  const resolution = resolveAstBackedModifier(index, recordInfo, subject);
  if (resolution.status === "unavailable") return [];
  if (resolution.status === "invalid-subject") {
    return [
      grammarDiagnostic(
        "invalid-surface-subject",
        `Invalid @for modifier selector ${JSON.stringify(subject)}.`,
        recordInfo.entry.name,
        range,
      ),
    ];
  }
  if (resolution.status === "missing") {
    return [
      grammarDiagnostic(
        "surface-not-found",
        `@remarks ${remarkKind} targets no CSS modifier matching ${JSON.stringify(subject)}.`,
        recordInfo.entry.name,
        range,
      ),
    ];
  }
  if (resolution.status === "ambiguous") {
    return [
      grammarDiagnostic(
        "ambiguous-surface",
        `@for selector ${JSON.stringify(subject)} matches multiple CSS modifiers.`,
        recordInfo.entry.name,
        range,
      ),
    ];
  }
  const matchedModifier = resolution.modifier;
  const relationship =
    remarkKind === "deprecation" ? matchedModifier?.deprecated : matchedModifier?.alias;
  if (relationship === undefined) {
    return [
      grammarDiagnostic(
        "modifier-guidance-mismatch",
        `@remarks ${remarkKind} targets ${JSON.stringify(subject)}, which has no matching ${remarkKind} relationship.`,
        recordInfo.entry.name,
        range,
      ),
    ];
  }
  return [];
}

/** Validates one targeted alias or deprecation remark. */
function modifierGuidanceDiagnostic(
  index: CssDocIndex,
  recordInfo: CssDocIndex["records"][number],
  tag: AuthoredTag,
): Diagnostic[] {
  if (
    tag.canonicalName !== "remarks" ||
    !tag.known ||
    !tag.enabled ||
    malformedTagHeaderDiagnostic(tag, recordInfo.entry.name) ||
    (tag.remarkKind !== "deprecation" && tag.remarkKind !== "alias")
  ) {
    return [];
  }
  const target = tag.headerMetadata.find(({ tag: name }) => name === "for");
  if (!target) return [];
  if (invalidRequiredForArgument(tag, target, recordInfo.entry.name)) return [];
  const subject = tag.headerText.slice(target.nameEnd, target.end - (target.closed ? 1 : 0)).trim();
  return modifierGuidanceSubjectDiagnostic(
    index,
    recordInfo,
    tag.remarkKind,
    subject,
    authoredTagRange(tag, target.start, target.end),
  );
}

/** Validates targeted alias and deprecation remarks against their CSS-derived modifier. */
export function modifierGuidanceDiagnostics(index: CssDocIndex): Diagnostic[] {
  return surfaceTagDiagnostics(index, (recordInfo, tag) =>
    modifierGuidanceDiagnostic(index, recordInfo, tag),
  );
}

/** Warns when a public local reference targets a private annotation. */
export function publicRefToPrivateAnnotationDiagnostics(
  recordInfo: CssDocIndex["records"][number],
): Diagnostic[] {
  const privateAnnotations = new Set(
    recordInfo.entry.annotations.filter((annotation) => annotation.private).map(({ ref }) => ref),
  );
  if (privateAnnotations.size === 0) return [];
  return (recordInfo.authoredDocTags ?? []).flatMap((tag) => {
    if (
      tag.canonicalName !== "ref" ||
      !tag.known ||
      !tag.enabled ||
      tag.headerMetadata.some(({ tag: metadata }) => metadata === "private")
    ) {
      return [];
    }
    const authoredId = tag.argument.trim().split(WHITESPACE_SEQUENCE, 1)[0];
    if (!authoredId) return [];
    const id = NUMERIC_ANNOTATION_ID.test(authoredId) ? Number(authoredId) : authoredId;
    if (!privateAnnotations.has(id)) return [];
    return [
      grammarDiagnostic(
        "public-ref-to-private-annotation",
        `Public @ref "${authoredId}" targets a private annotation.`,
        recordInfo.entry.name,
        tag.span,
        tag.canonicalName,
      ),
    ];
  });
}

/** Reports conflicting authored definitions for one named annotation. */
export function conflictingAnnotationDefinitionDiagnostics(
  recordInfo: CssDocIndex["records"][number],
): Diagnostic[] {
  const firstDescriptions = new Map<string, string>();
  const diagnostics: Diagnostic[] = [];
  for (const tag of recordInfo.authoredDocTags ?? []) {
    if (tag.canonicalName !== "annotation" || !tag.known || !tag.enabled) continue;
    const id = headerArgumentWithoutMetadata(tag).trim().split(WHITESPACE_SEQUENCE, 1)[0];
    const description = tag.proseText.trim().replaceAll(/\r\n?/gu, "\n");
    if (!id || !hasMeaningfulProse(description)) continue;
    if (hasConflictingDescription(firstDescriptions, id, description)) {
      diagnostics.push(
        grammarDiagnostic(
          "conflicting-annotation-definition",
          `Annotation "${id}" has conflicting definitions.`,
          recordInfo.entry.name,
          tag.span,
          tag.canonicalName,
        ),
      );
    }
  }
  return diagnostics;
}
