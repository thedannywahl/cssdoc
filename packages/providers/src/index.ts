/**
 * `@cssdoc/providers` — the host-agnostic language-service core. It exposes diagnostics (author-side
 * hygiene and consumer-side usage), completions, hover, and definitions over a `@cssdoc/index`, built
 * from modular aspect modules. Every adapter — the Stylelint and ESLint plugins, and the language
 * server — is a thin translation of these into its host's API.
 *
 * @module \@cssdoc/providers
 */
import type { CssDocReference, ExampleFilter } from "@cssdoc/core";
import {
  isCssIdentifier,
  isExampleHeader,
  parseCssDocPropertyName,
  parseElementToken,
} from "@cssdoc/core/lite";
import {
  markdownSyntaxRanges,
  unclosedMarkdownFenceRange,
  unsafeMarkdownLinkRanges,
} from "@cssdoc/core/prose";
import type {
  ClassUsage,
  CssDocIndex,
  Location,
  PropertyAssignment,
  PropertyUsage,
  ReferenceLookup,
} from "@cssdoc/index";
import {
  normalizeCssPropertyValue,
  resolveContainerMemberReference,
  resolveMediaMemberReference,
  resolveScopeMemberReference,
  resolveSupportsMemberReference,
  sourcePositionAt,
} from "@cssdoc/index";

import {
  cssPart,
  customProperty,
  elementUsage,
  func,
  modifier,
  part,
  partUsage,
  record,
  resolveAstBackedModifier,
  stateUsage,
  type HoverReferenceContext,
} from "./aspects.ts";
import {
  DEFAULT_RULE_SEVERITIES,
  type Completion,
  type Diagnostic,
  type Hover,
  type HoverDetail,
  type HoverPresentation,
  type HoverSectionOrder,
  type HoverSections,
  type ResolvedNaming,
  type RuleOptions,
  type RuleSeverities,
  type RuleSeveritiesByTag,
  type RuleSeverity,
  type UsageOptions,
  hasExplicitRuleSeverity,
} from "./types.ts";

export type { HoverReferenceContext } from "./aspects.ts";

/** SemVer 2.0.0, including valid prerelease and build identifiers. */
const SEMVER_VERSION: RegExp =
  /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;
/** Splits a version identifier from any malformed trailing prose. */
const ARGUMENT_WHITESPACE: RegExp = /\s/u;
/** Finds a line ending while preserving the original tag text. */
const LINE_ENDING: RegExp = /[\r\n]/u;
/** Tests one whitespace character without allocating a matcher per diagnostic. */
const WHITESPACE_CHARACTER: RegExp = /^\s$/u;
/** Finds the boundary between a record name and unseparated prose. */
const WHITESPACE_SEQUENCE: RegExp = /\s/u;
/** Recognizes numeric local annotation identifiers. */
const NUMERIC_ANNOTATION_ID: RegExp = /^\d+$/u;
/** Captures the optional CSS syntax descriptor in a property header. */
const PROPERTY_SYNTAX: RegExp = /^<[^>]+>\s*/u;
/** Matches one CSS syntax descriptor wrapped in a string. */
const PROPERTY_SYNTAX_QUOTES: RegExp = /^(['"]).*\1$/u;
/** Descriptor fields that authored property metadata can declare. */
const PROPERTY_DESCRIPTOR_FIELDS: ReadonlySet<string> = new Set(["syntax", "initial", "inherits"]);
/** Tags whose headers require a structured subject. */
const REQUIRED_SUBJECT_TAGS: ReadonlySet<string> = new Set([
  "component",
  "declaration",
  "utility",
  "selector",
  "modifier",
  "part",
  "wrapper",
  "csspart",
  "pseudo",
  "property",
  "cssstate",
  "element",
  "function",
  "keyframes",
  "layer",
  "container",
  "supports",
  "media",
  "member",
  "memberOf",
  "affects",
  "extends",
  "stage",
  "since",
]);
/** Record tags whose header prose can replace the legacy @summary block. */
const RECORD_SUMMARY_TAGS: ReadonlySet<string> = new Set(["component", "utility", "declaration"]);
/** Prose-only tags whose first-line arguments are unambiguously prose. */
const PROSE_ONLY_TAGS: ReadonlySet<string> = new Set([
  "summary",
  "deprecated",
  "usage",
  "compat",
  "a11y",
  "accessibility",
  "todo",
]);
/** Tags whose continuation lines are structured payloads rather than header prose. */
const STRUCTURED_BODY_TAGS: ReadonlySet<string> = new Set(["annotations", "example", "structure"]);
/** Scoped 1.0 header metadata permitted for each parent block tag. */
const HEADER_METADATA_BY_TAG: Readonly<Record<string, ReadonlySet<string>>> = {
  component: new Set(["private"]),
  utility: new Set(["private"]),
  declaration: new Set(["private"]),
  modifier: new Set(["as", "interaction", "global", "deprecated", "replacement", "alias"]),
  part: new Set(["as"]),
  wrapper: new Set(["as"]),
  property: new Set(["syntax", "initial", "inherits"]),
  element: new Set(["profile"]),
  member: new Set(["restricted"]),
  memberOf: new Set(["restricted"]),
  example: new Set(["private"]),
  annotation: new Set(["private"]),
  ref: new Set(["private"]),
  remarks: new Set(["for", "private"]),
};
/** Markdown formatting shells that contain no visible prose. */
const EMPTY_FORMATTING_SHELL: RegExp = /^(?:\*\*\s*\*\*|__\s*__|\*\s*\*|_\s*_)$/u;

export * from "./types.ts";
export * from "./syntax.ts";
export {
  highlightDirectives,
  highlightDocComment,
  type DirectiveHighlight,
  type DocHighlight,
} from "./highlighting.ts";
export { linkSyntax, mdnUrlForType } from "./mdn.ts";
export {
  applyDirectives,
  completeDirectiveTags,
  parseDirectives,
  type DirectiveTagCompletion,
} from "./directives.ts";
export {
  cssPart,
  customProperty,
  elementUsage,
  func,
  modifier,
  part,
  partUsage,
  record,
  releaseStageCompletions,
  selectorDefines,
  stateUsage,
} from "./aspects.ts";

/**
 * Apply resolved rule severities to a batch of diagnostics: drop `off` rules, and stamp the configured
 * severity onto the rest. This is the single place severity/enablement is decided — every host inherits
 * it. Aspects emit a placeholder `warning`; this overrides it.
 */
function applySeverities(
  diagnostics: Diagnostic[],
  severities: RuleSeverities,
  tagSeverities?: RuleSeveritiesByTag,
  tagForDiagnostic?: (diagnostic: Diagnostic) => string | undefined,
): Diagnostic[] {
  const configuredSeverities: Readonly<Record<string, RuleSeverity | undefined>> = severities;
  const out: Diagnostic[] = [];
  for (const d of diagnostics) {
    const tag = d.tag ?? tagForDiagnostic?.(d);
    const severity =
      (tag && tagSeverities?.[tag]?.[d.rule]) ?? configuredSeverities[d.rule] ?? "warn";
    if (severity === "off") continue;
    out.push({ ...d, severity: severity === "error" ? "error" : "warning" });
  }
  return out;
}

/** Orders source positions for source-preserving diagnostic-to-tag association. */
function compareSourcePositions(
  left: NonNullable<Diagnostic["span"]>["start"],
  right: NonNullable<Diagnostic["span"]>["start"],
): number {
  return left.line - right.line || left.column - right.column;
}

/** Finds the canonical authored block tag containing a diagnostic's source position. */
function authoredTagForDiagnostic(index: CssDocIndex, diagnostic: Diagnostic): string | undefined {
  const start = diagnostic.span?.start;
  if (!start) return undefined;
  for (const recordInfo of index.records) {
    if (diagnostic.record !== undefined && recordInfo.entry.name !== diagnostic.record) continue;
    const tag = recordInfo.authoredDocTags?.find((candidate) =>
      tagContainsPosition(candidate, start),
    );
    if (tag) return tag.canonicalName;
  }
  return undefined;
}

/** Tests whether a named authored tag contains a diagnostic position. */
function tagContainsPosition(
  tag: AuthoredTag,
  start: NonNullable<Diagnostic["span"]>["start"],
): boolean {
  return Boolean(
    tag.canonicalName &&
    tag.span &&
    compareSourcePositions(tag.span.start, start) <= 0 &&
    compareSourcePositions(start, tag.span.end) < 0,
  );
}

/** Constructs one grammar diagnostic with the index's authored source location. */
function grammarDiagnostic(
  rule: string,
  message: string,
  recordName: string,
  span: Diagnostic["span"],
  tag?: string,
): Diagnostic {
  return { aspect: "grammar", rule, message, record: recordName, tag, span, severity: "warning" };
}

/** Maps an authored tag-text range to its original source positions. */
function authoredTagRange(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  start: number,
  end: number,
): Diagnostic["span"] {
  return sourceTextRange(tag.text, tag.span?.start, start, end);
}

/** Maps an offset in source-preserved text to its original source positions. */
function sourceTextRange(
  text: string,
  base: NonNullable<Diagnostic["span"]>["start"] | undefined,
  start: number,
  end: number,
): Diagnostic["span"] {
  if (!base) return undefined;
  return {
    start: sourcePositionAt(text, start, base),
    end: sourcePositionAt(text, end, base),
  };
}

/** Returns the source range of an argument token, when it occurs in the authored header. */
function argumentTokenRange(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  token: string,
): Diagnostic["span"] {
  const start = tag.text.indexOf(token, tag.text.indexOf("@") + tag.name.length + 1);
  return start === -1 ? tag.span : authoredTagRange(tag, start, start + token.length);
}

/** Applies the effective `@since` format without changing the authored value. */
function sinceFormatDiagnostic(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  recordName: string,
  format: RuleOptions["sinceFormat"],
): Diagnostic | undefined {
  if (tag.canonicalName !== "since" || format === undefined || format === "any") return undefined;
  const identifier = tag.argument.split(ARGUMENT_WHITESPACE, 1)[0];
  if (!identifier) return undefined;
  const pattern = format === "semver" ? SEMVER_VERSION : new RegExp(`^(?:${format.pattern})$`, "u");
  if (pattern.test(identifier)) return undefined;
  return grammarDiagnostic(
    "since-format",
    `@since value ${JSON.stringify(identifier)} does not match the configured format.`,
    recordName,
    argumentTokenRange(tag, identifier),
  );
}

/** Enforces the configured spelling and namespace for one documented custom property. */
function invalidPropertySubjectDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  subject: string,
): Diagnostic {
  return grammarDiagnostic(
    "invalid-surface-subject",
    `Invalid custom-property subject ${JSON.stringify(subject)}.`,
    recordName,
    argumentTokenRange(tag, subject),
  );
}

/** Checks a custom property's authored prefix against the configured name form. */
function propertyFormDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  property: NonNullable<ReturnType<typeof parseCssDocPropertyName>>,
  form: RuleOptions["propertyNameForm"],
): Diagnostic | undefined {
  if ((form === "prefixed" && property.prefixed) || (form === "bare" && !property.prefixed)) {
    return undefined;
  }
  if (form === undefined || form === "either") return undefined;
  const requiredForm = form === "prefixed" ? "include" : "omit";
  return grammarDiagnostic(
    "invalid-surface-subject",
    `Custom-property subject ${JSON.stringify(property.authoredName)} must ${requiredForm} the leading "--".`,
    recordName,
    argumentTokenRange(tag, property.authoredName),
  );
}

/** Checks whether a decoded property name has a configured namespace and nonempty suffix. */
function matchesPropertyNamespace(name: string, namespace: string): boolean {
  const prefix = `--${namespace}-`;
  return name.startsWith(prefix) && name.length > prefix.length;
}

/** Reports a custom property outside the configured decoded namespaces. */
function propertyNamespaceDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  property: NonNullable<ReturnType<typeof parseCssDocPropertyName>>,
  options: RuleOptions | undefined,
): Diagnostic | undefined {
  const namespaces = options?.propertyNamespaces ?? [];
  if (
    namespaces.length === 0 ||
    namespaces.some((namespace) => matchesPropertyNamespace(property.canonicalName, namespace))
  ) {
    return undefined;
  }
  return grammarDiagnostic(
    "invalid-surface-subject",
    `Custom-property subject ${JSON.stringify(property.canonicalName)} must use one of the configured namespaces: ${namespaces.join(", ")}.`,
    recordName,
    argumentTokenRange(tag, property.authoredName),
  );
}

/** Enforces the configured spelling and namespace for one documented custom property. */
function propertySubjectDiagnostics(
  tag: AuthoredTag,
  recordName: string,
  options: RuleOptions | undefined,
): Diagnostic[] {
  if (tag.canonicalName !== "property") return [];
  const property = parseCssDocPropertyName(tag.argument);
  if (!property) {
    const subject = tag.argument.split(ARGUMENT_WHITESPACE, 1)[0] ?? "";
    return [invalidPropertySubjectDiagnostic(tag, recordName, subject)];
  }

  const formDiagnostic = propertyFormDiagnostic(
    tag,
    recordName,
    property,
    options?.propertyNameForm,
  );
  const namespaceDiagnostic = propertyNamespaceDiagnostic(tag, recordName, property, options);
  const diagnostics: Diagnostic[] = [];
  if (formDiagnostic) diagnostics.push(formDiagnostic);
  if (namespaceDiagnostic) diagnostics.push(namespaceDiagnostic);
  return diagnostics;
}

/** Removes scoped header metadata before validating a tag's required subject. */
function headerArgumentWithoutMetadata(
  tag: AuthoredTag,
  shouldRemove: (metadata: AuthoredTag["headerMetadata"][number]) => boolean = () => true,
): string {
  const argumentStart = tag.headerText.indexOf("@") + tag.name.length + 1;
  const rawArgument = tag.headerText.slice(argumentStart);
  const leadingWhitespace = rawArgument.length - rawArgument.trimStart().length;
  const ranges = tag.headerMetadata
    .filter(shouldRemove)
    .map(({ start, end }) => ({
      start: start - argumentStart - leadingWhitespace,
      end: end - argumentStart - leadingWhitespace,
    }))
    .filter(({ start, end }) => start >= 0 && end <= tag.argument.length)
    .sort((left, right) => right.start - left.start);
  let { argument } = tag;
  for (const { start, end } of ranges) {
    argument = `${argument.slice(0, start)} ${argument.slice(end)}`;
  }
  return argument.trim();
}

/** Detects the removed positional membership restriction marker. */
function hasPositionalMembershipRestriction(argument: string): boolean {
  const markerStart = argument.lastIndexOf(" private");
  return markerStart > 0 && !argument.slice(0, markerStart).trimEnd().endsWith(",");
}

/** Reports a required structured subject omitted from a recognized tag header. */
function malformedTagHeaderDiagnostic(
  tag: AuthoredTag,
  recordName: string,
): Diagnostic | undefined {
  const unclosedMetadata = tag.headerMetadata.find(({ closed }) => !closed);
  if (unclosedMetadata) {
    return grammarDiagnostic(
      "malformed-tag-header",
      `Inline metadata in "@${tag.name}" must be closed.`,
      recordName,
      authoredTagRange(tag, unclosedMetadata.start, unclosedMetadata.end),
    );
  }
  if (
    tag.canonicalName === "example" &&
    tag.hasDivider &&
    !isExampleHeader(
      headerArgumentWithoutMetadata(
        tag,
        (metadata) => metadata.closed && (metadata.metadata?.parents.includes("example") ?? false),
      ),
    ) &&
    new Set(tag.headerMetadata.map((metadata) => metadata.tag)).size === tag.headerMetadata.length
  ) {
    return grammarDiagnostic(
      "malformed-tag-header",
      "Example labels must be lowercase, hyphen-separated names in a comma-separated list.",
      recordName,
      argumentTokenRange(tag, tag.argument),
      tag.canonicalName,
    );
  }
  if (
    (tag.canonicalName === "member" || tag.canonicalName === "memberOf") &&
    hasPositionalMembershipRestriction(headerArgumentWithoutMetadata(tag))
  ) {
    return grammarDiagnostic(
      "malformed-tag-header",
      `Block tag "@${tag.name}" uses "{@restricted}" instead of the positional "private" marker.`,
      recordName,
      tag.span,
      tag.canonicalName,
    );
  }
  if (!tag.canonicalName || !REQUIRED_SUBJECT_TAGS.has(tag.canonicalName)) return undefined;
  if (headerArgumentWithoutMetadata(tag)) return undefined;
  return grammarDiagnostic(
    "malformed-tag-header",
    `Block tag "@${tag.name}" requires a subject.`,
    recordName,
    tag.span,
  );
}

/** Whether prose contains visible text instead of whitespace or an empty Markdown shell. */
function hasMeaningfulProse(text: string): boolean {
  const prose = text.trim();
  return prose.length > 0 && !EMPTY_FORMATTING_SHELL.test(prose);
}

/** Finds the first visible character in a continuation line, when one exists. */
function continuationProseRange(tag: AuthoredTag): Diagnostic["span"] {
  const lineEnding = LINE_ENDING.exec(tag.text);
  if (!lineEnding) return undefined;
  let start = lineEnding.index + lineEnding[0].length;
  while (start < tag.text.length && WHITESPACE_CHARACTER.test(tag.text[start])) start++;
  if (start === tag.text.length) return undefined;
  let end = start;
  while (end < tag.text.length && !LINE_ENDING.test(tag.text[end])) end++;
  return authoredTagRange(tag, start, end);
}

/** Creates the common missing-divider diagnostic for a specific source span. */
function missingDividerDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  span: Diagnostic["span"],
): Diagnostic {
  return grammarDiagnostic(
    "missing-prose-divider",
    `Prose on "@${tag.name}" must be preceded by "-" or "—".`,
    recordName,
    span,
    tag.canonicalName,
  );
}

/** Finds unseparated prose after a possible @remarks kind. */
function missingRemarkDivider(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  if (tag.canonicalName !== "remarks" || !tag.remarkKind) {
    return undefined;
  }
  const prose = tag.argument.slice(tag.remarkKind.length).trim();
  return hasMeaningfulProse(prose)
    ? missingDividerDiagnostic(tag, recordName, argumentTokenRange(tag, prose))
    : undefined;
}

/** Finds prose-only tag arguments that lack their required divider. */
function missingProseOnlyDivider(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  return tag.canonicalName &&
    PROSE_ONLY_TAGS.has(tag.canonicalName) &&
    hasMeaningfulProse(tag.argument)
    ? missingDividerDiagnostic(tag, recordName, argumentTokenRange(tag, tag.argument))
    : undefined;
}

/** Finds unseparated prose after a custom-property name and optional syntax descriptor. */
function missingPropertyDivider(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  if (tag.canonicalName !== "property") return undefined;
  const property = parseCssDocPropertyName(tag.argument);
  if (!property) return undefined;
  let tail = tag.argument.slice(property.authoredName.length).trim();
  const syntax = PROPERTY_SYNTAX.exec(tail);
  if (syntax) tail = tail.slice(syntax[0].length);
  return hasMeaningfulProse(tail)
    ? missingDividerDiagnostic(tag, recordName, argumentTokenRange(tag, tail))
    : undefined;
}

/** Finds unseparated prose after a record's required name. */
function missingRecordDivider(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  if (!tag.canonicalName || !["component", "utility", "declaration"].includes(tag.canonicalName)) {
    return undefined;
  }
  const argument = headerArgumentWithoutMetadata(tag);
  const subjectEnd = argument.search(WHITESPACE_SEQUENCE);
  if (subjectEnd < 0) return undefined;
  const prose = argument.slice(subjectEnd).trim();
  return hasMeaningfulProse(prose)
    ? missingDividerDiagnostic(tag, recordName, argumentTokenRange(tag, prose))
    : undefined;
}

/** Reports a prose body that can be identified without a divider. */
function missingProseDividerDiagnostic(
  tag: AuthoredTag,
  recordName: string,
): Diagnostic | undefined {
  if (tag.canonicalName === "example" && !tag.hasDivider) {
    const position = tag.name.length + 1;
    return missingDividerDiagnostic(tag, recordName, authoredTagRange(tag, position, position));
  }
  if (tag.hasDivider || !tag.canonicalName || STRUCTURED_BODY_TAGS.has(tag.canonicalName)) {
    return undefined;
  }
  const specific =
    missingRemarkDivider(tag, recordName) ??
    missingProseOnlyDivider(tag, recordName) ??
    missingRecordDivider(tag, recordName) ??
    missingPropertyDivider(tag, recordName);
  if (specific) return specific;
  const span = continuationProseRange(tag);
  return span ? missingDividerDiagnostic(tag, recordName, span) : undefined;
}

/** Reports an explicitly empty prose body on tags whose grammar accepts prose. */
function emptyProseDiagnostic(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  if (!tag.canonicalName) return undefined;
  const proseRequired =
    tag.canonicalName === "remarks" ||
    tag.canonicalName === "example" ||
    tag.canonicalName === "annotation";
  if (!proseRequired && !tag.hasDivider) return undefined;
  const prose =
    tag.canonicalName === "structure"
      ? (tag.proseText.split(LINE_ENDING, 1)[0] ?? "")
      : tag.proseText;
  if (hasMeaningfulProse(prose)) return undefined;
  const position = tag.hasDivider ? tag.headerText.length : tag.text.length;
  return grammarDiagnostic(
    "empty-prose",
    `Block tag "@${tag.name}" has an empty prose body.`,
    recordName,
    authoredTagRange(tag, position, position),
    tag.canonicalName,
  );
}

/** Returns the first body grammar failure, respecting malformed-header precedence. */
function primaryGrammarDiagnostic(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  const malformedHeader = malformedTagHeaderDiagnostic(tag, recordName);
  if (malformedHeader) return malformedHeader;
  const missingDivider = missingProseDividerDiagnostic(tag, recordName);
  return missingDivider ?? emptyProseDiagnostic(tag, recordName);
}

/** Reports out-of-scope and repeated singleton metadata in a block header. */
function headerMetadataDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  const seen = new Set<string>();
  const diagnostics: Diagnostic[] = [];
  for (const metadata of tag.headerMetadata) {
    if (!isHeaderMetadataAllowed(tag, metadata)) {
      diagnostics.push(invalidHeaderMetadataDiagnostic(tag, metadata, recordName));
      continue;
    }
    const invalidArgument = invalidHeaderMetadataArgument(tag, metadata, recordName);
    if (invalidArgument) {
      diagnostics.push(invalidArgument);
      continue;
    }
    if (seen.has(metadata.tag)) {
      diagnostics.push(
        grammarDiagnostic(
          "duplicate-singleton-metadata",
          `Inline metadata "{@${metadata.tag}}" repeats in "@${tag.name}".`,
          recordName,
          authoredTagRange(tag, metadata.start, metadata.end),
        ),
      );
    } else {
      seen.add(metadata.tag);
    }
  }
  return diagnostics;
}

/** Whether a built-in or configured inline tag is permitted in this block header. */
function isHeaderMetadataAllowed(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
): boolean {
  if (
    metadata.tag === "for" &&
    (tag.canonicalName !== "remarks" ||
      (tag.remarkKind !== "deprecation" && tag.remarkKind !== "alias"))
  ) {
    return false;
  }
  const builtIn = tag.canonicalName
    ? HEADER_METADATA_BY_TAG[tag.canonicalName]?.has(metadata.tag)
    : false;
  const configured = metadata.metadata?.parents.includes(tag.canonicalName ?? "") ?? false;
  return builtIn || configured;
}

/** Constructs the out-of-scope diagnostic for a header metadata tag. */
function invalidHeaderMetadataDiagnostic(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic {
  return grammarDiagnostic(
    "invalid-inline-tag",
    `Inline metadata "{@${metadata.tag}}" isn't valid in "@${tag.name}".`,
    recordName,
    authoredTagRange(tag, metadata.start, metadata.end),
  );
}

/** Checks a custom metadata argument rule and returns its diagnostic when invalid. */
function invalidBuiltInPropertyMetadataArgument(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic | undefined {
  if (metadata.tag === "for") return invalidRequiredForArgument(tag, metadata, recordName);
  if (
    tag.canonicalName !== "property" ||
    (metadata.tag !== "syntax" && metadata.tag !== "initial" && metadata.tag !== "inherits")
  ) {
    return undefined;
  }
  const argument = tag.headerText
    .slice(metadata.nameEnd, metadata.end - (metadata.closed ? 1 : 0))
    .trim();
  const valid =
    metadata.tag === "inherits"
      ? !argument || argument.toLowerCase() === "true" || argument.toLowerCase() === "false"
      : Boolean(argument);
  if (valid) return undefined;
  const expectation = metadata.tag === "inherits" ? "must be true or false" : "requires a value";
  return grammarDiagnostic(
    "invalid-inline-tag",
    `Inline metadata "{@${metadata.tag}}" ${expectation}.`,
    recordName,
    authoredTagRange(tag, metadata.start, metadata.end),
  );
}

/** Requires a selector argument for built-in `{@for}` metadata. */
function invalidRequiredForArgument(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic | undefined {
  const argument = tag.headerText
    .slice(metadata.nameEnd, metadata.end - (metadata.closed ? 1 : 0))
    .trim();
  if (argument) return undefined;
  return grammarDiagnostic(
    "invalid-inline-tag",
    'Inline metadata "{@for}" requires a selector.',
    recordName,
    authoredTagRange(tag, metadata.start, metadata.end),
  );
}

/** Checks built-in and custom header metadata arguments. */
function invalidHeaderMetadataArgument(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic | undefined {
  return (
    invalidBuiltInPropertyMetadataArgument(tag, metadata, recordName) ??
    invalidModifierMetadataArgument(tag, metadata, recordName) ??
    invalidIdentifierMetadataArgument(tag, metadata, recordName) ??
    invalidCustomMetadataArgument(tag, metadata, recordName)
  );
}

/** Checks a custom metadata argument rule and returns its diagnostic when invalid. */
function invalidCustomMetadataArgument(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic | undefined {
  const rule = metadata.metadata?.argument;
  if (rule === undefined || rule === "optional") return undefined;
  const argument = tag.headerText
    .slice(metadata.nameEnd, metadata.end - (metadata.closed ? 1 : 0))
    .trim();
  if ((rule === "none" && !argument) || (rule === "required" && argument)) return undefined;
  const detail = rule === "none" ? "doesn't accept an argument" : "requires an argument";
  return grammarDiagnostic(
    "invalid-inline-tag",
    `Inline metadata "{@${metadata.tag}}" ${detail}.`,
    recordName,
    authoredTagRange(tag, metadata.start, metadata.end),
  );
}

/** Requires a single identifier for selector aliases and element profiles. */
function invalidIdentifierMetadataArgument(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic | undefined {
  if (metadata.tag !== "as" && metadata.tag !== "profile") return undefined;
  const value = tag.headerText
    .slice(metadata.nameEnd, metadata.end - (metadata.closed ? 1 : 0))
    .trim();
  if (isCssIdentifier(value)) return undefined;
  return grammarDiagnostic(
    "invalid-inline-tag",
    `Inline metadata "{@${metadata.tag}}" requires an identifier; received ${JSON.stringify(value)}.`,
    recordName,
    authoredTagRange(tag, metadata.start, metadata.end),
  );
}

/** Validates the built-in modifier metadata arguments and their dependencies. */
function invalidModifierMetadataArgument(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic | undefined {
  if (tag.canonicalName !== "modifier") return undefined;
  const value = tag.headerText
    .slice(metadata.nameEnd, metadata.end - (metadata.closed ? 1 : 0))
    .trim();
  const flag = ["interaction", "global", "deprecated"].includes(metadata.tag);
  const target = ["alias", "replacement"].includes(metadata.tag);
  let detail: string | undefined;
  if (flag && value) detail = "doesn't accept an argument";
  else if (target && !value) detail = "requires a target";
  else if (
    metadata.tag === "replacement" &&
    !tag.headerMetadata.some((item) => item.tag === "deprecated" && item.closed)
  ) {
    detail = "requires {@deprecated}";
  }
  if (!detail) return undefined;
  return grammarDiagnostic(
    "invalid-inline-tag",
    `Inline metadata "{@${metadata.tag}}" ${detail}.`,
    recordName,
    authoredTagRange(tag, metadata.start, metadata.end),
  );
}

/** Runs grammar checks only after support and remark-kind precedence have been resolved. */
function enabledAuthoredGrammarTag(tag: AuthoredTag): boolean {
  return (
    tag.known &&
    tag.enabled &&
    !(
      tag.canonicalName === "remarks" &&
      tag.remarkKind !== undefined &&
      (!tag.remarkKindKnown || tag.remarkKindEnabled === false)
    )
  );
}

/** Reports element constraints that cannot be interpreted as a 1.0 element selection. */
function invalidElementSubject(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  if (tag.canonicalName !== "element") return undefined;
  const invalid = headerArgumentWithoutMetadata(tag)
    .split(",")
    .find((item) => {
      const term = item.trim();
      return !parseElementToken(term.startsWith("!") ? term.slice(1) : term);
    });
  if (invalid === undefined) return undefined;
  return grammarDiagnostic(
    "invalid-surface-subject",
    `Invalid @element selection ${JSON.stringify(invalid.trim())}.`,
    recordName,
    tag.span,
    tag.canonicalName,
  );
}

/** Collects grammar diagnostics for a supported, enabled authored tag. */
function authoredGrammarDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  if (!enabledAuthoredGrammarTag(tag)) {
    const missingDivider =
      tag.known && tag.enabled ? missingProseDividerDiagnostic(tag, recordName) : undefined;
    return missingDivider ? [missingDivider] : [];
  }
  const primaryDiagnostic =
    primaryGrammarDiagnostic(tag, recordName) ?? invalidElementSubject(tag, recordName);
  return [
    ...(primaryDiagnostic ? [primaryDiagnostic] : []),
    ...headerMetadataDiagnostics(tag, recordName),
  ];
}

/** Classifies unknown and disabled tags and remark kinds without changing the parsed model. */
function authoredTagSupportDiagnostics(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  recordName: string,
): Diagnostic[] {
  if (!tag.known) {
    return [
      grammarDiagnostic(
        "unknown-block-tag",
        `Unknown block tag "@${tag.name}".`,
        recordName,
        tag.span,
      ),
    ];
  }
  if (!tag.enabled) {
    return [
      grammarDiagnostic(
        "disabled-block-tag",
        `Block tag "@${tag.name}" is disabled.`,
        recordName,
        tag.span,
      ),
    ];
  }
  if (tag.canonicalName !== "remarks" || tag.remarkKind === undefined) return [];
  if (missingProseDividerDiagnostic(tag, recordName)) return [];
  if (!tag.remarkKindKnown) {
    return [
      grammarDiagnostic(
        "unknown-remark-kind",
        `Unknown remark kind "${tag.remarkKind}".`,
        recordName,
        tag.span,
      ),
    ];
  }
  if (tag.remarkKindEnabled === false) {
    return [
      grammarDiagnostic(
        "disabled-remark-kind",
        `Remark kind "${tag.remarkKind}" is disabled.`,
        recordName,
        tag.span,
      ),
    ];
  }
  return [];
}

/** Checks repeated canonical tags and accumulates support diagnostics for one record. */
function authoredTagDiagnosticsForRecord(recordInfo: CssDocIndex["records"][number]): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const singletonTags = new Set<string>();
  for (const tag of recordInfo.authoredDocTags ?? []) {
    if (tag.known && tag.enabled && tag.allowMultiple === false && tag.canonicalName) {
      if (singletonTags.has(tag.canonicalName)) {
        diagnostics.push(
          grammarDiagnostic(
            "duplicate-singleton-tag",
            `Block tag "@${tag.name}" repeats singleton "@${tag.canonicalName}".`,
            recordInfo.entry.name,
            tag.span,
            tag.canonicalName,
          ),
        );
      } else {
        singletonTags.add(tag.canonicalName);
      }
    }
    diagnostics.push(
      ...withAuthoredTag(
        [
          ...authoredTagSupportDiagnostics(tag, recordInfo.entry.name),
          ...authoredGrammarDiagnostics(tag, recordInfo.entry.name),
          ...markdownInPlainProseDiagnostics(tag, recordInfo.entry.name),
          ...unsafeProseLinkDiagnostics(tag, recordInfo.entry.name),
          ...unclosedMarkdownFenceDiagnostics(tag, recordInfo.entry.name),
          ...(tag.inlineTagCandidates ?? [])
            .filter(({ known }) => !known)
            .map(({ name, start, end }) =>
              grammarDiagnostic(
                "unknown-inline-tag",
                `Unknown inline tag "{@${name}}".`,
                recordInfo.entry.name,
                authoredTagRange(tag, start, end),
              ),
            ),
        ],
        tag,
      ),
    );
  }
  return diagnostics;
}

/** The source-preserved representation of one authored block tag. */
type AuthoredTag = NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number];

/** Reports unsafe Markdown destinations in the prose body, never in example code. */
function unsafeProseLinkDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  const { prose } = tag;
  if (!tag.known || !tag.enabled || prose?.mode !== "markdown") return [];
  return unsafeMarkdownLinkRanges(prose.text).map(({ start, end }) =>
    grammarDiagnostic(
      "unsafe-prose-link",
      "Markdown link destination isn't allowed for public output.",
      recordName,
      sourceTextRange(prose.text, prose.span?.start, start, end),
    ),
  );
}

/** Reports an unclosed fenced code block with the authored prose block's source span. */
function unclosedMarkdownFenceDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  const { prose } = tag;
  if (!tag.known || !tag.enabled || !prose) return [];
  if (!unclosedMarkdownFenceRange(prose.text)) return [];
  return [
    grammarDiagnostic(
      "markdown-unclosed-fence",
      "Fenced Markdown code block isn't closed.",
      recordName,
      tag.span ?? prose.span,
    ),
  ];
}

/** Reports Markdown formatting in prose configured for plain-text rendering. */
function markdownInPlainProseDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  const { prose } = tag;
  if (!tag.known || !tag.enabled || prose?.mode !== "plain") return [];
  return markdownSyntaxRanges(prose.text).map(({ start, end, kind }) =>
    grammarDiagnostic(
      "markdown-in-plain-prose",
      `Markdown ${kind} syntax appears in prose configured for plain-text rendering.`,
      recordName,
      sourceTextRange(prose.text, prose.span?.start, start, end),
    ),
  );
}

/** Resolves a supported remark occurrence's specific or parent order position. */
function remarkOrderPosition(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): number | undefined {
  if (tag.remarkKind !== undefined && (!tag.remarkKindKnown || tag.remarkKindEnabled === false)) {
    return undefined;
  }
  const specific = tag.remarkKind === undefined ? undefined : `remarks.${tag.remarkKind}`;
  return (specific === undefined ? undefined : positions.get(specific)) ?? positions.get("remarks");
}

/** Collects configured positions matched by an example's labels. */
function exampleOrderMatches(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): Array<{ label: string; position: number }> {
  const labels = tag.exampleLabels ?? [];
  return labels
    .map((label) => ({ label, position: positions.get(`example.${label}`) }))
    .filter((match): match is { label: string; position: number } => match.position !== undefined);
}

/** Marks an example whose labels resolve to multiple order positions. */
function ambiguousExampleOrder(
  tag: AuthoredTag,
  matches: ReadonlyArray<{ label: string; position: number }>,
): { ambiguous: readonly string[]; span?: Diagnostic["span"] } {
  const afterTag = tag.text.indexOf("@") + tag.name.length + 1;
  const starts = matches.map(({ label }) => tag.text.indexOf(label, afterTag));
  if (starts.some((start) => start < 0)) {
    return { ambiguous: matches.map(({ label }) => label), span: tag.span };
  }
  const start = Math.min(...starts);
  const end = Math.max(...matches.map(({ label }, index) => starts[index] + label.length));
  return {
    ambiguous: matches.map(({ label }) => label),
    span: authoredTagRange(tag, start, end),
  };
}

/** Resolves a supported example's specific or parent order position. */
function exampleOrderPosition(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): { position?: number; ambiguous?: readonly string[]; span?: Diagnostic["span"] } {
  const matches = exampleOrderMatches(tag, positions);
  const distinctPositions = new Set(matches.map(({ position }) => position));
  if (distinctPositions.size > 1) return ambiguousExampleOrder(tag, matches);
  return {
    position: matches[0]?.position ?? positions.get("example"),
  };
}

/** Resolves the configured tag-order position for one authored occurrence. */
function tagOrderPosition(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): { position?: number; ambiguous?: readonly string[]; span?: Diagnostic["span"] } {
  if (!tag.known || !tag.enabled) return {};
  if (tag.canonicalName === "remarks") {
    return { position: remarkOrderPosition(tag, positions) };
  }
  if (tag.canonicalName === "example") return exampleOrderPosition(tag, positions);
  return {};
}

/** Whether malformed grammar prevents reliable tag-order classification. */
function hasUnusableTagOrderHeader(tag: AuthoredTag, recordName: string): boolean {
  return Boolean(
    malformedTagHeaderDiagnostic(tag, recordName) ?? missingProseDividerDiagnostic(tag, recordName),
  );
}

/** Tracks the state needed to compare one ordered tag with its predecessor. */
interface TagOrderState {
  diagnostics: Diagnostic[];
  previous?: { position: number; description: string };
}

/** Adds order diagnostics for one reliably identified authored tag. */
function appendTagOrderDiagnostics(
  tag: AuthoredTag,
  recordName: string,
  positions: ReadonlyMap<string, number>,
  state: TagOrderState,
): void {
  if (hasUnusableTagOrderHeader(tag, recordName)) return;
  const current = tagOrderPosition(tag, positions);
  if (current.ambiguous) {
    state.diagnostics.push(
      grammarDiagnostic(
        "tag-order",
        `Example labels ${current.ambiguous.map((label) => JSON.stringify(label)).join(", ")} match different configured positions.`,
        recordName,
        current.span,
        tag.canonicalName,
      ),
    );
    return;
  }
  if (current.position === undefined) return;
  const description =
    tag.canonicalName === "remarks" && tag.remarkKind !== undefined
      ? `@remarks ${tag.remarkKind}`
      : tag.canonicalName === "example" && tag.exampleLabels?.length
        ? `@example ${tag.exampleLabels.join(", ")}`
        : `@${tag.name}`;
  if (state.previous !== undefined && current.position < state.previous.position) {
    state.diagnostics.push(
      grammarDiagnostic(
        "tag-order",
        `Block tag "${description}" is out of the configured order after "${state.previous.description}".`,
        recordName,
        tag.span,
        tag.canonicalName,
      ),
    );
  }
  state.previous = { position: current.position, description };
}

/** Checks ordering across configured remark kinds and example labels. */
function tagOrderDiagnostics(
  recordInfo: CssDocIndex["records"][number],
  configuredOrder: readonly string[],
): Diagnostic[] {
  const state: TagOrderState = { diagnostics: [] };
  const positions = new Map(configuredOrder.map((entry, index) => [entry, index]));
  for (const tag of recordInfo.authoredDocTags ?? []) {
    appendTagOrderDiagnostics(tag, recordInfo.entry.name, positions, state);
  }
  return state.diagnostics;
}

/** Reports differing record-header and legacy @summary prose without changing summary precedence. */
function recordSummaryConflictDiagnostics(
  recordInfo: CssDocIndex["records"][number],
): Diagnostic[] {
  const tags = recordInfo.authoredDocTags ?? [];
  const recordTag = tags.find(
    (tag) =>
      tag.known &&
      tag.enabled &&
      RECORD_SUMMARY_TAGS.has(tag.canonicalName ?? "") &&
      tag.hasDivider &&
      !malformedTagHeaderDiagnostic(tag, recordInfo.entry.name),
  );
  const summaryTag = tags.find(
    (tag) =>
      tag.known &&
      tag.enabled &&
      tag.canonicalName === "summary" &&
      tag.hasDivider &&
      hasMeaningfulProse(tag.proseText),
  );
  if (!recordTag || !summaryTag || !hasMeaningfulProse(recordTag.proseText)) return [];
  const recordSummary = recordTag.proseText.trim().replaceAll(/\r\n?/gu, "\n");
  const legacySummary = summaryTag.proseText.trim().replaceAll(/\r\n?/gu, "\n");
  if (recordSummary === legacySummary) return [];
  return [
    grammarDiagnostic(
      "record-summary-conflict",
      "Record-header prose takes precedence over a conflicting @summary value.",
      recordInfo.entry.name,
      summaryTag.span,
      summaryTag.canonicalName,
    ),
  ];
}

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
function conflictingTokenDescriptionDiagnostics(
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
function consumedTokenSurfaceDiagnostics(recordInfo: CssDocIndex["records"][number]): Diagnostic[] {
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
  if (field === "syntax" && PROPERTY_SYNTAX_QUOTES.test(trimmed)) return trimmed.slice(1, -1);
  if (field === "inherits") return trimmed.toLowerCase();
  return field === "initial" ? normalizeCssPropertyValue(trimmed) : trimmed;
}

/** Returns the registered descriptor for a documented custom property, when present. */
function registeredPropertyDescriptor(
  recordInfo: CssDocIndex["records"][number],
  name: string,
  field: PropertyDescriptorField,
): string | undefined {
  const registration = recordInfo.cssPropertyRegistrations?.get(name);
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

/** Checks a @property header's legacy and metadata descriptor values. */
function cssPropertyTagDescriptorDiagnostics(
  recordInfo: CssDocIndex["records"][number],
  tag: AuthoredTag,
  propertyName: string,
  authoredName: string,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const legacySyntax = PROPERTY_SYNTAX.exec(tag.argument.slice(authoredName.length))?.[0].trim();
  const legacyConflict = legacySyntax
    ? propertyDescriptorConflictDiagnostic(recordInfo, tag, propertyName, "syntax", legacySyntax)
    : undefined;
  if (legacyConflict) diagnostics.push(legacyConflict);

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
  const value = tag.headerText.slice(metadata.nameEnd, end).trim();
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
function propertyDescriptorConflictDiagnostics(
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
          ...cssPropertyTagDescriptorDiagnostics(
            recordInfo,
            tag,
            property.canonicalName,
            property.authoredName,
          ),
        );
      }
    }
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
function resolveConditionTag(tag: ConditionTag, recordName: string, lookup: ReferenceLookup) {
  const reference: CssDocReference = {
    scope: { kind: "workspace" },
    name: recordName,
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
function conditionSurfaceDiagnostics(index: CssDocIndex): Diagnostic[] {
  return surfaceTagDiagnostics(index, (recordInfo, tag, lookup) => {
    if (
      !isConditionTag(tag) ||
      !tag.known ||
      !tag.enabled ||
      malformedTagHeaderDiagnostic(tag, recordInfo.entry.name)
    ) {
      return [];
    }
    const resolution = resolveConditionTag(tag, recordInfo.entry.name, lookup);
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

/** Retains the known authored tag on diagnostics created while visiting that tag. */
function withAuthoredTag(diagnostics: Diagnostic[], tag: AuthoredTag): Diagnostic[] {
  if (!tag.canonicalName) return diagnostics;
  return diagnostics.map((diagnostic) => ({
    ...diagnostic,
    tag: diagnostic.tag ?? tag.canonicalName,
  }));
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
  const sameName = index.records.filter(({ entry }) => entry.name === recordInfo.entry.name);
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
function scopeSurfaceDiagnostics(index: CssDocIndex): Diagnostic[] {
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
function modifierGuidanceDiagnostics(index: CssDocIndex): Diagnostic[] {
  return surfaceTagDiagnostics(index, (recordInfo, tag) =>
    modifierGuidanceDiagnostic(index, recordInfo, tag),
  );
}

/** Warns when a public local reference targets a private annotation. */
function publicRefToPrivateAnnotationDiagnostics(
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
function conflictingAnnotationDefinitionDiagnostics(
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

/** Collects source-preserving diagnostics for unknown or disabled authored block tags. */
function authoredTagDiagnostics(index: CssDocIndex, ruleOptions?: RuleOptions): Diagnostic[] {
  const ruleOptionDiagnostics = index.records.flatMap((recordInfo) =>
    (recordInfo.authoredDocTags ?? []).flatMap((tag) => {
      if (!enabledAuthoredGrammarTag(tag)) return [];
      const formatDiagnostic = sinceFormatDiagnostic(
        tag,
        recordInfo.entry.name,
        ruleOptions?.sinceFormat,
      );
      const malformedHeader = malformedTagHeaderDiagnostic(tag, recordInfo.entry.name);
      return withAuthoredTag(
        [
          ...(formatDiagnostic ? [formatDiagnostic] : []),
          ...(malformedHeader
            ? []
            : propertySubjectDiagnostics(tag, recordInfo.entry.name, ruleOptions)),
        ],
        tag,
      );
    }),
  );
  return [
    ...index.records.flatMap((recordInfo) =>
      recordInfo.docPreludeSpan
        ? [
            grammarDiagnostic(
              "unattached-prose",
              "Text before the first block tag isn't attached to documentation.",
              recordInfo.entry.name,
              recordInfo.docPreludeSpan,
            ),
          ]
        : [],
    ),
    ...index.records.flatMap(authoredTagDiagnosticsForRecord),
    ...index.records.flatMap(recordSummaryConflictDiagnostics),
    ...index.records.flatMap(consumedTokenSurfaceDiagnostics),
    ...index.records.flatMap(conflictingTokenDescriptionDiagnostics),
    ...index.records.flatMap(propertyDescriptorConflictDiagnostics),
    ...index.records.flatMap(publicRefToPrivateAnnotationDiagnostics),
    ...index.records.flatMap(conflictingAnnotationDefinitionDiagnostics),
    ...conditionSurfaceDiagnostics(index),
    ...scopeSurfaceDiagnostics(index),
    ...modifierGuidanceDiagnostics(index),
    ...ruleOptionDiagnostics,
    ...(ruleOptions?.tagOrder?.length
      ? index.records.flatMap((recordInfo) =>
          tagOrderDiagnostics(recordInfo, ruleOptions.tagOrder ?? []),
        )
      : []),
  ];
}

/** The aspect names covered, in a stable order (the extension point for future aspects). */
export const ASPECTS = [
  "record",
  "modifier",
  "part",
  "css-part",
  "custom-property",
  "structure",
  "function",
  "state",
  "condition",
] as const;

/**
 * Check the indexed model for author-side hygiene issues, including missing summaries, undocumented
 * members, drift, and invalid defaults. Rules set to `off` are omitted; the remaining diagnostics
 * carry the configured severity.
 *
 * @param index - The records to check.
 * @param severities - Resolved rule severities; defaults to {@link DEFAULT_RULE_SEVERITIES}.
 * @param naming - Optional resolved naming conventions for records and parts.
 * @param structureIgnore - Class names or glob patterns exempt from structure selector checks.
 * @param siblingIndex - Project-wide records used for sibling references; defaults to `index`.
 * @param ruleOptions - Additional rule-specific options.
 * @param tagSeverities - Optional tag-scoped rule overrides, keyed by canonical tag name.
 * @param referenceLookup - Explicit workspace and provider scopes for inheritance references.
 * @returns Diagnostics for the indexed records.
 */
export function lintModel(
  index: CssDocIndex,
  severities: RuleSeverities = DEFAULT_RULE_SEVERITIES,
  naming?: ResolvedNaming,
  structureIgnore?: readonly string[],
  // The project-wide index, when linting one file of a multi-file set: lets `@structure` reference a
  // sibling component defined elsewhere. Defaults (in `record.model`) to `index` — single-sheet linting.
  siblingIndex?: CssDocIndex,
  ruleOptions?: RuleOptions,
  tagSeverities?: RuleSeveritiesByTag,
  referenceLookup?: ReferenceLookup,
): Diagnostic[] {
  const effectiveSeverities = { ...severities };
  if (
    ruleOptions?.tagOrder?.length &&
    !hasExplicitRuleSeverity(severities, "tag-order") &&
    effectiveSeverities["tag-order"] === "off"
  ) {
    effectiveSeverities["tag-order"] = "warn";
  }
  return applySeverities(
    [
      ...authoredTagDiagnostics(index, ruleOptions),
      ...record.model(
        index,
        naming,
        structureIgnore ?? ruleOptions?.structureIgnore,
        siblingIndex,
        ruleOptions,
        referenceLookup,
      ),
      ...modifier.model(index),
      ...part.model(index, naming),
      ...cssPart.model(index),
      ...customProperty.model(index),
    ],
    effectiveSeverities,
    tagSeverities,
    tagSeverities && Object.keys(tagSeverities).length > 0
      ? (diagnostic) => authoredTagForDiagnostic(index, diagnostic)
      : undefined,
  );
}

/**
 * Check custom-property assignments against the syntax of registered properties.
 *
 * @param assignments - Assignment sites to check.
 * @param index - The index containing property registrations.
 * @param severities - Resolved rule severities; defaults to {@link DEFAULT_RULE_SEVERITIES}.
 * @returns Enabled diagnostics with their resolved severity.
 */
export function checkPropertyAssignments(
  assignments: readonly PropertyAssignment[],
  index: CssDocIndex,
  severities: RuleSeverities = DEFAULT_RULE_SEVERITIES,
): Diagnostic[] {
  return applySeverities(
    assignments.flatMap((a) => customProperty.assignment(a, index)),
    severities,
  );
}

/**
 * Consumer-side diagnostics for class-attribute usage: unknown/deprecated modifiers, plus unknown
 * state classes (`statePrefixes`) and unknown BEM element classes, routed by the token's kind.
 *
 * @param usages - Class or attribute usage sites to check.
 * @param index - The index used to resolve components and their members.
 * @param severities - Resolved rule severities; defaults to {@link DEFAULT_RULE_SEVERITIES}.
 * @returns Enabled diagnostics with their resolved severity.
 */
export function checkClassUsage(
  usages: readonly ClassUsage[],
  index: CssDocIndex,
  severities: RuleSeverities = DEFAULT_RULE_SEVERITIES,
): Diagnostic[] {
  return applySeverities(
    usages.flatMap((usage) => {
      const elementDiags = elementUsage(usage, index);
      const kind = usage.base ? index.matcher.usageKind(usage.token, usage.base) : undefined;
      if (kind === "state") return [...elementDiags, ...stateUsage(usage, index)];
      if (kind === "element") return [...elementDiags, ...partUsage(usage, index)];
      return [...elementDiags, ...modifier.classUsage(usage, index)]; // modifier (self-guards for anything else)
    }),
    severities,
  );
}

/**
 * Check `var(--…)` references and their fallback values. Unknown-property checks are opt-in through
 * {@link UsageOptions}; fallback validation also uses the property's registered syntax when available.
 *
 * @param usages - Custom-property reference sites to check.
 * @param index - The index containing property registrations.
 * @param options - Consumer usage options, including the prefix for unknown-property checks.
 * @param severities - Resolved rule severities; defaults to {@link DEFAULT_RULE_SEVERITIES}.
 * @returns Enabled diagnostics with their resolved severity.
 */
export function checkPropertyUsage(
  usages: readonly PropertyUsage[],
  index: CssDocIndex,
  options: UsageOptions = {},
  severities: RuleSeverities = DEFAULT_RULE_SEVERITIES,
): Diagnostic[] {
  return applySeverities(
    usages.flatMap((usage) => customProperty.propertyUsage(usage, index, options)),
    severities,
  );
}

/** Completions for a class attribute: modifiers of `base` when given, else the component classes. */
export function completeClasses(
  base: string | undefined,
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return base
    ? modifier.completions(base, index, references)
    : record.completions(index, references);
}

/** Completions for `var(--…)`: the declared custom properties. */
export function completeCustomProperties(
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return customProperty.completions(index, references);
}

/** Completions for a value position: the custom functions. */
export function completeFunctions(
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Completion[] {
  return func.completions(index, references);
}

/**
 * Hover for a class token: the modifier's docs, else the component's card.
 *
 * Component cards default to VS Code styling for compatibility. Pass `"markdown"` for portable
 * Markdown without VS Code icons or theme HTML. The optional reference context controls record
 * page destinations; by default they use `/` and `.md`.
 */
export function hoverForClass(
  base: string,
  token: string,
  index: CssDocIndex,
  detail: HoverDetail = "full",
  sections?: HoverSections,
  sectionOrder?: HoverSectionOrder,
  exampleFilter?: ExampleFilter | null,
  presentation?: HoverPresentation,
  references?: HoverReferenceContext,
): Hover | undefined {
  return (
    modifier.hover(base, token, index, references) ??
    record.hover(
      base,
      index,
      detail,
      sections,
      sectionOrder,
      exampleFilter,
      presentation,
      references,
    )
  );
}

/**
 * Hover for a `var(--…)` custom property. `valueIndex` (default `index`) supplies the value graph for
 * `var()` resolution — pass a project-wide index so a chain that runs through other sheets resolves.
 *
 * @param name - The custom-property name, including its `--` prefix.
 * @param index - The index containing the property documentation.
 * @param valueIndex - The index containing values to resolve; defaults to `index`.
 * @param references - Project visibility and destinations for prose links.
 * @returns Hover content, or `undefined` if the property is neither documented nor in the value graph.
 */
export function hoverForCustomProperty(
  name: string,
  index: CssDocIndex,
  valueIndex: CssDocIndex = index,
  references?: HoverReferenceContext,
): Hover | undefined {
  return customProperty.hover(name, index, valueIndex, references);
}

/** Hover for a custom function. */
export function hoverForFunction(
  name: string,
  index: CssDocIndex,
  references?: HoverReferenceContext,
): Hover | undefined {
  return func.hover(name, index, references);
}

/** Definition of a class token: the modifier's rule, else the component's. */
export function definitionForClass(
  base: string,
  token: string,
  index: CssDocIndex,
): Location | undefined {
  return modifier.definition(base, token, index) ?? record.definition(base, index);
}

/** Definition of a custom property (its `@property` rule). */
export function definitionForCustomProperty(
  name: string,
  index: CssDocIndex,
): Location | undefined {
  return customProperty.definition(name, index);
}

/** Definition of a custom function (its `@function` rule). */
export function definitionForFunction(name: string, index: CssDocIndex): Location | undefined {
  return func.definition(name, index);
}
