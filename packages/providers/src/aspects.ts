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
  type CssDocProseLink,
  type ExampleFilter,
  type CssPropertyDeclared,
  type StructureNode,
  literalMarkdownText,
  parseAffectsHeader,
  parseReference,
  parseStructureRecordRef as parseBaseStructureRecordRef,
  selectExampleIndices,
  splitModifierArg,
  splitPartArg,
  structureSelectorOccurrences,
} from "@cssdoc/core";
import {
  markdownCodeRanges,
  sanitizeMarkdownLinks,
  unescapeInlineOpeners,
} from "@cssdoc/core/prose";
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
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceRenderContext,
  type InheritanceResolution,
  type RecordInfo,
  type SelectorMemberOccurrence,
  type SourceSpan,
  memberKey,
  formatModifierRelationship,
  linkedProseBody,
  mapProseReferences,
  markdownReference,
  normalizeSelectorMemberSubject,
  projectPublicModel,
  resolveNamedMemberReference,
  resolveContainerMemberReference,
  resolveEntryProseLinks,
  resolveMediaMemberReference,
  resolveInheritanceGraph,
  resolveRecordReference,
  resolveScopeMemberReference,
  resolveSelectorMemberReference,
  resolveSupportsMemberReference,
  resolveTargetedModifierRemarks,
  targetedModifierRemarkSpans,
  validateSelectorMemberSubject,
} from "@cssdoc/index";
import {
  type NamedRegExp,
  CSS_CLASS_ATTRIBUTE_SELECTOR,
  CSS_CLASS_REFERENCE,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  CSSDOC_FINAL_COMPOUND,
  CSSDOC_STRUCTURE_RECORD_KIND,
  LINE_ENDING as REGEX_LINE_ENDING,
  ALPHANUMERIC_EXTENDED,
  ASTERISK_CHAR,
  AT_CHAR,
  BACKTICK_CHAR,
  BRACE_CLOSE_CHAR,
  BRACE_OPEN_CHAR,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  CARET_CHAR,
  COLON_CHAR,
  COMMENT_END_TEXT,
  DOLLAR_CHAR,
  DOT_CHAR,
  DOT,
  FORWARD_SLASH_CHAR,
  GREATER_THAN_CHAR,
  LESS_THAN_CHAR,
  LINE_FEED_CHAR,
  MARKDOWN_BACKTICK_FENCE_LINE_PREFIX,
  MARKDOWN_BACKTICK_FENCE_TEXT,
  PAREN_CLOSE_CHAR,
  PAREN_OPEN_CHAR,
  UNDERSCORE_CHAR,
  WORD_BOUNDARY,
} from "@cssdoc/regex";
import { generate, parse, walk } from "css-tree";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { linkSyntax } from "./mdn.ts";
import { matchesSyntax } from "./syntax.ts";
import {
  HOVER_SECTION_KEYS,
  resolveRuleOptions,
  type Completion,
  type Diagnostic,
  type Hover,
  type HoverDetail,
  type HoverPresentation,
  type RuleOptions,
  type HoverSectionKey,
  type HoverSectionOrder,
  type HoverSections,
  type ResolvedNaming,
  type UsageOptions,
} from "./types.ts";

/** Render a `@property` syntax descriptor with each `<type>` linked to its MDN reference page. */
const linkedSyntax = (syntax: string): string => {
  const linked = linkSyntax(
    syntax,
    (type, url) =>
      `${BRACKET_OPEN_CHAR}${BACKTICK_CHAR}${LESS_THAN_CHAR}${type}${GREATER_THAN_CHAR}${BACKTICK_CHAR}${BRACKET_CLOSE_CHAR}${PAREN_OPEN_CHAR}${url}${PAREN_CLOSE_CHAR}`,
  );
  return linked === syntax ? `${BACKTICK_CHAR}${syntax}${BACKTICK_CHAR}` : linked; // no `<type>` to link → plain code span
};

/** Wraps text in a Markdown inline-code span. */
const codeSpan = (text: string): string => `${BACKTICK_CHAR}${text}${BACKTICK_CHAR}`;
/** Escapes authored HTML outside Markdown code spans and blocks. */
function escapeHoverProse(text: string): string {
  if (!text.includes(LESS_THAN_CHAR)) return text;
  let result = "";
  let cursor = 0;
  for (const range of markdownCodeRanges(text)) {
    result += text.slice(cursor, range.start).replaceAll(LESS_THAN_CHAR, "&lt;");
    result += text.slice(range.start, range.end);
    cursor = range.end;
  }
  return result + text.slice(cursor).replaceAll(LESS_THAN_CHAR, "&lt;");
}

/** Escapes an authored value inserted inside generated HTML. */
function escapeHoverHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Matches line endings when formatting hover prose. */
const LINE_ENDING: RegExp = new RegExp(REGEX_LINE_ENDING, "gu");
/** Escapes plain prose for Markdown hover while preserving line breaks. */
const plainHoverProse = (text: string): string =>
  literalMarkdownText(unescapeInlineOpeners(text, "plain")).replaceAll(
    LINE_ENDING,
    `  ${LINE_FEED_CHAR}`,
  );
/** Wraps a label in Markdown bold markers. */
const bold = (text: string): string =>
  `${ASTERISK_CHAR.repeat(2)}${text}${ASTERISK_CHAR.repeat(2)}`;
/** Formats a VS Code codicon reference. */
const codicon = (name: string): string =>
  `${DOLLAR_CHAR}${PAREN_OPEN_CHAR}${name}${PAREN_CLOSE_CHAR}`;
/** Formats an optional description after a separator. */
const dash = (d?: string): string => (d ? ` — ${escapeHoverProse(d)}` : "");
/** Marks an explicitly requested hover section with no content. */
const emptySection = `${UNDERSCORE_CHAR}—${UNDERSCORE_CHAR}`;
/** Recognizes class and ID selector prefixes. */
const SELECTOR_PREFIX: RegExp = /^[.#]/u;
/** Removes one leading class-selector dot. */
const stripDot = (name: string): string => (name.startsWith(DOT_CHAR) ? name.slice(1) : name);
/** Creates a diagnostic with warning severity. */
const warn = (d: Omit<Diagnostic, "severity">): Diagnostic => ({ ...d, severity: "warning" });
/** Builds an insertion edit for a missing documentation line. */
const scaffoldDocLine = (commentSpan: SourceSpan | undefined, line: string): Diagnostic["fix"] => {
  if (!commentSpan) return undefined;
  const column = Math.max(1, commentSpan.start.column);
  const indentation = " ".repeat(column - 1);
  const position = { line: commentSpan.end.line, column: 1 };
  return {
    edits: [
      {
        span: { start: position, end: position },
        text: `${indentation} ${ASTERISK_CHAR} ${line}\n`,
      },
    ],
  };
};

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

/** Recognizes custom-element tag names. */
const CUSTOM_ELEMENT: RegExp = /^[a-z][\d._a-z]*-[\d\-._a-z]+$/u;

/** A `*`-glob name (e.g. `-icon-*`) as a regex source over one class token (`*` → any `[\w-]` run). */
const globSource = (name: string): string =>
  name
    .split(ASTERISK_CHAR)
    .map((part) => RegExp.escape(part))
    .join(`${ALPHANUMERIC_EXTENDED.source}*`);
/** `class` attribute selectors, capturing the operator (`~`/`^`/`$`/`*`/`|`/none) and the value. */
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches class attribute selectors and their operator/value captures. */
const CLASS_ATTR = new RegExp(
  CSS_CLASS_ATTRIBUTE_SELECTOR,
  "gu",
) as typeof CSS_CLASS_ATTRIBUTE_SELECTOR;
/** Matches class references in selector text. */
const CLASS_REFERENCE = new RegExp(CSS_CLASS_REFERENCE, "gu") as typeof CSS_CLASS_REFERENCE;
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
export const selectorDefines = (selectorText: string, selector: string): boolean => {
  if (selector.startsWith(DOT_CHAR)) {
    const name = stripDot(selector); // e.g. `-icon-*` or `-foo`
    return (
      classSelectorDefines(selectorText, name) ||
      classAttributeDefines(selectorText, name) ||
      canonicalSelectorDefines(selectorText, selector)
    );
  }
  return canonicalSelectorDefines(selectorText, selector) || selectorText.includes(selector);
};

/** Selector node kinds that can be compared as authored `@part` subjects. */
const CANONICAL_PART_SELECTOR_TYPES = new Set([
  "AttributeSelector",
  "ClassSelector",
  "IdSelector",
  "PseudoClassSelector",
]);

/** Matches simple selector subjects by CSS identity, independent of escaping or formatting. */
function canonicalSelectorDefines(selectorText: string, subject: string): boolean {
  try {
    const subjectAst = parse(subject, { context: "selector" });
    const subjectNode = subjectAst.type === "Selector" ? subjectAst.children.first : undefined;
    const subjectType = subjectNode?.type;
    if (
      subjectAst.type !== "Selector" ||
      subjectAst.children.size !== 1 ||
      !CANONICAL_PART_SELECTOR_TYPES.has(subjectType ?? "")
    ) {
      return false;
    }
    const subjectKey = normalizeSelectorMemberSubject(subject, "part");
    if (subjectKey.status !== "valid") return false;

    const selectorAst = parse(selectorText, { context: "selectorList" });
    let found = false;
    walk(selectorAst, (node) => {
      if (node.type !== subjectType) return;
      const candidateKey = normalizeSelectorMemberSubject(generate(node), "part");
      if (candidateKey.status === "valid" && candidateKey.key === subjectKey.key) found = true;
    });
    return found;
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
}

/** Checks whether a selector defines a literal or globbed class token. */
function classSelectorDefines(selectorText: string, name: string): boolean {
  const CLASS: RegExp = new RegExp(
    `${DOT.source}${globSource(name)}(?!${ALPHANUMERIC_EXTENDED.source})`,
    "u",
  );
  return CLASS.exec(selectorText) !== null;
}

/** Checks class attribute selectors for a matching class name. */
function classAttributeDefines(selectorText: string, name: string): boolean {
  const wild = name.includes(ASTERISK_CHAR);
  const prefix = name.split(ASTERISK_CHAR)[0];
  const glob: RegExp = new RegExp(`^${globSource(name)}$`, "u");
  for (const match of selectorText.matchAll(CLASS_ATTR)) {
    if (classAttributeMatches(match, name, prefix, wild, glob)) return true;
  }
  return false;
}

/** Evaluates a parsed class attribute selector against a class name. */
function classAttributeMatches(
  match: RegExpMatchArray,
  name: string,
  prefix: string,
  wild: boolean,
  glob: RegExp,
): boolean {
  const operator = match[1];
  const value = match[2] ?? match[3] ?? match[4] ?? "";
  if (!value || operator === CARET_CHAR) return false;
  return classAttributeOperatorMatch(operator, value, name, prefix, wild) ?? glob.test(value);
}

/** Evaluates substring and suffix class attribute operators. */
function classAttributeOperatorMatch(
  operator: string | undefined,
  value: string,
  name: string,
  prefix: string,
  wild: boolean,
): boolean | undefined {
  if (operator === ASTERISK_CHAR) {
    return wild ? prefix.includes(value) || value.includes(prefix) : name.includes(value);
  }
  if (operator === DOLLAR_CHAR) {
    return wild ? value.endsWith(prefix) || prefix.endsWith(value) : name.endsWith(value);
  }
  return undefined;
}

/**
 * Match a class name against a `structureIgnore` pattern — a literal name or a simple glob where `*`
 * stands for any run of characters (e.g. `util-*`, `*--legacy`, `*`). Matched literally otherwise.
 */
const globMatch = (pattern: string, value: string): boolean => {
  if (!pattern.includes(ASTERISK_CHAR)) return pattern === value;
  const re: RegExp = new RegExp(
    `^${pattern
      .split(ASTERISK_CHAR)
      .map((part) => RegExp.escape(part))
      .join(".*")}$`,
    "u",
  );
  return re.test(value);
};

/** Reuses the shared typed structure-reference kind pattern. */
const STRUCTURE_REF_KIND: RegExp = CSSDOC_STRUCTURE_RECORD_KIND;
/** Parses a typed structure reference with a custom-media profile. */
const TYPED_CUSTOM_MEDIA =
  /^(?<kind>component|name|utility|declaration)\s+(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)(?:\s+(?<restricted>restricted))?$/u as NamedRegExp<
    LocalCaptureNames["aspects.TYPED_CUSTOM_MEDIA"]
  >;
/** Parses a shorthand structure reference with a custom-media profile. */
const SHORTHAND_CUSTOM_MEDIA =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)(?:\s+(?<restricted>restricted))?$/u as NamedRegExp<
    LocalCaptureNames["aspects.SHORTHAND_CUSTOM_MEDIA"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Reuses the shared final-compound selector pattern. */
const TERMINAL_COMPOUND: typeof CSSDOC_FINAL_COMPOUND = CSSDOC_FINAL_COMPOUND;

/** Stores the parsed identity and optional profile of a structure reference. */
type StructureRecordRef = { kind?: string; name: string; profile?: string; private?: boolean };

/** Holds sibling indexes and lookup data for record diagnostics. */
interface RecordModelContext {
  siblingIndex: CssDocIndex;
  referenceLookup: ReferenceLookup;
  inheritance: ReadonlyMap<RecordInfo, InheritanceResolution>;
  membership: {
    conflicts: "unresolved" | "prefer-child" | "prefer-unique-parent";
    reciprocity: "infer" | "require";
  };
  releaseStages: ReadonlySet<string>;
  naming?: ResolvedNaming;
  structureIgnore: readonly string[];
  sameKindCounts: Map<string, number>;
  nameKinds: Map<string, Set<string>>;
  siblingNameCounts: Map<string, number>;
  siblingNameKinds: Map<string, Set<string>>;
  siblingMemberClaims: Map<string, RecordInfo[]>;
  siblingByClassName: Map<string, Set<string>>;
  siblingClasses: Set<string>;
  siblingNames: Set<string>;
  disallowedKeyword: (value: string) => string | undefined;
}

/** Tracks known selectors, visited references, and diagnostics during structure checks. */
interface StructureValidationContext {
  info: RecordInfo;
  siblingNameKinds: Map<string, Set<string>>;
  siblingByClassName: Map<string, Set<string>>;
  siblingNames: Set<string>;
  structureIgnore: readonly string[];
  known: Set<string>;
  prefix: string;
  seen: Set<string>;
  seenRefs: Set<string>;
  out: Diagnostic[];
}

/** Adds a record kind to a name's kind set. */
function addKind(map: Map<string, Set<string>>, name: string, kind: string): void {
  const kinds = map.get(name) ?? new Set<string>();
  kinds.add(kind);
  map.set(name, kinds);
}

/** Resolves membership policy values for record model diagnostics. */
function resolvedMembership(options: RuleOptions | undefined): RecordModelContext["membership"] {
  return resolveRuleOptions(options).membership;
}

/** Builds cross-record lookup data for model diagnostics. */
function recordModelContext(
  index: CssDocIndex,
  naming: ResolvedNaming | undefined,
  structureIgnore: readonly string[],
  siblingIndex: CssDocIndex,
  options: RuleOptions | undefined,
  referenceLookup: ReferenceLookup | undefined,
): RecordModelContext {
  const sameKindCounts = new Map<string, number>();
  const nameKinds = new Map<string, Set<string>>();
  for (const info of index.records) {
    const key = `${info.entry.kind}:${info.entry.name}`;
    sameKindCounts.set(key, (sameKindCounts.get(key) ?? 0) + 1);
    addKind(nameKinds, info.entry.name, info.entry.kind);
  }
  const siblingNameCounts = new Map<string, number>();
  const siblingNameKinds = new Map<string, Set<string>>();
  const siblingMemberClaims = new Map<string, RecordInfo[]>();
  const siblingByClassName = new Map<string, Set<string>>();
  for (const info of siblingIndex.records) {
    siblingNameCounts.set(info.entry.name, (siblingNameCounts.get(info.entry.name) ?? 0) + 1);
    addKind(siblingNameKinds, info.entry.name, info.entry.kind);
    addKind(siblingByClassName, info.entry.className, info.entry.kind);
    for (const declaration of info.entry.memberDeclarations ?? []) {
      const claims = siblingMemberClaims.get(declaration.name) ?? [];
      claims.push(info);
      siblingMemberClaims.set(declaration.name, claims);
    }
  }
  const ruleOptions = resolveRuleOptions(options);
  const lookup = referenceLookup ?? {
    workspace: { complete: true, sources: [{ index: siblingIndex }] },
  };
  return {
    siblingIndex,
    referenceLookup: lookup,
    inheritance: resolveInheritanceGraph(lookup, index.records),
    membership: resolvedMembership(options),
    releaseStages: index.releaseStages,
    naming,
    structureIgnore,
    sameKindCounts,
    nameKinds,
    siblingNameCounts,
    siblingNameKinds,
    siblingMemberClaims,
    siblingByClassName,
    siblingClasses: new Set(siblingIndex.records.map((r) => stripDot(r.entry.className))),
    siblingNames: new Set(
      siblingIndex.records.flatMap((r) => (r.entry.kind === "component" ? [r.entry.name] : [])),
    ),
    disallowedKeyword: (value) => disallowedRecordKeyword(value, ruleOptions),
  };
}

/** Finds the first reset keyword disallowed by the active rule options. */
function disallowedRecordKeyword(
  value: string,
  options: ReturnType<typeof resolveRuleOptions>,
): string | undefined {
  const keywords =
    options.sealed.mode === "compat"
      ? ["unset", "initial"]
      : [
          "unset",
          "initial",
          "revert",
          "revert-layer",
          ...(options.values.allowInherit ? [] : ["inherit"]),
        ];
  return keywords.find((keyword) =>
    new RegExp(`${WORD_BOUNDARY.source}${keyword}${WORD_BOUNDARY.source}`, "u").test(value),
  );
}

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

/** Returns each structure variant as a validation root group. */
function structureGroups(info: RecordInfo): StructureNode[][] {
  return info.entry.structureVariants?.length
    ? info.entry.structureVariants.map((variant) => variant.nodes)
    : [info.entry.structure ?? []];
}

/** Extracts class names from a selector string. */
function structureClasses(selector: string): string[] {
  return [...selector.matchAll(CLASS_REFERENCE)].map((match) => match[1]);
}

/** Checks recursively whether a structure subtree contains a class. */
function structureHasClass(nodes: StructureNode[], className: string): boolean {
  return nodes.some(
    (node) =>
      structureClasses(node.selector).includes(className) ||
      structureHasClass(node.children, className) ||
      (node.variants ?? []).some((variant) => structureHasClass(variant.nodes, className)),
  );
}

/** Builds the class names recognized in a record structure. */
function structureKnownClasses(info: RecordInfo, context: RecordModelContext): Set<string> {
  const { entry } = info;
  const known = new Set<string>([
    stripDot(entry.className),
    ...context.siblingClasses,
    ...entry.parts.flatMap((part) => [
      stripDot(part.name),
      ...(part.selector ? structureClasses(part.selector) : []),
      ...(part.modifiers ?? []).map((modifier) => modifier.name),
    ]),
    ...[...info.authoredParts.values()].flatMap((selector) => structureClasses(selector)),
    ...entry.shadowParts.map((part) => stripDot(part.name)),
    ...entry.states.map((state) => state.name),
    ...entry.modifiers.map((modifier) => modifier.name),
    ...entry.slots.map((slot) => slot.name),
  ]);
  const selfClass = stripDot(entry.className);
  for (const roots of structureGroups(info)) {
    for (const root of roots) {
      if (!structureHasClass(root.children, selfClass)) continue;
      for (const className of structureClasses(root.selector)) known.add(className);
    }
  }
  return known;
}

/** Initializes state for validating one record's structure tree. */
function structureValidationContext(
  info: RecordInfo,
  context: RecordModelContext,
  out: Diagnostic[],
): StructureValidationContext {
  const own = stripDot(info.entry.className);
  const prefix =
    info.entry.name && own.endsWith(info.entry.name)
      ? own.slice(0, own.length - info.entry.name.length)
      : "";
  return {
    info,
    siblingNameKinds: context.siblingNameKinds,
    siblingByClassName: context.siblingByClassName,
    siblingNames: context.siblingNames,
    structureIgnore: context.structureIgnore,
    known: structureKnownClasses(info, context),
    prefix,
    seen: new Set<string>(),
    seenRefs: new Set<string>(),
    out,
  };
}

/** Creates a record-scoped structure diagnostic. */
function structureWarning(
  info: RecordInfo,
  rule: string,
  message: string,
  data?: Diagnostic["data"],
  tag?: string,
): Diagnostic {
  const tagSpan = tag
    ? info.authoredDocTags?.find((authoredTag) => authoredTag.canonicalName === tag)?.span
    : undefined;
  return warn({
    aspect: "record",
    rule,
    message,
    record: info.entry.name,
    span: tagSpan ?? info.span,
    ...(tag === undefined ? {} : { tag }),
    ...(data ? { data } : {}),
  });
}

/** Checks that a co-located selector names a known component unambiguously. */
function coLocatedDiagnostics(node: StructureNode, context: StructureValidationContext): void {
  if (!node.colocated) return;
  const key = `colocated:${node.colocated}`;
  if (context.seenRefs.has(key)) return;
  context.seenRefs.add(key);
  const kinds =
    context.siblingByClassName.get(node.colocated) ?? context.siblingNameKinds.get(node.colocated);
  const name = node.colocated.replace(SELECTOR_PREFIX, "");
  if (!kinds?.size) {
    context.out.push(
      structureWarning(
        context.info,
        "reference-not-found",
        `${AT_CHAR}structure co-locates "${node.colocated}" via :is(), but no documented record with selector "${node.colocated}" was found.`,
        undefined,
        "structure",
      ),
    );
    return;
  }
  if (!kinds.has("component")) {
    context.out.push(
      structureWarning(
        context.info,
        "reference-not-found",
        `${AT_CHAR}structure co-locates "${node.colocated}" via :is(), but "${node.colocated}" isn't documented as a component.`,
        undefined,
        "structure",
      ),
    );
    return;
  }
  if (kinds.size > 1) {
    context.out.push(
      structureWarning(
        context.info,
        "ambiguous-reference",
        `${AT_CHAR}structure :is() co-location "${node.colocated}" is ambiguous across kinds (${[...kinds].toSorted().join(", ")}); use a typed ref like ${AT_CHAR}component ${name}.`,
        undefined,
        "structure",
      ),
    );
  }
}

/** Checks that a typed structure reference resolves to a documented record. */
function recordReferenceDiagnostics(
  node: StructureNode,
  ref: StructureRecordRef,
  context: StructureValidationContext,
): void {
  const key = `${ref.kind ?? ASTERISK_CHAR}${COLON_CHAR}${ref.name}${COLON_CHAR}${ref.profile ?? ""}`;
  if (context.seenRefs.has(key)) return;
  context.seenRefs.add(key);
  const kinds = context.siblingNameKinds.get(ref.name);
  if (!kinds?.size) {
    context.out.push(
      structureWarning(
        context.info,
        "reference-not-found",
        `${AT_CHAR}structure references "${node.selector}", but no documented record named "${ref.name}" was found.`,
        undefined,
        "structure",
      ),
    );
    return;
  }
  if (ref.kind && !kinds.has(ref.kind)) {
    context.out.push(
      structureWarning(
        context.info,
        "reference-not-found",
        `${AT_CHAR}structure references "${node.selector}", but "${ref.name}" isn't documented as kind "${ref.kind}".`,
        undefined,
        "structure",
      ),
    );
    return;
  }
  if (!ref.kind && kinds.size > 1) {
    context.out.push(
      structureWarning(
        context.info,
        "ambiguous-reference",
        `${AT_CHAR}structure reference "${node.selector}" is ambiguous across kinds (${[...kinds].toSorted().join(", ")}); use a typed ref like ${AT_CHAR}component ${ref.name}.`,
        undefined,
        "structure",
      ),
    );
  }
}

/** Checks whether a structure class is known or explicitly ignored. */
function structureClassIsKnown(className: string, context: StructureValidationContext): boolean {
  const isSibling =
    context.prefix !== "" &&
    className.startsWith(context.prefix) &&
    context.siblingNames.has(className.slice(context.prefix.length));
  return (
    context.seen.has(className) ||
    context.known.has(className) ||
    isSibling ||
    context.structureIgnore.some((pattern) => globMatch(pattern, className))
  );
}

/** Reports class selectors absent from the record and its documented members. */
function structureClassDiagnostics(node: StructureNode, context: StructureValidationContext): void {
  for (const match of node.selector.matchAll(CLASS_REFERENCE)) {
    const className = match[1];
    if (structureClassIsKnown(className, context)) continue;
    context.seen.add(className);
    context.out.push(
      structureWarning(
        context.info,
        "structure-unknown-selector",
        `${AT_CHAR}structure references "${DOT_CHAR}${className}", which isn't the component class or a documented member (add it, or list it under ruleOptions.structureIgnore).`,
        { maskedName: className },
        "structure",
      ),
    );
  }
}

/** Recursively validates structure nodes, references, and variants. */
function walkStructure(nodes: StructureNode[], context: StructureValidationContext): void {
  for (const node of nodes) {
    coLocatedDiagnostics(node, context);
    const ref = parseStructureRecordRef(node.selector);
    if (ref) {
      recordReferenceDiagnostics(node, ref, context);
      walkStructure(node.children, context);
      continue;
    }
    structureClassDiagnostics(node, context);
    walkStructure(node.children, context);
    for (const variant of node.variants ?? []) walkStructure(variant.nodes, context);
  }
}

/** Validates all structure variants for one record. */
function structureDiagnostics(
  info: RecordInfo,
  context: RecordModelContext,
  out: Diagnostic[],
): void {
  if (!info.entry.structure?.length && !info.entry.structureVariants?.length) return;
  const validation = structureValidationContext(info, context, out);
  for (const roots of structureGroups(info)) walkStructure(roots, validation);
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

/** Applies the modifier convention only to bare selector subjects. */
function modifierTargetSelector(index: CssDocIndex, target: string): string {
  return [".", "[", "#", ":"].some((prefix) => target.startsWith(prefix))
    ? target
    : index.matcher.selectorFor(target);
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

/** Parses custom-media and shorthand structure record references. */
function parseStructureRecordRef(selector: string): StructureRecordRef | undefined {
  const base = parseBaseStructureRecordRef(selector);
  if (base) return base;
  if (!selector.startsWith(AT_CHAR)) return undefined;
  const raw = selector.slice(1).trim();
  if (!raw) return undefined;

  const typedCustomMedia = TYPED_CUSTOM_MEDIA.exec(raw);
  if (typedCustomMedia?.groups.kind && typedCustomMedia.groups.identifier) {
    return {
      kind: typedCustomMedia.groups.kind === "name" ? "component" : typedCustomMedia.groups.kind,
      name: typedCustomMedia.groups.identifier,
      profile: typedCustomMedia.groups.profile,
      private: Boolean(typedCustomMedia.groups.restricted),
    };
  }

  const shorthandCustomMedia = SHORTHAND_CUSTOM_MEDIA.exec(raw);
  if (shorthandCustomMedia?.groups.identifier) {
    if (STRUCTURE_REF_KIND.test(shorthandCustomMedia.groups.identifier)) return undefined;
    return {
      name: shorthandCustomMedia.groups.identifier,
      profile: shorthandCustomMedia.groups.profile,
      private: Boolean(shorthandCustomMedia.groups.restricted),
    };
  }

  return undefined;
}

/**
 * Whether a `@structure` tree references a class (a plain `.class` selector, a comma-list alternative,
 * or `:is()` co-location) or a record name (an `@component <name>` at-rule ref) anywhere in the tree.
 * Used to check that a `private` `@memberOf` member is actually contained in its declared parent's own
 * structure — the two facts should agree.
 */
function structureReferences(
  nodes: readonly StructureNode[],
  className: string,
  recordName: string,
): boolean {
  return nodes.some((node) => {
    if ([...node.selector.matchAll(CLASS_REFERENCE)].some((m) => m[1] === className)) return true;
    if (node.colocated && node.colocated.replace(SELECTOR_PREFIX, "") === className) return true;
    const ref = parseStructureRecordRef(node.selector);
    if (ref && ref.name === recordName) return true;
    if ((node.variants ?? []).some((v) => structureReferences(v.nodes, className, recordName))) {
      return true;
    }
    return structureReferences(node.children, className, recordName);
  });
}

/** Checks a parent's structure for a child's selector or record reference. */
function parentStructureReferences(parent: RecordInfo, member: RecordInfo): boolean {
  const roots = parent.entry.structureVariants?.length
    ? parent.entry.structureVariants.flatMap((variant) => variant.nodes)
    : (parent.entry.structure ?? []);
  return structureReferences(roots, stripDot(member.entry.className), member.entry.name);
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

/**
 * Serialize an authored `@structure` tree back to nested CSS for a syntax-highlighted hover block. Leaf
 * selectors are left bare (no `{}`) — VS Code's CSS grammar still colours them, and it reads like the
 * authored `@structure` declaration; only nesting keeps braces. A node's authored prose (`@wrapper`)
 * trails its selector as a CSS comment.
 */
const renderStructureTree = (nodes: StructureNode[], depth = 0): string[] =>
  nodes.flatMap((n) => {
    const pad = "  ".repeat(depth);
    if (n.variants !== undefined) {
      // A nested `@variant` group re-serializes as the same blocks it was authored with.
      return n.variants.flatMap((v) => [
        `${pad}${AT_CHAR}variant${v.name ? ` ${v.name}` : ""} ${BRACE_OPEN_CHAR}`,
        ...renderStructureTree(v.nodes, depth + 1),
        `${pad}${BRACE_CLOSE_CHAR}`,
      ]);
    }
    const note = n.description
      ? ` ${FORWARD_SLASH_CHAR}${ASTERISK_CHAR} ${n.description} ${COMMENT_END_TEXT}`
      : "";
    const colocSuffix = n.colocated
      ? `${COLON_CHAR}is${PAREN_OPEN_CHAR}${n.colocated}${PAREN_CLOSE_CHAR}`
      : "";
    const label = `${n.selector}${colocSuffix}`;
    return n.children.length > 0
      ? [
          `${pad}${label} ${BRACE_OPEN_CHAR}${note}`,
          ...renderStructureTree(n.children, depth + 1),
          `${pad}${BRACE_CLOSE_CHAR}`,
        ]
      : [`${pad}${label}${note}`];
  });

/** Aliases the indexed model entry used to render record hovers. */
type RecordHoverEntry = RecordInfo["entry"];
/** Describes whether a hover section renders content, an empty marker, or nothing. */
type HoverSectionMode = "content" | "empty" | "skip";

/** Project-aware reference destinations and visibility for record hovers. */
export interface HoverReferenceContext extends ReferenceRenderContext {
  /** Resolve each inherited prose body in its author's original scope. */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** Show private project content when viewing an author's own records. */
  view?: "author" | "public";
  /** Select the view of each record when an index contains project and provider records. */
  viewForEntry?: (entry: RecordHoverEntry) => "author" | "public";
}

/** Default Markdown destinations for records in the current workspace. */
const DEFAULT_HOVER_REFERENCES: HoverReferenceContext = { baseHref: "/", extension: ".md" };

/** Applies the selected record's view to documentation rendering. */
function referencesForEntry(
  references: HoverReferenceContext,
  entry: RecordHoverEntry | undefined,
): HoverReferenceContext {
  return {
    ...references,
    view: (entry && references.viewForEntry?.(entry)) ?? references.view,
  };
}

/** Selects an authoring or public view before rendering editor documentation. */
function editorViewEntry(
  original: RecordHoverEntry,
  index: CssDocIndex,
  references: HoverReferenceContext,
): RecordHoverEntry | undefined {
  const view = references.viewForEntry?.(original) ?? references.view;
  const lookupFor =
    references.lookupFor ??
    (() => ({
      workspace: { complete: true, sources: [{ index }] },
      providers: references.providers,
    }));
  return view === "author"
    ? resolveEntryProseLinks(original, lookupFor).entry
    : projectPublicModel([original], {
        lookupFor,
        literalText: (text) => literalMarkdownText(text),
      }).at(0);
}

/** Stores presentation settings and section fragments for a record hover. */
interface RecordHoverContext {
  presentation: HoverPresentation;
  detail: HoverDetail;
  sections?: HoverSections;
  fragments: Partial<Record<HoverSectionKey, string[]>>;
  icon: (name: string) => string;
  warnHtml: (label: string) => string;
  styled: (text: string, kind: "class" | "field" | "variable" | "method") => string;
  selectorFor: (name: string) => string;
  references: HoverReferenceContext;
  author: boolean;
}

/** Creates render helpers and section storage for one hover presentation. */
function recordHoverContext(
  index: CssDocIndex,
  detail: HoverDetail,
  sections: HoverSections | undefined,
  presentation: HoverPresentation,
  references: HoverReferenceContext,
): RecordHoverContext {
  return {
    presentation,
    detail,
    sections,
    fragments: {},
    icon: (name) => (presentation === "vscode" ? `${codicon(name)} ` : ""),
    warnHtml: (label) =>
      presentation === "vscode"
        ? `${LESS_THAN_CHAR}span style="color:var(--vscode-editorWarning-foreground);"${GREATER_THAN_CHAR}${label}${LESS_THAN_CHAR}${FORWARD_SLASH_CHAR}span${GREATER_THAN_CHAR}`
        : bold(label),
    styled: (text, kind) =>
      presentation === "vscode"
        ? `${LESS_THAN_CHAR}code style="color:var(--vscode-symbolIcon-${kind}Foreground);"${GREATER_THAN_CHAR}${escapeHoverHtml(text)}${LESS_THAN_CHAR}${FORWARD_SLASH_CHAR}code${GREATER_THAN_CHAR}`
        : codeSpan(text),
    selectorFor: (name) => index.matcher.selectorFor(name),
    references,
    author: references.view === "author",
  };
}

/** Selects how a hover section behaves for the configured detail level. */
function hoverSectionMode(
  context: RecordHoverContext,
  key: HoverSectionKey,
  has: boolean,
): HoverSectionMode {
  const mode = context.detail === "custom" ? (context.sections?.[key] ?? "auto") : "auto";
  if (mode === "off") return "skip";
  if (has) return "content";
  return mode === "on" ? "empty" : "skip";
}

/** Adds a prose fragment when its hover section is enabled. */
function setHoverProse(
  context: RecordHoverContext,
  key: HoverSectionKey,
  prefix: string,
  text?: string,
): void {
  const mode = hoverSectionMode(context, key, Boolean(text?.trim()));
  if (mode === "skip") return;
  context.fragments[key] = [
    "",
    `${prefix}${mode === "content" && text !== undefined ? escapeHoverProse(text) : emptySection}`,
  ];
}

/** Adds a list fragment when its hover section is enabled. */
function setHoverList(
  context: RecordHoverContext,
  key: HoverSectionKey,
  iconName: string,
  label: string,
  rows: string[],
): void {
  const mode = hoverSectionMode(context, key, rows.length > 0);
  if (mode === "skip") return;
  const icon = context.presentation === "vscode" ? `${codicon(iconName)} ` : "";
  context.fragments[key] = [
    "",
    bold(`${icon}${label}`),
    ...(mode === "content" ? rows : [emptySection]),
  ];
}

/** Formats the record's deprecation notice for the selected presentation. */
function recordHoverDeprecated(
  entry: RecordHoverEntry,
  context: RecordHoverContext,
): string | undefined {
  if (!entry.deprecated) return undefined;
  return `${context.icon("warning")}${context.warnHtml("Deprecated")} — ${escapeHoverProse(entry.deprecated)}`;
}

/** Builds the record heading and its release metadata. */
function recordHoverHeading(entry: RecordHoverEntry, context: RecordHoverContext): string[] {
  const head = [
    `${context.icon("symbol-class")}${context.styled(entry.className, "class")}`,
    entry.kind,
  ];
  if (entry.releaseStage) head.push(escapeHoverProse(entry.releaseStage));
  if (entry.since) head.push(`since ${escapeHoverProse(entry.since)}`);
  if (entry.visibility === "internal" && context.author) head.push("Internal");
  return [head.join(" · ")];
}

/** Formats a non-empty count for the hover summary. */
function hoverFacet(label: string, count: number): string | undefined {
  return count > 0 ? `${count} ${label}` : undefined;
}

/** Collects counts for the record's non-empty hover facets. */
function recordHoverFacets(entry: RecordHoverEntry): string[] {
  return [
    hoverFacet("modifiers", entry.modifiers.length),
    hoverFacet("parts", entry.parts.length),
    hoverFacet("shadow parts", entry.shadowParts.length),
    hoverFacet("pseudo-elements", entry.pseudoElements.length),
    hoverFacet("states", entry.states.length),
    hoverFacet("custom properties", entry.cssPropertiesDeclared.length),
    hoverFacet("functions", entry.functions.length),
    hoverFacet("conditions", entry.conditions.length),
  ].filter((facet): facet is string => facet !== undefined);
}

/** Applies the effective prose mode to a record-header summary. */
function recordSummary(
  entry: RecordHoverEntry,
  references: HoverReferenceContext,
): string | undefined {
  if (!entry.summary) return entry.summary;
  const body = entry.prose?.find((item) => item.field === "summary");
  const text = body?.links?.length
    ? hoverLinkedProse(body, references)
    : formatHoverSummary(entry.summary, body?.mode);
  return body?.private && references.view === "author" ? privateHoverLabel(text) : text;
}

/** Applies a summary's prose mode when it has no structured links. */
function formatHoverSummary(text: string, mode: "plain" | "markdown" | undefined): string {
  if (mode === "plain") return plainHoverProse(text);
  if (mode === "markdown") return unescapeInlineOpeners(text, "markdown");
  return text;
}

/** Renders source-mapped references using the hover's destination context. */
function hoverLinkedProse(
  body: { text: string; mode: "plain" | "markdown"; links?: readonly CssDocProseLink[] },
  references: HoverReferenceContext,
): string {
  return mapProseReferences(
    body.text,
    body.links ?? [],
    body.mode === "plain" ? plainHoverProse : (text) => unescapeInlineOpeners(text, "markdown"),
    (link) => markdownReference(link, references),
  );
}

/** Renders a projected member description using its source links and privacy marker. */
function hoverDescription(
  entry: RecordHoverEntry,
  text: string,
  references: HoverReferenceContext,
): string {
  const body = linkedProseBody(entry, text);
  const rendered = escapeHoverProse(body ? hoverLinkedProse(body, references) : text);
  const isPrivate =
    references.view === "author" &&
    entry.prose?.some((item) => item.text === text && item.private) === true;
  return isPrivate ? privateHoverLabel(rendered) : rendered;
}

/** Builds the compact record hover from its summary and facet counts. */
function compactRecordHover(
  entry: RecordHoverEntry,
  lines: string[],
  deprecatedLine: string | undefined,
  references: ReferenceRenderContext,
): Hover {
  const summary = recordSummary(entry, references);
  if (summary) lines.push("", escapeHoverProse(summary));
  if (deprecatedLine) lines.push("", deprecatedLine);
  const facets = recordHoverFacets(entry);
  if (facets.length > 0) lines.push("", facets.join(" · "));
  return { contents: sanitizeMarkdownLinks(lines.join("\n")) };
}

/** Applies the selected prose mode and links to each public record remark. */
function recordRemarks(
  entry: RecordHoverEntry,
  references: ReferenceRenderContext,
): string | undefined {
  const targeted = resolveTargetedModifierRemarks(entry);
  const spans = targetedModifierRemarkSpans(targeted.byModifier);
  const bodies =
    entry.prose?.filter(
      (item) =>
        item.tag === "remarks" &&
        item.remarkKind !== "see" &&
        item.remarkKind !== "a11y" &&
        !item.private &&
        item.enabled !== false &&
        !spans.has(`${item.span.start}:${item.span.end}`),
    ) ?? [];
  if (bodies.length > 0) {
    return bodies.map((body) => hoverLinkedProse(body, references)).join("\n\n");
  }
  return targeted.omitRecordRemarks || entry.prose?.some((item) => item.tag === "remarks")
    ? undefined
    : entry.remarks;
}

/** Returns the public bodies of one remark kind for its dedicated hover section. */
function hoverRemarkKind(
  entry: RecordHoverEntry,
  kind: string,
  references: HoverReferenceContext,
): string[] {
  return (entry.prose ?? [])
    .filter(
      (body) =>
        body.tag === "remarks" &&
        body.remarkKind === kind &&
        !body.private &&
        body.enabled !== false,
    )
    .map((body) => hoverLinkedProse(body, references));
}

/** Adds summary, deprecation, remarks, and accessibility fragments. */
function addRecordHoverProse(
  entry: RecordHoverEntry,
  context: RecordHoverContext,
  deprecatedLine: string | undefined,
): void {
  setHoverProse(context, "summary", "", recordSummary(entry, context.references));
  const deprecatedMode = hoverSectionMode(context, "deprecated", Boolean(entry.deprecated));
  if (deprecatedMode !== "skip") {
    context.fragments.deprecated = [
      "",
      deprecatedMode === "content"
        ? deprecatedLine!
        : `${context.icon("warning")}${context.warnHtml("Deprecated")}`,
    ];
  }
  setHoverProse(context, "remarks", "", recordRemarks(entry, context.references));
  if (context.author) addPrivateRemarks(entry, context);
  setHoverProse(
    context,
    "accessibility",
    context.icon("accessibility"),
    [
      ...(entry.accessibility ? [entry.accessibility] : []),
      ...hoverRemarkKind(entry, "a11y", context.references),
    ].join("\n\n"),
  );
}

/** Labels private authoring guidance that won't appear in published output. */
function privateHoverLabel(text: string): string {
  return `**Private, not published** — ${text}`;
}

/** Adds private remarks and to-dos to the author's record card. */
function addPrivateRemarks(entry: RecordHoverEntry, context: RecordHoverContext): void {
  const bodies = entry.prose?.filter((body) => body.tag === "remarks" && body.private) ?? [];
  const annotations = entry.annotations.filter((item) => item.private);
  if (
    hoverSectionMode(context, "remarks", bodies.length > 0 || annotations.length > 0) === "skip"
  ) {
    return;
  }
  const fragments = context.fragments.remarks ?? [];
  for (const body of bodies) {
    fragments.push(
      "",
      privateHoverLabel(escapeHoverProse(hoverLinkedProse(body, context.references))),
    );
  }
  for (const annotation of annotations) {
    fragments.push(
      "",
      privateHoverLabel(
        `${codeSpan(String(annotation.ref))} — ${escapeHoverProse(annotation.text)}`,
      ),
    );
  }
  if (bodies.length > 0 || annotations.length > 0) context.fragments.remarks = fragments;
}

/** Formats one modifier row, including deprecation details. */
function modifierHoverRow(
  modifier: RecordHoverEntry["modifiers"][number],
  entry: RecordHoverEntry,
  context: RecordHoverContext,
): string {
  const selector = context.styled(context.selectorFor(modifier.name), "field");
  if (!modifier.deprecated) {
    return `- ${selector}${hoverDescriptionDash(entry, modifier.description, context)}`;
  }
  const replacement = formatModifierRelationship(
    modifier.deprecated,
    (canonical) => context.selectorFor(canonical),
    (target) => ` → ${context.styled(target, "field")}`,
    dash,
  );
  return `- ${selector} — ${context.warnHtml("deprecated")}${replacement}`;
}

/** Formats one custom or native state row. */
function stateHoverRow(
  state: RecordHoverEntry["states"][number],
  entry: RecordHoverEntry,
  context: RecordHoverContext,
): string {
  const name =
    state.kind === "custom"
      ? `${COLON_CHAR}state${PAREN_OPEN_CHAR}${state.name}${PAREN_CLOSE_CHAR}`
      : `${COLON_CHAR}${state.name}`;
  return `- ${context.styled(name, "variable")}${hoverDescriptionDash(entry, state.description, context)}`;
}

/** Formats one custom-property row with its registered initial and documentation default values. */
function customPropertyHoverRow(
  property: RecordHoverEntry["cssPropertiesDeclared"][number],
  entry: RecordHoverEntry,
  context: RecordHoverContext,
): string {
  const syntax = property.syntax ? `: ${linkedSyntax(property.syntax)}` : "";
  const initialValue =
    property.initialValue === undefined ? "" : ` (initial ${codeSpan(property.initialValue)})`;
  const defaultValue =
    property.defaultValue === undefined || property.defaultValue === property.initialValue
      ? ""
      : ` (default ${codeSpan(property.defaultValue)})`;
  return `- ${context.styled(property.name, "variable")}${syntax}${initialValue}${defaultValue}${hoverDescriptionDash(entry, property.description, context)}`;
}

/** Renders a projected member description in a hover list. */
function hoverDescriptionDash(
  entry: RecordHoverEntry,
  description: string | undefined,
  context: RecordHoverContext,
): string {
  return description ? ` — ${hoverDescription(entry, description, context.references)}` : "";
}

/** Adds modifier, part, state, and property lists to the hover. */
function addRecordHoverListsFirst(entry: RecordHoverEntry, context: RecordHoverContext): void {
  setHoverList(
    context,
    "modifiers",
    "symbol-property",
    "Modifiers",
    entry.modifiers.map((item) => modifierHoverRow(item, entry, context)),
  );
  setHoverList(
    context,
    "parts",
    "symbol-field",
    "Parts",
    entry.parts.map(
      (item) =>
        `- ${context.styled(`${DOT_CHAR}${item.name}`, "field")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "shadowParts",
    "symbol-namespace",
    "Shadow parts",
    entry.shadowParts.map(
      (item) =>
        `- ${context.styled(`${COLON_CHAR}${COLON_CHAR}part${PAREN_OPEN_CHAR}${item.name}${PAREN_CLOSE_CHAR}`, "field")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "pseudoElements",
    "symbol-misc",
    "Pseudo-elements",
    entry.pseudoElements.map(
      (item) =>
        `- ${context.styled(`${COLON_CHAR}${COLON_CHAR}${item.name}`, "field")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "states",
    "symbol-event",
    "States",
    entry.states.map((item) => stateHoverRow(item, entry, context)),
  );
  setHoverList(
    context,
    "customProperties",
    "symbol-variable",
    "Custom properties",
    entry.cssPropertiesDeclared.map((property) => customPropertyHoverRow(property, entry, context)),
  );
}

/** Adds function, slot, animation, layer, condition, and reference lists. */
function addRecordHoverListsSecond(entry: RecordHoverEntry, context: RecordHoverContext): void {
  setHoverList(
    context,
    "functions",
    "symbol-method",
    "Functions",
    entry.functions.map(
      (item) =>
        `- ${context.styled(`${item.name}${PAREN_OPEN_CHAR}${PAREN_CLOSE_CHAR}`, "method")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "slots",
    "symbol-parameter",
    "Slots",
    entry.slots.map(
      (item) =>
        `- ${context.styled(item.name, "field")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "animations",
    "play",
    "Animations",
    entry.animations.map(
      (item) =>
        `- ${context.styled(item.name, "method")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "layers",
    "layers",
    "Layers",
    entry.layers.map(
      (item) =>
        `- ${context.styled(item.name, "class")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "conditions",
    "filter",
    "Conditions",
    entry.conditions.map(
      (item) =>
        `- ${codeSpan(`${AT_CHAR}${item.type} ${item.query}`)}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
}

/** Adds related links and private tasks to the record hover. */
function addRecordHoverReferences(entry: RecordHoverEntry, context: RecordHoverContext): void {
  setHoverList(context, "see", "references", "See also", [
    ...entry.see.map((item) => `- ${escapeHoverProse(item.text)}`),
    ...hoverRemarkKind(entry, "see", context.references).map(
      (text) => `- ${escapeHoverProse(text)}`,
    ),
  ]);
  setHoverList(
    context,
    "todos",
    "checklist",
    "To do",
    entry.todos.map((item) => `- ${privateHoverLabel(escapeHoverProse(item))}`),
  );
}

/** Renders the record structure section and its variants. */
function recordStructureFragment(entry: RecordHoverEntry, context: RecordHoverContext): string[] {
  const mode = hoverSectionMode(
    context,
    "structure",
    Boolean(entry.structure?.length || entry.structureVariants?.length),
  );
  if (mode === "skip") return [];
  const fragment = ["", bold(`${context.icon("list-tree")}Structure`)];
  if (mode === "empty") {
    fragment.push("", emptySection);
    return fragment;
  }
  if (entry.structureDescription) {
    fragment.push("", hoverDescription(entry, entry.structureDescription, context.references));
  }
  if (entry.structureVariants?.length) {
    fragment.push("", `${MARKDOWN_BACKTICK_FENCE_TEXT}css`);
    entry.structureVariants.forEach((variant, index) => {
      if (index > 0) fragment.push("");
      fragment.push(
        `${FORWARD_SLASH_CHAR}${ASTERISK_CHAR} Variant: ${variant.name ?? `Variant ${index + 1}`} ${COMMENT_END_TEXT}`,
        ...renderStructureTree(variant.nodes),
      );
    });
    fragment.push(MARKDOWN_BACKTICK_FENCE_TEXT);
    return escapeHoverProse(fragment.join("\n")).split("\n");
  }
  fragment.push(
    "",
    `${MARKDOWN_BACKTICK_FENCE_TEXT}css`,
    ...renderStructureTree(entry.structure ?? []),
    MARKDOWN_BACKTICK_FENCE_TEXT,
  );
  return escapeHoverProse(fragment.join("\n")).split("\n");
}

/** Formats an example according to its prose mode and inferred language. */
function formatRecordExample(text: string, mode: string | undefined): string {
  if (mode === "plain") return plainHoverProse(text);
  if (mode === "markdown") return unescapeInlineOpeners(text, "markdown");
  const example = text.trim();
  if (MARKDOWN_BACKTICK_FENCE_LINE_PREFIX.exec(example) !== null) return example;
  const language = example.includes(LESS_THAN_CHAR) ? "html" : "css";
  return `${MARKDOWN_BACKTICK_FENCE_TEXT}${language}\n${example}\n${MARKDOWN_BACKTICK_FENCE_TEXT}`;
}

/** Renders the selected examples section for a record hover. */
function recordExamplesFragment(
  entry: RecordHoverEntry,
  context: RecordHoverContext,
  filter: ExampleFilter | null | undefined,
): string[] {
  const examples = selectExampleIndices(entry, filter, context.author);
  const mode = hoverSectionMode(context, "examples", examples.length > 0);
  if (mode === "skip") return [];
  const fragment = ["", bold(`${context.icon("book")}Example${examples.length > 1 ? "s" : ""}`)];
  if (mode === "empty") {
    fragment.push("", emptySection);
    return fragment;
  }
  for (const exampleIndex of examples) {
    const example = entry.examples[exampleIndex];
    const text = example.prose?.links?.length
      ? hoverLinkedProse(example.prose, context.references)
      : formatRecordExample(example.text, example.prose?.mode);
    const formatted = escapeHoverProse(text);
    fragment.push(
      "",
      example.private || example.prose?.private ? privateHoverLabel(formatted) : formatted,
    );
  }
  return fragment;
}

/** Renders a record hover in compact or configurable section mode. */
function renderRecordHover(
  base: string,
  index: CssDocIndex,
  detail: HoverDetail,
  sections: HoverSections | undefined,
  sectionOrder: HoverSectionOrder | undefined,
  exampleFilter: ExampleFilter | null | undefined,
  presentation: HoverPresentation,
  references: HoverReferenceContext,
): Hover | undefined {
  const original = index.componentForClass(base);
  if (!original) return undefined;
  const entry = editorViewEntry(original, index, references);
  if (!entry) return undefined;
  const ownerReferences = referencesForEntry(references, original);
  const context = recordHoverContext(index, detail, sections, presentation, ownerReferences);
  const lines = recordHoverHeading(entry, context);
  const deprecatedLine = recordHoverDeprecated(entry, context);
  if (detail === "compact") {
    return compactRecordHover(entry, lines, deprecatedLine, ownerReferences);
  }

  addRecordHoverProse(entry, context, deprecatedLine);
  addRecordHoverListsFirst(entry, context);
  addRecordHoverListsSecond(entry, context);
  addRecordHoverReferences(entry, context);
  const structure = recordStructureFragment(entry, context);
  if (structure.length > 0) context.fragments.structure = structure;
  const examples = recordExamplesFragment(entry, context, exampleFilter);
  if (examples.length > 0) context.fragments.examples = examples;
  const order = sectionOrder?.length ? sectionOrder : HOVER_SECTION_KEYS;
  for (const key of order) {
    const fragment = context.fragments[key];
    if (fragment) lines.push(...fragment);
  }
  return { contents: sanitizeMarkdownLinks(lines.join("\n")) };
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
    const atRuleLookup = atRuleSurfaceLookup(index);
    const pseudoElementReferenceLookup = pseudoElementLookup(index);
    const stateLookup = stateSurfaceLookup(index);
    const out: Diagnostic[] = [];
    for (const info of index.records) {
      const recordDiagnostics = [
        ...duplicateRecordDiagnostics(info, context),
        ...annotationRefDiagnostics(info),
        ...propertyValueDiagnostics(info),
        ...sealedValueDiagnostics(info, context),
        ...recordMetadataDiagnostics(info, context),
        ...documentationInheritanceDiagnostics(info, context),
        ...authoredSurfaceDiagnostics(
          info,
          pseudoElementReferenceLookup,
          authoredPseudoElementDiagnostic,
        ),
        ...undocumentedPseudoElementDiagnostics(info),
        ...authoredSurfaceDiagnostics(info, stateLookup, authoredStateDiagnostic),
        ...undocumentedStateDiagnostics(info),
        ...authoredSurfaceDiagnostics(info, atRuleLookup, authoredAtRuleSurfaceDiagnostic),
        ...undocumentedAtRuleSurfaceDiagnostics(info),
        ...undocumentedCssPropertyDiagnostics(info),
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

/** Reports a modifier without a description or documented family coverage. */
function undocumentedModifierDiagnostic(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  selector: string,
  index: CssDocIndex,
): Diagnostic[] {
  if (modifier.description?.trim() || modifier.deprecated || modifier.alias) return [];
  const coveredByFamily =
    !modifier.pattern &&
    info.entry.modifiers.some(
      (family) =>
        family.pattern &&
        family.name !== modifier.name &&
        (family.description?.trim().length ?? 0) > 0 &&
        index.matcher.matchesModifier(family.name, modifier.name),
    );
  if (coveredByFamily) return [];
  return [
    warn({
      aspect: "modifier",
      rule: "undocumented-surface",
      tag: "modifier",
      message: `Modifier "${selector}" of "${info.entry.name}" has no ${AT_CHAR}modifier description.`,
      record: info.entry.name,
      span:
        info.memberSpans.get(memberKey("modifier", modifier.name)) ??
        info.authoredModifierLines.get(modifier.name) ??
        info.span,
      fix: scaffoldDocLine(info.span, `${AT_CHAR}modifier ${modifier.name} — TODO.`),
    }),
  ];
}

/** Reports aliases that do not specify a canonical target. */
function modifierAliasDiagnostics(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  selector: string,
): Diagnostic[] {
  if (!modifier.alias || modifier.alias.canonical) return [];
  return [
    warn({
      aspect: "modifier",
      rule: "alias-requires-canonical",
      message: `Aliased modifier "${selector}" of "${info.entry.name}" needs a canonical target in ${BRACE_OPEN_CHAR}${AT_CHAR}alias …${BRACE_CLOSE_CHAR}.`,
      record: info.entry.name,
      span: modifierSpan(info, modifier.name),
    }),
  ];
}

/** Resolves a selector to one AST-backed modifier on the current record. */
export function resolveAstBackedModifier(
  index: CssDocIndex,
  info: RecordInfo,
  subject: string,
):
  | { status: "resolved"; modifier: RecordInfo["entry"]["modifiers"][number] }
  | { status: "invalid-subject" }
  | { status: "unavailable" }
  | { status: "missing" }
  | { status: "ambiguous" } {
  const subjectKey = normalizeSelectorMemberSubject(subject, "modifier");
  if (subjectKey.status === "invalid") return { status: "invalid-subject" };
  if (subjectKey.status === "unsupported") return { status: "unavailable" };
  const matches = info.entry.modifiers.filter((candidate) => {
    if (!info.memberSpans.has(memberKey("modifier", candidate.name))) return false;
    const candidateKey = normalizeSelectorMemberSubject(
      candidate.selector ?? index.matcher.selectorFor(candidate.name),
      "modifier",
    );
    return candidateKey.status === "valid" && candidateKey.key === subjectKey.key;
  });
  if (matches.length === 0) return { status: "missing" };
  if (matches.length > 1) return { status: "ambiguous" };
  const modifier = matches[0];
  if (modifier === undefined) return { status: "missing" };
  return { status: "resolved", modifier };
}

/** Reports deprecated modifiers missing a replacement or note. */
function modifierDeprecationDiagnostics(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  selector: string,
  index: CssDocIndex,
): Diagnostic[] {
  const targetedGuidance = info.authoredDocTags?.some((tag) => {
    if (
      tag.canonicalName !== "remarks" ||
      tag.remarkKind !== "deprecation" ||
      !tag.known ||
      !tag.enabled
    ) {
      return false;
    }
    const target = tag.headerMetadata.find(({ tag: name }) => name === "for");
    if (!target) return false;
    const subject = tag.headerText
      .slice(target.nameEnd, target.end - (target.closed ? 1 : 0))
      .trim();
    const resolution = resolveAstBackedModifier(index, info, subject);
    return resolution.status === "resolved" && resolution.modifier.name === modifier.name;
  });
  if (
    !modifier.deprecated ||
    modifier.deprecated.canonical ||
    modifier.deprecated.note?.trim() ||
    targetedGuidance
  ) {
    return [];
  }
  return [
    warn({
      aspect: "modifier",
      rule: "deprecated-requires-canonical",
      message: `Deprecated modifier "${selector}" of "${info.entry.name}" needs a ${BRACE_OPEN_CHAR}${AT_CHAR}replacement …${BRACE_CLOSE_CHAR} target or a note.`,
      record: info.entry.name,
      span: modifierSpan(info, modifier.name),
    }),
  ];
}

/** Finds the source span for a modifier, with record-level fallback. */
function modifierSpan(info: RecordInfo, name: string): SourceSpan | undefined {
  return (
    info.memberSpans.get(memberKey("modifier", name)) ??
    info.authoredModifierLines.get(name) ??
    info.span
  );
}

/** Reports modifiers that conflict with matching global modifiers. */
function globalModifierConflicts(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  selector: string,
  index: CssDocIndex,
): Diagnostic[] {
  if (info.entry.global) return [];
  const conflicts = index.records.filter(
    (candidate) =>
      candidate.entry.global &&
      candidate.entry.modifiers.some((global) =>
        index.matcher.matchesModifier(global.name, modifier.name),
      ),
  );
  if (conflicts.length === 0) return [];
  const records = conflicts.map((candidate) => `"${candidate.entry.name}"`).join(", ");
  return [
    {
      aspect: "modifier",
      rule: "conflicting-global-modifier",
      severity: "warning",
      message: `Modifier "${selector}" of "${info.entry.name}" conflicts with the same modifier in global record(s): ${records}.`,
      record: info.entry.name,
      span: modifierSpan(info, modifier.name),
    },
  ];
}

/** Collects all author-side diagnostics for one modifier. */
function modifierMemberDiagnostics(
  info: RecordInfo,
  modifier: RecordInfo["entry"]["modifiers"][number],
  index: CssDocIndex,
): Diagnostic[] {
  const selector = modifier.selector ?? index.matcher.selectorFor(modifier.name);
  return [
    ...undocumentedModifierDiagnostic(info, modifier, selector, index),
    ...modifierAliasDiagnostics(info, modifier, selector),
    ...modifierDeprecationDiagnostics(info, modifier, selector, index),
    ...globalModifierConflicts(info, modifier, selector, index),
  ];
}

/** Reports authored modifier names not represented by owned selectors. */
function authoredModifierDiagnostics(info: RecordInfo, index: CssDocIndex): Diagnostic[] {
  const tags = info.authoredDocTags?.filter(
    (tag) => tag.canonicalName === "modifier" && tag.known && tag.enabled,
  );
  const declarations = tags
    ? tags.map((tag) => ({ ...splitModifierArg(tag.argument), span: tag.span }))
    : [...info.authoredModifiers].map((name) => ({
        name,
        selector: index.matcher.selectorFor(name),
        span: info.authoredModifierLines.get(name),
      }));
  return declarations.flatMap((authored) => {
    const diagnostic = authoredModifierDiagnostic(info, index, authored);
    return diagnostic ? [diagnostic] : [];
  });
}

/** Distinguishes a modifier family from an arbitrary malformed selector. */
function isModifierFamily(name: string, selector: string, index: CssDocIndex): boolean {
  return (
    name.includes("*") &&
    selector.startsWith(".") &&
    selector === index.matcher.selectorFor(name) &&
    normalizeSelectorMemberSubject(selector.replaceAll("*", "x"), "modifier").status === "valid"
  );
}

/** Validates one authored modifier subject against its record's CSS. */
function authoredModifierDiagnostic(
  info: RecordInfo,
  index: CssDocIndex,
  authored: { name: string; selector: string; span?: SourceSpan },
): Diagnostic | undefined {
  const name = index.matcher.normalizeMember(authored.name);
  const selector = modifierTargetSelector(index, authored.selector);
  const key = normalizeSelectorMemberSubject(selector, "modifier");
  const family = isModifierFamily(name, selector, index);
  if (key.status === "invalid" && !family) {
    if (!authored.selector.trim() || selector.includes("{@")) return undefined;
    return warn({
      aspect: "modifier",
      rule: "invalid-surface-subject",
      tag: "modifier",
      message: `Documented modifier "${selector}" of "${info.entry.name}" is not a supported modifier selector.`,
      record: info.entry.name,
      span: authored.span ?? info.span,
    });
  }
  if (key.status === "unsupported" || modifierSurfaceDefined(info, name, selector, index)) {
    return undefined;
  }
  return warn({
    aspect: "modifier",
    rule: "surface-not-found",
    tag: "modifier",
    message: `Documented modifier "${selector}" of "${info.entry.name}" is not defined by any selector.`,
    record: info.entry.name,
    span: authored.span ?? info.authoredModifierLines.get(authored.name) ?? info.span,
  });
}

/** Checks whether a modifier is represented by an owned selector. */
function modifierSurfaceDefined(
  info: RecordInfo,
  name: string,
  selector: string,
  index: CssDocIndex,
): boolean {
  return (
    (isModifierFamily(name, selector, index) &&
      info.entry.modifiers.some(
        (modifier) =>
          info.memberSpans.has(memberKey("modifier", modifier.name)) &&
          index.matcher.matchesModifier(name, modifier.name),
      )) ||
    (selector === index.matcher.selectorFor(name) &&
      info.memberSpans.has(memberKey("modifier", name))) ||
    selectorDefines(info.selectorText, selector)
  );
}

// ── modifier ────────────────────────────────────────────────────────────────────────────────────

/** Formats the modifiers affected by a modifier as a hover line. */
function modifierAffectsHoverLine(
  affects: RecordInfo["entry"]["modifiers"][number]["affects"],
): string | undefined {
  if (!affects?.length) return undefined;
  const notes = affects.map((affect) => `${codeSpan(affect.target)}${dash(affect.description)}`);
  return `${bold("Affects")} — ${notes.join("; ")}`;
}

/** Formats an alias or deprecation line for modifier hover. */
function modifierStatusHoverLine(
  label: string,
  verb: string,
  status: { canonical?: string; target?: string; note?: string },
  index: CssDocIndex,
): string {
  const advice = formatModifierRelationship(
    status,
    (canonical) => index.matcher.selectorFor(canonical),
    (target) => `${verb} ${codeSpan(target)}`,
    (note) => escapeHoverProse(note ?? ""),
  );
  return `${bold(label)} — ${advice}`;
}

/** Builds the interaction, affects, description, alias, and deprecation hover lines. */
function modifierHoverDetails(
  modifier: RecordInfo["entry"]["modifiers"][number],
  index: CssDocIndex,
  description: (text: string) => string,
): string[] {
  const lines: string[] = [];
  if (modifier.interaction) {
    lines.push("", `${bold("Interaction")} — a JS-toggled hook, not styled directly.`);
  }
  const affectsLine = modifierAffectsHoverLine(modifier.affects);
  if (affectsLine) lines.push("", affectsLine);
  if (modifier.description) lines.push("", description(modifier.description));
  if (modifier.alias) {
    lines.push("", modifierStatusHoverLine("Alias", "maps to", modifier.alias, index));
  }
  if (modifier.deprecated) {
    lines.push("", modifierStatusHoverLine("Deprecated", "use", modifier.deprecated, index));
  }
  return lines;
}

/** Returns the modifier's CSS member name rather than its documentation name. */
function modifierUsageName(modifier: RecordInfo["entry"]["modifiers"][number]): string {
  return modifier.selector ? splitModifierArg(modifier.selector).name : modifier.name;
}

/** A completion modifier paired with its projected owner and source view. */
interface CompletionModifier {
  entry: RecordHoverEntry;
  modifier: RecordHoverEntry["modifiers"][number];
  references: HoverReferenceContext;
}

/** Renders completion documentation through the same view as hovers. */
function modifierCompletionDocumentation(item: CompletionModifier): string | undefined {
  const text = item.modifier.description;
  return text
    ? sanitizeMarkdownLinks(hoverDescription(item.entry, text, item.references))
    : undefined;
}

/** Adds the first global modifier for each normalized name. */
function addGlobalCompletionModifiers(
  globalByName: Map<string, CompletionModifier>,
  owner: RecordHoverEntry,
  index: CssDocIndex,
  references: HoverReferenceContext,
): void {
  for (const modifier of owner.modifiers) {
    const key = index.matcher.normalizeMember(modifierUsageName(modifier));
    if (!globalByName.has(key)) {
      globalByName.set(key, { entry: owner, modifier, references });
    }
  }
}

/** Collects global modifiers from their own projected record views. */
function globalCompletionModifiers(
  original: RecordHoverEntry,
  index: CssDocIndex,
  references: HoverReferenceContext,
): Map<string, CompletionModifier> {
  const globalByName = new Map<string, CompletionModifier>();
  for (const globalRecord of index.records) {
    if (!globalRecord.entry.global || globalRecord.entry === original) continue;
    const owner = editorViewEntry(globalRecord.entry, index, references);
    if (!owner) continue;
    const globalReferences = {
      ...references,
      view: references.viewForEntry?.(globalRecord.entry) ?? references.view,
    };
    addGlobalCompletionModifiers(globalByName, owner, index, globalReferences);
  }
  return globalByName;
}

/** Provides model, usage, completion, hover, and definition aspects for modifiers. */
export const modifier = {
  /** Check modifier documentation and selector drift across indexed records. */
  model(index: CssDocIndex): Diagnostic[] {
    const out: Diagnostic[] = [];
    for (const info of index.records) {
      for (const item of info.entry.modifiers) {
        out.push(...modifierMemberDiagnostics(info, item, index));
      }
      out.push(...authoredModifierDiagnostics(info, index));
    }
    return out;
  },

  /** Diagnose unknown or deprecated modifier usage on a recognized base class. */
  classUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
    if (!usage.base || !index.matcher.looksLikeUsage(usage.token, usage.base)) return [];
    const entry = index.componentForClass(usage.base);
    if (!entry) return [];
    const sel = index.matcher.selectorFor(index.matcher.normalizeMember(usage.token));
    if (!index.isModifier(usage.base, usage.token)) {
      return [
        warn({
          aspect: "modifier",
          rule: "unknown-modifier",
          message: `"${sel}" is not a documented modifier of "${entry.name}".`,
          record: entry.name,
          span: usage.loc,
        }),
      ];
    }
    const dep = index.deprecationOf(usage.base, usage.token);
    if (dep) {
      const advice = dep.canonical
        ? `use "${explicitModifierTarget(dep.target) ?? index.matcher.selectorFor(dep.canonical)}"`
        : (dep.note ?? "no replacement given");
      return [
        warn({
          aspect: "modifier",
          rule: "deprecated-modifier",
          message: `Modifier "${sel}" of "${entry.name}" is deprecated — ${advice}.`,
          record: entry.name,
          span: usage.loc,
        }),
      ];
    }
    return [];
  },

  /** Suggest direct and global modifiers for a recognized base class. */
  completions(
    base: string,
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Completion[] {
    const original = index.componentForClass(base);
    if (!original) return [];
    const entry = editorViewEntry(original, index, references);
    if (!entry) return [];
    const ownReferences = {
      ...references,
      view: references.viewForEntry?.(original) ?? references.view,
    };

    // Modifiers from records marked `@global` apply everywhere; resolve name collisions the same
    // way lookups do (index.globalPrecedence), then list direct modifiers before global ones.
    const globalByName = globalCompletionModifiers(original, index, references);

    const direct = entry.modifiers.map((m) => {
      const key = index.matcher.normalizeMember(modifierUsageName(m));
      const global = globalByName.get(key);
      const resolved =
        global && index.globalPrecedence === "global"
          ? global
          : { entry, modifier: m, references: ownReferences };
      globalByName.delete(key);
      return {
        label: modifierUsageName(m),
        kind: "modifier" as const,
        detail: resolved.modifier.prop,
        documentation: modifierCompletionDocumentation(resolved),
        deprecated: Boolean(resolved.modifier.deprecated),
        sortText: `0-${modifierUsageName(m)}`,
      };
    });

    const global = [...globalByName.values()].map((item) => {
      const documentation = modifierCompletionDocumentation(item);
      return {
        label: modifierUsageName(item.modifier),
        kind: "modifier" as const,
        detail: item.modifier.prop,
        documentation: documentation ? `${documentation} (global)` : "(global)",
        deprecated: Boolean(item.modifier.deprecated),
        sortText: `1-${modifierUsageName(item.modifier)}`,
      };
    });

    return [...direct, ...global];
  },

  /** Render hover content for a directly documented modifier, when found. */
  hover(
    base: string,
    token: string,
    index: CssDocIndex,
    references: HoverReferenceContext = DEFAULT_HOVER_REFERENCES,
  ): Hover | undefined {
    const original = index.componentForClass(base);
    const matchesToken = (item: RecordHoverEntry["modifiers"][number]) =>
      index.matcher.matchesModifier(
        index.matcher.normalizeMember(modifierUsageName(item)),
        index.matcher.normalizeMember(token),
      );
    if (!original?.modifiers.some(matchesToken)) return undefined;
    const entry = editorViewEntry(original, index, references);
    const m = entry?.modifiers.find(matchesToken);
    if (!entry || !m) return undefined;
    const ownerReferences = referencesForEntry(references, original);
    const description = (text: string) => hoverDescription(entry, text, ownerReferences);
    const lines = [
      `${codeSpan(m.selector ?? index.matcher.selectorFor(m.name))} — modifier of ${codeSpan(entry.className)}`,
      ...modifierHoverDetails(m, index, description),
    ];
    return { contents: sanitizeMarkdownLinks(lines.join("\n")) };
  },

  /** Find a modifier's source location, when indexed. */
  definition(base: string, token: string, index: CssDocIndex): Location | undefined {
    const entry = index.componentForClass(base);
    return entry
      ? index.location(entry.name, memberKey("modifier", index.matcher.normalizeMember(token)))
      : undefined;
  },
};

// ── part ────────────────────────────────────────────────────────────────────────────────────────

/** Reports a part with no description or authored selector coverage. */
function undocumentedPartDiagnostic(info: RecordInfo, name: string): Diagnostic | undefined {
  const selector = `${DOT_CHAR}${name}`;
  const covered = [...info.authoredParts.values()].some(
    (authored) => (TERMINAL_COMPOUND.exec(authored)?.[1] ?? authored) === selector,
  );
  if (covered) return undefined;
  return warn({
    aspect: "part",
    rule: "undocumented-surface",
    tag: "part",
    message: `Part "${selector}" of "${info.entry.name}" has no ${AT_CHAR}part description.`,
    record: info.entry.name,
    span:
      info.memberSpans.get(memberKey("part", name)) ??
      info.authoredPartLines.get(name) ??
      info.span,
    fix: scaffoldDocLine(info.span, `${AT_CHAR}part ${selector} — TODO.`),
  });
}

/** Reports a part name that violates the configured naming rule. */
function partNameDiagnostic(
  info: RecordInfo,
  name: string,
  naming: ResolvedNaming | undefined,
): Diagnostic | undefined {
  if (!naming?.part || naming.part.test(name)) return undefined;
  return warn({
    aspect: "part",
    rule: "part-name-case",
    message: `Part "${DOT_CHAR}${name}" of "${info.entry.name}" doesn't match the configured name case.`,
    record: info.entry.name,
    span: info.memberSpans.get(memberKey("part", name)) ?? info.span,
  });
}

/** Keeps each source tag separate even when documentation names repeat. */
function authoredPartDeclarations(info: RecordInfo) {
  const tags = info.authoredDocTags?.filter(
    (tag) => tag.canonicalName === "part" && tag.known && tag.enabled,
  );
  return tags
    ? tags.map((tag) => ({ ...splitPartArg(tag.argument), span: tag.span }))
    : [...info.authoredParts].map(([name, selector]) => ({
        name,
        selector,
        span: info.authoredPartLines.get(name),
      }));
}

/** Reports authored part selectors absent from the record's CSS. */
function authoredPartDiagnostics(info: RecordInfo): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const { name, selector, span } of authoredPartDeclarations(info)) {
    const subjectStatus = validateSelectorMemberSubject(selector, "part");
    if (subjectStatus === "unsupported") continue;
    if (subjectStatus === "invalid") {
      result.push(
        warn({
          aspect: "part",
          rule: "invalid-surface-subject",
          tag: "part",
          message: `Invalid @part subject ${JSON.stringify(selector)}.`,
          record: info.entry.name,
          span: span ?? info.authoredPartLines.get(name) ?? info.span,
        }),
      );
      continue;
    }
    if (selectorDefines(info.selectorText, selector)) continue;
    result.push(
      warn({
        aspect: "part",
        rule: "surface-not-found",
        tag: "part",
        message: `Documented part "${selector}" of "${info.entry.name}" is not defined by any selector.`,
        record: info.entry.name,
        span: span ?? info.authoredPartLines.get(name) ?? info.span,
      }),
    );
  }
  return result;
}

/** Checks documented part descriptions and configured naming conventions. */
function documentedPartDiagnostics(
  info: RecordInfo,
  naming: ResolvedNaming | undefined,
): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const documentedPart of info.entry.parts) {
    if (!documentedPart.description?.trim()) {
      const diagnostic = undocumentedPartDiagnostic(info, documentedPart.name);
      if (diagnostic) result.push(diagnostic);
    }
    const diagnostic = partNameDiagnostic(info, documentedPart.name, naming);
    if (diagnostic) result.push(diagnostic);
  }
  return result;
}

/** Providers for documented class-based parts. */
export const part = {
  /** Check class-based part documentation and optional naming conventions. */
  model(index: CssDocIndex, naming?: ResolvedNaming): Diagnostic[] {
    const out: Diagnostic[] = [];
    for (const info of index.records) {
      out.push(...documentedPartDiagnostics(info, naming), ...authoredPartDiagnostics(info));
    }
    return out;
  },
};

// ── shadow parts (`::part()`) ─────────────────────────────────────────────────────────────────────

/** An authored tag retained in a record's source-preserving index metadata. */
type AuthoredRecordTag = NonNullable<RecordInfo["authoredDocTags"]>[number];

/** Returns the authoring diagnostic for one documented shadow-part subject, when needed. */
function authoredCssPartDiagnostic(
  info: RecordInfo,
  tag: AuthoredRecordTag,
  lookup: ReferenceLookup,
): Diagnostic | undefined {
  const name = tag.argument.trim();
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
  switch (resolution.status) {
    case "resolved":
    case "unavailable":
      return undefined;
    case "ambiguous":
      return warn({
        aspect: "css-part",
        rule: resolution.stage === "member" ? "ambiguous-surface" : "ambiguous-reference",
        tag: "csspart",
        message:
          resolution.stage === "member"
            ? `Documented shadow part "${name}" matches multiple CSS occurrences.`
            : `Record "${info.entry.name}" is ambiguous in the CSS index.`,
        record: info.entry.name,
        span,
      });
    case "invalid-subject":
      return warn({
        aspect: "css-part",
        rule: "invalid-surface-subject",
        tag: "csspart",
        message: `Invalid @csspart subject ${JSON.stringify(name)}.`,
        record: info.entry.name,
        span,
      });
    case "missing":
      return warn({
        aspect: "css-part",
        rule: "surface-not-found",
        tag: "csspart",
        message: `Documented shadow part "${name}" of "${info.entry.name}" has no matching CSS ::part() selector.`,
        record: info.entry.name,
        span,
      });
    default:
      return undefined;
  }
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
  },
): Diagnostic[] {
  return members.flatMap((member) => {
    const key = memberKey(options.memberKind, member.name);
    if (!info.memberSpans.has(key) || member.description?.trim()) return [];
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
  switch (resolution.status) {
    case "resolved":
    case "unavailable":
      return undefined;
    case "ambiguous": {
      const rule = resolution.stage === "member" ? "ambiguous-surface" : "ambiguous-reference";
      const message =
        resolution.stage === "member"
          ? `Documented pseudo-element "${authoredSubject}" matches multiple CSS selectors.`
          : `Record "${info.entry.name}" is ambiguous in the CSS index.`;
      return warn({
        aspect: "record",
        rule,
        tag: "pseudo",
        message,
        record: info.entry.name,
        span,
      });
    }
    case "invalid-subject":
      return warn({
        aspect: "record",
        rule: "invalid-surface-subject",
        tag: "pseudo",
        message: `Invalid @pseudo subject ${JSON.stringify(authoredSubject)}.`,
        record: info.entry.name,
        span,
      });
    case "missing":
      return warn({
        aspect: "record",
        rule: "surface-not-found",
        tag: "pseudo",
        message: `Documented pseudo-element "${authoredSubject}" of "${info.entry.name}" has no matching CSS selector.`,
        record: info.entry.name,
        span,
      });
    default:
      return undefined;
  }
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

/** Derives the selector used to resolve a state occurrence. */
function stateSelector(state: RecordInfo["entry"]["states"][number]): string {
  if (state.selector !== undefined && state.selector !== null) return state.selector;
  if (state.kind === "pseudo-class") return `:${state.name}`;
  if (state.kind === "custom") return `:state(${state.name})`;
  return `.${state.name}`;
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
  switch (resolution.status) {
    case "resolved":
    case "unavailable":
      return undefined;
    case "ambiguous": {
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
    case "invalid-subject":
      return warn({
        aspect: "record",
        rule: "invalid-surface-subject",
        tag: "cssstate",
        message: `Invalid @cssstate subject ${JSON.stringify(authoredSubject)}.`,
        record: info.entry.name,
        span,
      });
    case "missing":
      return warn({
        aspect: "record",
        rule: "surface-not-found",
        tag: "cssstate",
        message: `Documented CSS state "${authoredSubject}" of "${info.entry.name}" has no matching selector.`,
        record: info.entry.name,
        span,
      });
    default:
      return undefined;
  }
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
function atRuleSurfaceOccurrences(info: RecordInfo): NamedMemberOccurrence[] {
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
): Diagnostic | undefined {
  if (!isAtRuleSurfaceTag(tag)) return undefined;
  const { canonicalName: surface } = tag;
  const subject = tag.argument.trim();
  if (!subject) return undefined;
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

/** Providers for documented shadow parts. */
export const cssPart = {
  /** Check shadow-part descriptions on indexed records. */
  model(index: CssDocIndex): Diagnostic[] {
    const lookup = shadowPartLookup(index);
    return index.records.flatMap((info) => [
      ...authoredSurfaceDiagnostics(info, lookup, authoredCssPartDiagnostic),
      ...undocumentedCssPartDiagnostics(info),
    ]);
  },
};

// ── consumer-side state / element usage ───────────────────────────────────────────────────────

/** A component class used on an element disallowed by the record's default `@element` profile. */
export function elementUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  if (!usage.base || usage.token !== usage.base) return [];
  if (!usage.elementName) return [];
  const entry = index.componentForClass(usage.base);
  if (!entry) return [];
  const profile = entry.elements?.default;
  if (!profile) return [];

  const element = usage.elementName.toLowerCase();
  // `@element` models HTML elements/groups; custom elements are out of scope.
  if (CUSTOM_ELEMENT.exec(element) !== null) return [];

  const allowed = profile.any
    ? !profile.exclude.includes(element)
    : profile.allowed.includes(element);
  if (allowed) return [];

  return [
    warn({
      aspect: "element",
      rule: "disallowed-element",
      message: `"${entry.className}" is not documented for ${LESS_THAN_CHAR}${element}${GREATER_THAN_CHAR} by ${AT_CHAR}element constraints.`,
      record: entry.name,
      span: usage.loc,
    }),
  ];
}

/** A host-document class that looks like a state (via `statePrefixes`) but isn't a documented state. */
export function stateUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  if (!usage.base) return [];
  const entry = index.componentForClass(usage.base);
  if (!entry) return [];
  const name = stripDot(usage.token);
  if (entry.states.some((s) => s.name === name)) return [];
  return [
    warn({
      aspect: "state",
      rule: "unknown-state",
      message: `"${DOT_CHAR}${name}" is not a documented state of "${entry.name}".`,
      record: entry.name,
      span: usage.loc,
    }),
  ];
}

/** A host-document class that looks like a BEM element (`base<sep>…`) but isn't a documented part. */
export function partUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  if (!usage.base) return [];
  const entry = index.componentForClass(usage.base);
  if (!entry) return [];
  const name = stripDot(usage.token);
  const known = entry.parts.some(
    (p) =>
      (p.selector ? splitPartArg(p.selector).name : p.name) === name ||
      p.modifiers?.some((m) => m.name === name),
  );
  if (known) return [];
  return [
    warn({
      aspect: "part",
      rule: "unknown-part",
      message: `"${DOT_CHAR}${name}" is not a documented part of "${entry.name}".`,
      record: entry.name,
      span: usage.loc,
    }),
  ];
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
