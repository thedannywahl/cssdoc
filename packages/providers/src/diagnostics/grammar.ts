import {
  isCssIdentifier,
  isExampleHeader,
  parseCssDocPropertyName,
  parsePartPseudoArg,
  parseElementToken,
} from "@cssdoc/core/lite";
import { sourcePositionAt, validateSelectorMemberSubject, type CssDocIndex } from "@cssdoc/index";

import { matchesPropertyNamespace } from "../property-namespace.ts";
import type { Diagnostic, RuleOptions } from "../types.ts";
import { grammarDiagnostic } from "./diagnostic.ts";
import { membershipHeaderDiagnostic } from "./membership.ts";
import { privateMetadataBeforeRecordName } from "./record-header.ts";

export { grammarDiagnostic } from "./diagnostic.ts";

/** The source-preserved representation of one authored block tag. */
export type AuthoredTag = NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number];

/** Identifies a known, enabled authored tag by its canonical name. */
export function isEnabledAuthoredTag(tag: AuthoredTag, name: string): boolean {
  return tag.canonicalName === name && tag.known && tag.enabled;
}

/** Identifies an enabled authored tag with a completed subject/prose divider. */
export function isDividedAuthoredTag(tag: AuthoredTag, name: string): boolean {
  return isEnabledAuthoredTag(tag, name) && tag.hasDivider;
}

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
export const WHITESPACE_SEQUENCE: RegExp = /\s/u;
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
/** Prose-only tags whose first-line arguments are unambiguously prose. */
const PROSE_ONLY_TAGS: ReadonlySet<string> = new Set([
  "deprecated",
  "usage",
  "compat",
  "a11y",
  "accessibility",
  "todo",
]);
/** Tags whose continuation lines are structured payloads rather than header prose. */
const STRUCTURED_BODY_TAGS: ReadonlySet<string> = new Set(["example", "structure"]);
/** Scoped 1.0 header metadata permitted for each parent block tag. */
const HEADER_METADATA_BY_TAG: Readonly<Record<string, ReadonlySet<string>>> = {
  component: new Set(["private"]),
  utility: new Set(["private"]),
  declaration: new Set(["private"]),
  modifier: new Set(["as", "interaction", "global", "deprecated", "replacement", "alias"]),
  part: new Set(["as"]),
  pseudo: new Set(["as"]),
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

/** Maps an authored tag-text range to its original source positions. */
export function authoredTagRange(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  start: number,
  end: number,
): Diagnostic["span"] {
  return sourceTextRange(tag.text, tag.span?.start, start, end);
}

/** Maps an offset in source-preserved text to its original source positions. */
export function sourceTextRange(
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
export function sinceFormatDiagnostic(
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
export function propertySubjectDiagnostics(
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
export function headerArgumentWithoutMetadata(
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

/** Reports a required structured subject omitted from a recognized tag header. */
export function malformedTagHeaderDiagnostic(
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
  const membershipError = membershipHeaderDiagnostic(
    tag,
    recordName,
    headerArgumentWithoutMetadata(tag),
  );
  if (membershipError) return membershipError;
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
export function hasMeaningfulProse(text: string): boolean {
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

/** Finds unseparated prose after a custom-property name. */
function missingPropertyDivider(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  if (tag.canonicalName !== "property") return undefined;
  const property = parseCssDocPropertyName(tag.argument);
  if (!property) return undefined;
  const tail = tag.argument.slice(property.authoredName.length).trim();
  return hasMeaningfulProse(tail)
    ? missingDividerDiagnostic(tag, recordName, argumentTokenRange(tag, tail))
    : undefined;
}

/** Finds unseparated prose after a record or annotation name. */
function missingRecordDivider(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  if (
    !tag.canonicalName ||
    !["component", "utility", "declaration", "annotation"].includes(tag.canonicalName)
  ) {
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
export function missingProseDividerDiagnostic(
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
  const proseRequired = ["remarks", "example", "annotation"].includes(tag.canonicalName);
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

/** Reports selector syntax that can't be parsed as a single CSS selector. */
function invalidSelectorDiagnostic(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  if (tag.canonicalName !== "selector") return undefined;
  if (tag.hasDivider) {
    return grammarDiagnostic(
      "malformed-tag-header",
      `Block tag "@${tag.name}" does not accept prose.`,
      recordName,
      tag.span,
      tag.canonicalName,
    );
  }
  const selector = headerArgumentWithoutMetadata(tag);
  if (!selector || validateSelectorMemberSubject(selector, "wrapper") !== "invalid") {
    return undefined;
  }
  return grammarDiagnostic(
    "invalid-surface-subject",
    `Invalid @selector subject ${JSON.stringify(selector)}.`,
    recordName,
    argumentTokenRange(tag, selector),
    tag.canonicalName,
  );
}

/** Returns the first body grammar failure, respecting malformed-header precedence. */
function primaryGrammarDiagnostic(tag: AuthoredTag, recordName: string): Diagnostic | undefined {
  const malformedHeader = malformedTagHeaderDiagnostic(tag, recordName);
  if (malformedHeader) return malformedHeader;
  const invalidSelector = invalidSelectorDiagnostic(tag, recordName);
  if (invalidSelector) return invalidSelector;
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
  if (tag.customBlockMetadata) return tag.customBlockMetadata.includes(metadata.tag);
  if (metadata.tag === "for" && !isForMetadataAllowed(tag)) {
    return false;
  }
  if (!pseudoAliasAllowed(tag, metadata)) return false;
  const builtIn = tag.canonicalName
    ? HEADER_METADATA_BY_TAG[tag.canonicalName]?.has(metadata.tag)
    : false;
  const configured = metadata.metadata?.parents.includes(tag.canonicalName ?? "") ?? false;
  return builtIn || configured;
}

/** Limits pseudo documentation aliases to part-qualified subjects. */
function pseudoAliasAllowed(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
): boolean {
  return (
    tag.canonicalName !== "pseudo" ||
    metadata.tag !== "as" ||
    Boolean(parsePartPseudoArg(headerArgumentWithoutMetadata(tag)))
  );
}

/** Limits `{@for}` to the two relationship remark kinds. */
function isForMetadataAllowed(tag: AuthoredTag): boolean {
  return (
    tag.canonicalName === "remarks" &&
    (tag.remarkKind === "deprecation" || tag.remarkKind === "alias")
  );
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

/** Reads the authored argument from either a closed or unfinished metadata tag. */
function metadataArgument(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
): string {
  return tag.headerText.slice(metadata.nameEnd, metadata.end - (metadata.closed ? 1 : 0)).trim();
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
    !["syntax", "initial", "inherits"].includes(metadata.tag)
  ) {
    return undefined;
  }
  const argument = metadataArgument(tag, metadata);
  const valid =
    metadata.tag === "inherits"
      ? ["", "true", "false"].includes(argument.toLowerCase())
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
export function invalidRequiredForArgument(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic | undefined {
  const argument = metadataArgument(tag, metadata);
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
    invalidRecordMetadataPlacement(tag, metadata, recordName) ??
    invalidBuiltInPropertyMetadataArgument(tag, metadata, recordName) ??
    invalidModifierMetadataArgument(tag, metadata, recordName) ??
    invalidIdentifierMetadataArgument(tag, metadata, recordName) ??
    invalidCustomMetadataArgument(tag, metadata, recordName)
  );
}

/** Requires record visibility metadata to follow the record name. */
function invalidRecordMetadataPlacement(
  tag: AuthoredTag,
  metadata: AuthoredTag["headerMetadata"][number],
  recordName: string,
): Diagnostic | undefined {
  if (!privateMetadataBeforeRecordName(tag, metadata)) return undefined;
  return grammarDiagnostic(
    "invalid-inline-tag",
    'Inline metadata "{@private}" must follow the record name.',
    recordName,
    authoredTagRange(tag, metadata.start, metadata.end),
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
  const argument = metadataArgument(tag, metadata);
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
  if (metadata.tag === "profile" && !metadata.closed) return undefined;
  const value = metadataArgument(tag, metadata);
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
  const value = metadataArgument(tag, metadata);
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
export function enabledAuthoredGrammarTag(tag: AuthoredTag): boolean {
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
  const argument = headerArgumentWithoutMetadata(tag);
  if (!argument && tag.headerMetadata.some(({ closed }) => !closed)) return undefined;
  const invalid = argument.split(",").find((item) => {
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
export function authoredGrammarDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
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
export function authoredTagSupportDiagnostics(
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

/** Retains the known authored tag on diagnostics created while visiting that tag. */
export function withAuthoredTag(diagnostics: Diagnostic[], tag: AuthoredTag): Diagnostic[] {
  if (!tag.canonicalName) return diagnostics;
  return diagnostics.map((diagnostic) => ({
    ...diagnostic,
    tag: diagnostic.tag ?? tag.canonicalName,
  }));
}
