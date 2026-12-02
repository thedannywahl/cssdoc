/**
 * `@cssdoc/index` — a queryable semantic index over the `@cssdoc/core` model, plus the two
 * cross-cutting concerns every downstream tool shares: a host-agnostic usage abstraction (so
 * HTML, JSX, template literals, and CSS selectors all feed the same providers) and optional source
 * spans (so diagnostics, hover ranges, and go-to-definition can point back into the CSS).
 *
 * `@cssdoc/core` stays position-free; the spans are built here, in a dedicated PostCSS pass, and
 * carried alongside the model. Build with {@link createIndex} (from CSS, with spans) or
 * {@link indexFromEntries} (from a model snapshot, without spans).
 *
 * @module \@cssdoc/index
 */
import {
  type CssAnimation,
  type CssCondition,
  CssDocConfiguration,
  type DocCommentBlock,
  type CssDocReference,
  type CssDocEntry,
  type CssFunction,
  type CssModifier,
  type CssPart,
  type CssPropertyDeclared,
  type CssState,
  type ModifierConventionInput,
  type StructureNode,
  type StructureVariant,
  type CssDocTagDefinition,
  type InlineTag,
  DEFAULT_RELEASE_STAGES,
  DEFAULT_MODIFIER_CONVENTION,
  containsStyleRule,
  docCommentPreludeRange,
  isCssDocComment,
  isPortableSourceKey,
  ModifierMatcher,
  parseCssDocs,
  parseDocComment,
  recordNameOf,
  readCssPropertyDescriptors,
  resolveModifierConvention,
  fencedProseRanges,
  inlineCodeRanges,
  scanInlineMetadata,
  scanSelectorHeaderCandidates,
  scanSelectorHeaderMetadata,
  scanInlineTagCandidatesOutsideCode,
  splitModifierArg,
  splitPartArg,
} from "@cssdoc/core";
import {
  type NamedRegExp,
  CSSDOC_ATTRIBUTE_SELECTOR,
  CSSDOC_ATTRIBUTE_STATE_SELECTOR,
  CSSDOC_BASE_CLASS_REFERENCE,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  CSSDOC_CUSTOM_STATE_SELECTOR,
  CSSDOC_SCANNED_PSEUDO_SELECTOR,
  CSSDOC_SHADOW_PART_SELECTOR,
  COMMENT_LINE_PREFIX,
  DOT_CHAR,
  LINE_ENDING,
} from "@cssdoc/regex";
import {
  parse as parsePostcss,
  type AtRule,
  type ChildNode,
  type Comment,
  type Rule,
} from "postcss";
import valueParser from "postcss-value-parser";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { resolveEntryProseLinks } from "./projection.ts";
import {
  entriesForProject,
  projectPublicModel,
  type PublicModelOptions,
  type ResolvedProject,
} from "./public-model.ts";
import {
  resolveContainerMemberReference,
  resolveMediaMemberReference,
  resolveScopeMemberReference,
  resolveSupportsMemberReference,
  type ReferenceLookup,
} from "./reference.ts";

/** Removes complete attribute selectors before matching chained state classes. */
const ATTRIBUTE_SELECTOR = new RegExp(CSSDOC_ATTRIBUTE_SELECTOR, "gu");

export {
  formatModifierRelationship,
  resolveContainerMemberReference,
  resolveNamedMemberReference,
  resolveMediaMemberReference,
  resolveRecordReference,
  resolveScopeMemberReference,
  resolveSelectorMemberReference,
  resolveSupportsMemberReference,
  normalizeSelectorMemberSubject,
  resolveTargetedModifierRemarks,
  targetedModifierRemarkSpans,
  validateSelectorMemberSubject,
} from "./reference.ts";
export type { TargetedModifierRemark, TargetedModifierRemarks } from "./reference.ts";
export { mergeProjectInheritance, resolveInheritanceGraph } from "./inheritance.ts";
export type { InheritanceResolution } from "./inheritance.ts";
export {
  projectPrivateLinksInLookup,
  projectResolvedProse,
  referenceVisibility,
  resolveEntryProseLinks,
  resolveProseLinks,
} from "./projection.ts";
export type { EntryLinkDiagnostic, InvalidProseLink, ResolvedProseLink } from "./projection.ts";
export {
  linkedProseBody,
  mapProseReferences,
  markdownReference,
  renderReference,
} from "./render-reference.ts";
export type { ReferenceRenderContext, RenderedReference } from "./render-reference.ts";
export { entriesForProject, projectPublicModel } from "./public-model.ts";
export type { PublicModelOptions, PublicProseContext, ResolvedProject } from "./public-model.ts";

/**
 * Project a closed model snapshot for a renderer, retaining private content only when requested.
 *
 * @param entries - Original records, including private reference targets.
 * @param options - Rendering and privacy options; absent lookups use the complete snapshot,
 * grouped by portable source keys when available.
 * @returns Projected records, or the original model when private content is requested.
 * @throws If a field has conflicting possible prose interpretations.
 */
export function projectPublicSnapshot(
  entries: readonly CssDocEntry[],
  options: Partial<PublicModelOptions> & { includePrivate?: boolean } = {},
): readonly CssDocEntry[] {
  if (options.includePrivate) return entries;
  const lookupFor = options.lookupFor ?? snapshotLookup(entries);
  return projectPublicModel(entries, { ...options, lookupFor });
}

/** Builds the fallback lookup for a closed model snapshot. */
function snapshotLookup(entries: readonly CssDocEntry[]): PublicModelOptions["lookupFor"] {
  const grouped = new Map<string | undefined, CssDocEntry[]>();
  for (const entry of entries) {
    const file = entry.source?.file;
    const key = isPortableSourceKey(file) ? file : undefined;
    const group = grouped.get(key) ?? [];
    group.push(entry);
    grouped.set(key, group);
  }
  const sources = [...grouped].map(([sourceKey, group]) => ({
    index: indexFromEntries(group),
    ...(sourceKey === undefined ? {} : { sourceKey }),
  }));
  return (context) => ({
    workspace: context.inheritedFromProvider
      ? { complete: false, sources: [] }
      : { complete: true, sources },
  });
}

/**
 * Attach authoring link resolutions to records that don't already have them.
 *
 * This retains private content and is not a public projection.
 */
export function resolveSnapshotProseLinks(
  entries: readonly CssDocEntry[],
  options: Pick<Partial<PublicModelOptions>, "lookupFor" | "configuration"> = {},
): readonly CssDocEntry[] {
  if (entries.every((entry) => hasResolvedProseLinks(entry))) return entries;
  const lookupFor = options.lookupFor ?? snapshotLookup(entries);
  return entries.map((entry) =>
    hasResolvedProseLinks(entry)
      ? entry
      : resolveEntryProseLinks(entry, lookupFor, options.configuration).entry,
  );
}

/**
 * Prepare a model snapshot for rendering in the requested public or author view.
 *
 * @param entries - Original records, including private reference targets.
 * @param options - Rendering and privacy options.
 * @returns Projected public records or author records with prose links resolved.
 */
export function projectRenderSnapshot(
  entries: readonly CssDocEntry[],
  options: Partial<PublicModelOptions> & { includePrivate?: boolean } = {},
): readonly CssDocEntry[] {
  return options.includePrivate
    ? resolveSnapshotProseLinks(entries, options)
    : projectPublicSnapshot(entries, options);
}

/** Checks whether every source-preserved prose body has a resolution result. */
function hasResolvedProseLinks(entry: CssDocEntry): boolean {
  return (
    (entry.prose ?? []).every((body) => body.links !== undefined) &&
    entry.examples.every((example) => !example.prose || example.prose.links !== undefined)
  );
}

/**
 * Project a single index or resolved multi-source project for an output adapter.
 *
 * @param input - Authoring index or project.
 * @returns Public entries in their original lookup context.
 */
export function projectPublicInput(input: CssDocIndex | ResolvedProject): readonly CssDocEntry[] {
  if ("workspace" in input) {
    return projectPublicSnapshot(entriesForProject(input), {
      lookupFor: input.lookupFor,
      configuration: input.configuration,
    });
  }
  return projectPublicSnapshot(input.entries);
}

export type {
  ContainerMemberCandidate,
  ContainerMemberResolution,
  NamedMemberCandidate,
  NamedMemberOccurrence,
  NamedMemberResolution,
  MediaMemberCandidate,
  MediaMemberResolution,
  RecordReferenceResolution,
  ReferenceCandidate,
  ReferenceLookup,
  ReferenceLookupScope,
  ReferenceSource,
  ScopeMemberCandidate,
  ScopeMemberResolution,
  SelectorMemberCandidate,
  SelectorMemberOccurrence,
  SelectorMemberResolution,
  SelectorMemberSubjectKey,
  SupportsMemberCandidate,
  SupportsMemberResolution,
} from "./reference.ts";
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/**
 * Matches class references in selectors; the shared pattern accepts PascalCase names and excludes
 * modifier- and digit-led identifiers.
 */
const CLASS_REF = new RegExp(
  CSSDOC_BASE_CLASS_REFERENCE,
  "gu",
) as typeof CSSDOC_BASE_CLASS_REFERENCE;
/** Captures modifier and part tags with their remaining authored text. */
const AUTHORED_MEMBER = /^@(?<kind>modifier|part)\s(?<text>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["index.AUTHORED_MEMBER"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Reuses the shared custom-function name pattern. */
const CUSTOM_FUNCTION: typeof CSSDOC_CUSTOM_FUNCTION_PREFIX = CSSDOC_CUSTOM_FUNCTION_PREFIX;
/** Recognizes reset-like CSS keywords in declaration values. */
const RESET_VALUE = /\b(?:unset|initial|inherit|revert|revert-layer)\b/u;

/** A 1-based line/column position (matching PostCSS). */
export interface Position {
  /** 1-based line number. */
  line: number;
  /** 1-based column number. */
  column: number;
}

/** A source range. */
export interface SourceSpan {
  /** Start position. */
  start: Position;
  /** End position. */
  end: Position;
}

/** A source-preserving block tag and its effective support state at parse time. */
export interface AuthoredDocTag {
  /** Authored tag name without `@`. */
  name: string;
  /** Canonical name after resolving a configured alias. */
  canonicalName?: string;
  /** Full framing-free block content. */
  text: string;
  /** First-line header text through the subject and metadata, excluding a prose divider. */
  headerText: string;
  /** Recognized scoped metadata in the header, with canonical names and relative ranges. */
  headerMetadata: readonly InlineTag[];
  /** Header argument before the prose divider, or the complete first-line argument if absent. */
  argument: string;
  /** Prose after the divider, or continuation lines when no divider is present. */
  proseText: string;
  /** Effective source-mapped prose body, when the block has one. */
  prose?: {
    /** Authored prose, excluding example code. */
    text: string;
    /** Effective interpretation selected by the active configuration. */
    mode: "plain" | "markdown";
    /** Source range of the effective prose body, when source positions are available. */
    span?: SourceSpan;
  };
  /** Whether the first line contains a top-level prose divider. */
  hasDivider: boolean;
  /** Whether the tag is registered in the active configuration. */
  known: boolean;
  /** Whether the registered tag is enabled. */
  enabled: boolean;
  /** Whether the configured definition allows repeated occurrences. */
  allowMultiple?: boolean;
  /** Inline-tag-shaped tokens and whether their names were registered at parse time. */
  inlineTagCandidates: ReadonlyArray<{
    name: string;
    start: number;
    end: number;
    known: boolean;
  }>;
  /** Parsed kind for an `@remarks` block, when present. */
  remarkKind?: string;
  /** Parsed labels for an `@example` block, when present. */
  exampleLabels?: readonly string[];
  /** Whether the remark kind is built in or explicitly configured. */
  remarkKindKnown?: boolean;
  /** Whether the parsed remark kind is enabled. */
  remarkKindEnabled?: boolean;
  /** Exact source span of the block, when source positions are available. */
  span?: SourceSpan;
}

/** A location: a source range, optionally in a named file. */
export interface Location {
  /** Source filename, when known. */
  file?: string;
  /** Range within the source. */
  span: SourceSpan;
}

/** A CSS `@scope` enclosing rules owned by one record. */
export interface ScopeOccurrence {
  /** Authored scope prelude, or an empty string when omitted. */
  prelude: string;
  /** Range of the CSS at-rule, when available. */
  span?: SourceSpan;
}

/** A CSS `@media` occurrence enclosing rules owned by one record. */
export interface MediaOccurrence {
  /** Authored media prelude. */
  prelude: string;
  /** Range of the CSS at-rule, when available. */
  span?: SourceSpan;
}

/** A CSS `@container` occurrence enclosing rules owned by one record. */
export interface ContainerOccurrence {
  /** Authored container prelude. */
  prelude: string;
  /** Range of the CSS at-rule, when available. */
  span?: SourceSpan;
}

/** A CSS `@supports` occurrence enclosing rules owned by one record. */
export interface SupportsOccurrence {
  /** Authored supports prelude. */
  prelude: string;
  /** Range of the CSS at-rule, when available. */
  span?: SourceSpan;
}

/**
 * A member usage on one element: the classes on the element, the specific `token` under inspection,
 * and the resolved `base` component class (when one of the tokens names a documented component).
 * `token` is normally a class token, but for attribute conventions (CUBE) it may be an attribute
 * expression like `data-variant="ghost"`. Producers for HTML, JSX, and CSS selectors all emit this
 * shape.
 */
export interface ClassUsage {
  /** The base component class among the tokens, if any (e.g. `.button` → `button`). */
  base?: string;
  /** Every class token on the element. */
  tokens: string[];
  /** The specific token/expression this usage is about (a modifier candidate). */
  token: string;
  /** The host element tag name for this usage site (lowercase), when known. */
  elementName?: string;
  /** Where the token sits in the host document. */
  loc?: SourceSpan;
}

/** A `var(--name)` custom-property reference. */
export interface PropertyUsage {
  /** Referenced custom-property name, including `--`. */
  name: string;
  /** The fallback in `var(--name, fallback)`, when present. */
  fallback?: string;
  /** Source range of the reference, when known. */
  loc?: SourceSpan;
}

/** A custom-property assignment: `--name: value`. */
export interface PropertyAssignment {
  /** Assigned custom-property name, including `--`. */
  name: string;
  /** Authored declaration value. */
  value: string;
  /** Source range of the declaration, when known. */
  loc?: SourceSpan;
}

/** The value sites a stylesheet contains: custom-property assignments and `var(--…)` references. */
export interface CssValueSites {
  /** Custom-property declarations found in the source. */
  assignments: PropertyAssignment[];
  /** Custom-property references found in declaration values. */
  usages: PropertyUsage[];
}

/** The kinds of record member a span can be keyed to. */
export type MemberKind =
  | "record"
  | "modifier"
  | "part"
  | "shadow-part"
  | "pseudo-element"
  | "property"
  | "function"
  | "animation"
  | "layer"
  | "state"
  | "condition";

/** Build a stable span key for a member. */
export function memberKey(kind: MemberKind, id = ""): string {
  return id ? `${kind}:${id}` : kind;
}

/** One record in the index: its model entry plus source spans and the facts drift checks need. */
export interface RecordInfo {
  /** Parsed model record. */
  entry: CssDocEntry;
  /** The record's definition span (its base-class rule, else its doc comment). */
  span?: SourceSpan;
  /** The doc comment span (for diagnostics and directives). */
  docCommentSpan?: SourceSpan;
  /** First nonempty authored text before the comment's first tag, when present. */
  docPreludeSpan?: SourceSpan;
  /** Source-preserving doc-comment blocks, including unknown and disabled tags. */
  authoredDocTags?: readonly AuthoredDocTag[];
  /** The rule span (for definitions). */
  ruleSpan?: SourceSpan;
  /** Spans keyed by {@link memberKey}, e.g. `modifier:-color-secondary`, `property:--value`. */
  memberSpans: Map<string, SourceSpan>;
  /** Raw descriptors from CSS `@property` registrations, before authored documentation is merged. */
  cssPropertyRegistrations?: Map<
    string,
    { syntax?: string; inherits?: string; initialValue?: string }
  >;
  /** CSS scope occurrences; absent when the index was built without source CSS. */
  scopeOccurrences?: readonly ScopeOccurrence[];
  /** CSS media occurrences; absent when the source can't be analyzed as plain CSS. */
  mediaOccurrences?: readonly MediaOccurrence[];
  /** CSS container occurrences; absent when the source can't be analyzed as plain CSS. */
  containerOccurrences?: readonly ContainerOccurrence[];
  /** CSS supports occurrences; absent when the source can't be analyzed as plain CSS. */
  supportsOccurrences?: readonly SupportsOccurrence[];
  /** Modifier names authored via `@modifier` (used for drift detection). */
  authoredModifiers: Set<string>;
  /**
   * Parts authored via `@part`, keyed by derived name → original CSS selector.
   * Class parts store `.${name}`; attribute/ID/:host parts store their full selector.
   */
  authoredParts: Map<string, string>;
  /** Shadow-part names authored via `@csspart` (used for drift detection). */
  authoredShadowParts: Set<string>;
  /** The single-line span of each `@modifier` tag's own line in the doc comment, keyed by name. */
  authoredModifierLines: Map<string, SourceSpan>;
  /** The single-line span of each `@part` tag's own line in the doc comment, keyed by name. */
  authoredPartLines: Map<string, SourceSpan>;
  /** The concatenated selector text of the record's rules (used for drift detection). */
  selectorText: string;
  /** Individual source selectors, when source CSS is available. */
  selectorSources?: readonly string[];
  /** Distinct values seen for each property declared inside this record's rules. */
  propertyValues: Map<string, Set<string>>;
  /** Declarations that include reset-like keywords (`unset`/`initial`/`inherit`/`revert`). */
  resetValueUsages: Array<{
    /** Name of the declaration's property. */
    property: string;
    /** Authored declaration value. */
    value: string;
    /** Declaration range, when known. */
    span?: SourceSpan;
  }>;
}

/** A serializable snapshot of the index (the model plus its file), for tools that consume JSON. */
export interface CssDocManifest {
  /** Manifest format version. */
  version: 1;
  /** Source filename, when supplied. */
  file?: string;
  /** Model records in index order. */
  entries: CssDocEntry[];
}

/** Removes one leading class-selector dot. */
const stripDot = (name: string): string => (name.startsWith(DOT_CHAR) ? name.slice(1) : name);

/** Reads a PostCSS node's one-based source span when available. */
const spanOf = (node: ChildNode): SourceSpan | undefined => {
  const { source } = node;
  if (!source?.start) return undefined;
  const end = source.end ?? source.start;
  return {
    start: { line: source.start.line, column: source.start.column },
    end: { line: end.line, column: end.column },
  };
};

/** Stores the first source span associated with an authored member name. */
function recordFirstTagLine(lines: Map<string, SourceSpan>, name: string, span: SourceSpan): void {
  if (!lines.has(name)) lines.set(name, span);
}

/** Parses an authored modifier or part name and records its tag span. */
function recordAuthoredTagLine(
  kind: string,
  argument: string,
  span: SourceSpan,
  modifierLines: Map<string, SourceSpan>,
  partLines: Map<string, SourceSpan>,
): void {
  if (kind === "modifier") {
    const { name } = splitModifierArg(argument.trimStart());
    recordFirstTagLine(modifierLines, name, span);
    return;
  }
  const { name } = splitPartArg(argument.trimStart());
  recordFirstTagLine(partLines, name, span);
}

/** Reads the first tag token from a scanner-owned block without reinterpreting its boundaries. */
function authoredDocTagName(text: string): { name: string; tagEnd: number } {
  let tagEnd = text.startsWith("@") ? 1 : 0;
  while (tagEnd < text.length) {
    const code = text.codePointAt(tagEnd);
    if (code === undefined) break;
    if (
      (code >= 65 && code <= 90) ||
      (code >= 97 && code <= 122) ||
      (code >= 48 && code <= 57) ||
      code === 45
    ) {
      tagEnd++;
      continue;
    }
    break;
  }
  return { name: text.slice(1, tagEnd), tagEnd };
}

/**
 * Map a UTF-16 source offset to its original position.
 *
 * @param text - Source-preserved text, including its original line endings.
 * @param offset - Offset within the text.
 * @param base - Original one-based position of the text.
 * @returns The position after accounting for LF, CRLF, and CR line endings.
 */
export function sourcePositionAt(text: string, offset: number, base: Position): Position {
  let { line } = base;
  let { column } = base;
  for (let index = 0; index < offset; index++) {
    if (text[index] === "\r") {
      if (text[index + 1] === "\n" && index + 1 < offset) index++;
      line++;
      column = 1;
    } else if (text[index] === "\n") {
      line++;
      column = 1;
    } else {
      column++;
    }
  }
  return { line, column };
}

/** Finds the first line boundary in a tag block. */
function firstLineEnd(text: string): number {
  let end = text.length;
  for (const ending of ["\r", "\n"]) {
    const offset = text.indexOf(ending);
    if (offset !== -1 && offset < end) end = offset;
  }
  return end;
}

/** Returns the first-line argument after a tag name, excluding prose after a divider. */
function authoredTagArgument(block: DocCommentBlock, tagEnd: number): string {
  const end = firstLineEnd(block.text);
  return block.text.slice(tagEnd, block.header?.argumentEnd ?? end).trim();
}

/** Returns the first-line header through its argument and inline metadata. */
function authoredTagHeaderText(block: DocCommentBlock): string {
  const end = block.header?.dividerStart ?? firstLineEnd(block.text);
  return block.text.slice(0, end);
}

/** Returns prose after the first-line divider or any continuation lines. */
function authoredTagProseText(block: DocCommentBlock): string {
  const end = firstLineEnd(block.text);
  if (block.header) return block.text.slice(block.header.proseStart);
  const lineEndingLength =
    block.text[end] === "\r" && block.text[end + 1] === "\n" ? 2 : block.text[end] ? 1 : 0;
  return block.text.slice(end + lineEndingLength);
}

/** Merges overlapping inline-code and fenced-code ranges for the candidate scanner. */
function protectedAuthoredCodeRanges(text: string): Array<{ start: number; end: number }> {
  const ranges = [...inlineCodeRanges(text), ...fencedProseRanges(text)].sort(
    (left, right) => left.start - right.start || left.end - right.end,
  );
  const merged: Array<{ start: number; end: number }> = [];
  for (const range of ranges) {
    const previous = merged.at(-1);
    if (previous && range.start <= previous.end) {
      previous.end = Math.max(previous.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

/** Finds the optional first-word kind of an `@remarks` header. */
function authoredRemarkKind(block: DocCommentBlock, tagEnd: number): string | undefined {
  const argument = authoredTagArgument(block, tagEnd);
  let firstWordEnd = argument.length;
  for (let index = 0; index < argument.length; index++) {
    if (argument[index] === " " || argument[index] === "\t") {
      firstWordEnd = index;
      break;
    }
  }
  const firstWord = argument.slice(0, firstWordEnd);
  return firstWord && !firstWord.startsWith("{@") ? firstWord : undefined;
}

/** Computes tag support and parsed remark-kind metadata. */
function authoredTagSupport(
  definition: CssDocTagDefinition | undefined,
  configuration: CssDocConfiguration,
  remarkKind: string | undefined,
): Pick<
  AuthoredDocTag,
  "known" | "enabled" | "allowMultiple" | "remarkKindKnown" | "remarkKindEnabled"
> {
  const known = definition !== undefined && definition.syntaxKind !== "inline";
  const enabled = known && configuration.isTagSupported(definition);
  return {
    known,
    enabled,
    ...(definition === undefined ? {} : { allowMultiple: definition.allowMultiple }),
    ...(remarkKind === undefined
      ? {}
      : {
          remarkKindKnown: configuration.isRemarkKindKnown(remarkKind),
          remarkKindEnabled: configuration.isRemarkKindEnabled(remarkKind),
        }),
  };
}

/** Reads the current example labels and advances only for an enabled example tag. */
function authoredExampleLabels(
  canonicalName: string | undefined,
  enabled: boolean,
  hasDivider: boolean,
  doc: ReturnType<typeof parseDocComment>,
  exampleIndex: { value: number },
): readonly string[] | undefined {
  if (canonicalName !== "example" || !enabled || !hasDivider) return undefined;
  const labels = doc.exampleLabels?.[exampleIndex.value];
  exampleIndex.value++;
  return labels;
}

/** Adds the matching effective prose body and its source range to one authored tag. */
function authoredTagProse(
  block: DocCommentBlock,
  canonicalName: string | undefined,
  raw: string,
  base: Position | undefined,
  doc: ReturnType<typeof parseDocComment>,
): AuthoredDocTag["prose"] | undefined {
  const body = doc.prose.find(
    (candidate) =>
      candidate.tag === canonicalName &&
      candidate.span.start >= block.start &&
      candidate.span.start <= block.end,
  );
  if (!body) return undefined;
  const text = canonicalName === "example" ? (body.text.split(LINE_ENDING, 1)[0] ?? "") : body.text;
  const start = base ? sourcePositionAt(raw, body.span.start, base) : undefined;
  const end = base ? sourcePositionAt(raw, body.span.start + text.length, base) : undefined;
  return {
    text,
    mode: body.mode,
    ...(start === undefined || end === undefined ? {} : { span: { start, end } }),
  };
}

/** Selects CSS-aware scanning for selector-backed tag headers. */
function authoredHeaderMetadata(
  header: string,
  canonicalName: string | undefined,
  configuration: CssDocConfiguration,
): InlineTag[] {
  return ["modifier", "part", "wrapper"].includes(canonicalName ?? "")
    ? scanSelectorHeaderMetadata(header, configuration)
    : scanInlineMetadata(header, configuration);
}

/** Collects inline candidates while respecting CSS selector-header boundaries. */
function authoredInlineCandidates(
  text: string,
  header: string,
  canonicalName: string | undefined,
  configuration: CssDocConfiguration,
): AuthoredDocTag["inlineTagCandidates"] {
  const selectorHeader = ["modifier", "part", "wrapper"].includes(canonicalName ?? "");
  const bodyStart = selectorHeader ? header.length : 0;
  const body = text.slice(bodyStart);
  const candidates = [
    ...(selectorHeader ? scanSelectorHeaderCandidates(header, configuration) : []),
    ...scanInlineTagCandidatesOutsideCode(
      body,
      protectedAuthoredCodeRanges(body),
      configuration,
    ).map((candidate) => ({
      ...candidate,
      start: candidate.start + bodyStart,
      end: candidate.end + bodyStart,
    })),
  ];
  return candidates.map(({ name, start, end }) => ({
    name,
    start,
    end,
    known: configuration.tryGetTagDefinition(name) !== undefined,
  }));
}

/** Collects source-preserving syntax and support state for one authored tag. */
function authoredDocTag(
  block: DocCommentBlock,
  raw: string,
  base: Position | undefined,
  configuration: CssDocConfiguration,
  doc: ReturnType<typeof parseDocComment>,
  exampleIndex: { value: number },
): AuthoredDocTag {
  const { name, tagEnd } = authoredDocTagName(block.text);
  const definition = configuration.tryGetTagDefinition(name);
  const canonicalName = definition?.canonicalName;
  const remarkKind = canonicalName === "remarks" ? authoredRemarkKind(block, tagEnd) : undefined;
  const support = authoredTagSupport(definition, configuration, remarkKind);
  const exampleLabels = authoredExampleLabels(
    canonicalName,
    support.enabled,
    block.header !== undefined,
    doc,
    exampleIndex,
  );
  const headerText = authoredTagHeaderText(block);
  const start = base ? sourcePositionAt(raw, block.start, base) : undefined;
  const end = base ? sourcePositionAt(raw, block.end, base) : undefined;
  const prose = authoredTagProse(block, canonicalName, raw, base, doc);
  return {
    name,
    ...(canonicalName === undefined ? {} : { canonicalName }),
    text: block.text,
    headerText,
    headerMetadata: authoredHeaderMetadata(headerText, canonicalName, configuration),
    argument: authoredTagArgument(block, tagEnd),
    proseText: authoredTagProseText(block),
    ...(prose === undefined ? {} : { prose }),
    hasDivider: block.header !== undefined,
    inlineTagCandidates: authoredInlineCandidates(
      block.text,
      headerText,
      canonicalName,
      configuration,
    ),
    ...support,
    ...(remarkKind === undefined ? {} : { remarkKind }),
    ...(exampleLabels === undefined ? {} : { exampleLabels }),
    ...(start === undefined || end === undefined ? {} : { span: { start, end } }),
  };
}

/** Collects tag syntax, configured support, and source ranges for author-side diagnostics. */
function authoredDocTags(
  doc: ReturnType<typeof parseDocComment>,
  raw: string,
  base: Position | undefined,
  configuration: CssDocConfiguration,
): AuthoredDocTag[] {
  const exampleIndex = { value: 0 };
  return doc.blocks.map((block) =>
    authoredDocTag(block, raw, base, configuration, doc, exampleIndex),
  );
}

/**
 * Scan a doc comment's raw text (PostCSS `Comment.text`, still `*`-line-prefixed) for `@modifier`/
 * `@part` tag-opening lines, deriving each one's name via the same grammar used to parse its
 * description. Uses the *raw* text (not `stripCommentFraming`'s trimmed output) so line index `i`
 * stays aligned 1:1 with `startLine + i` — trimming can drop leading blank lines and shift the offset.
 */
function scanAuthoredTagLines(
  text: string,
  startLine: number,
): { modifierLines: Map<string, SourceSpan>; partLines: Map<string, SourceSpan> } {
  const modifierLines = new Map<string, SourceSpan>();
  const partLines = new Map<string, SourceSpan>();
  const lines = text.split("\n");
  for (const [i, line] of lines.entries()) {
    const stripped = line.replace(COMMENT_LINE_PREFIX, "");
    const m = AUTHORED_MEMBER.exec(stripped);
    if (!m) continue;
    const lineNumber = startLine + i;
    const span: SourceSpan = {
      start: { line: lineNumber, column: 1 },
      end: { line: lineNumber, column: line.length + 1 },
    };
    recordAuthoredTagLine(m[1], m[2], span, modifierLines, partLines);
  }
  return { modifierLines, partLines };
}

/**
 * Follow the `var()` references in `value` through `values` to a terminal literal — the resolution a
 * browser's dev tools show. Uses a `var(--x, fallback)` fallback when `--x` is undefined, and leaves a
 * reference in place on an unknown property or a cycle (so the output degrades to the furthest it could
 * reach rather than looping).
 */
function resolveValue(
  value: string,
  values: ReadonlyMap<string, string>,
  seen: Set<string>,
): string {
  if (!value.includes("var(")) return value;
  const parsed = valueParser(value);
  parsed.walk((node, index, nodes) => {
    if (node.type !== "function" || node.value !== "var") return undefined;
    const ref = node.nodes.find((n) => n.type === "word")?.value;
    if (!ref?.startsWith("--")) return false;
    const comma = node.nodes.findIndex((n) => n.type === "div" && n.value === ",");
    const fallback =
      comma === -1 ? undefined : valueParser.stringify(node.nodes.slice(comma + 1)).trim();
    const declared = seen.has(ref) ? undefined : values.get(ref);
    const replacement =
      declared === undefined
        ? fallback === undefined
          ? undefined
          : resolveValue(fallback, values, seen)
        : resolveValue(declared, values, new Set([...seen, ref]));
    if (replacement !== undefined) {
      nodes[index] = {
        type: "word",
        value: replacement,
        sourceIndex: node.sourceIndex,
        sourceEndIndex: node.sourceEndIndex,
      };
    }
    return false; // never descend into a var()'s own arguments
  });
  return valueParser.stringify(parsed.nodes);
}

/** Whether a CSS value node is only whitespace or a comment. */
function isCssValueWhitespace(node: ReturnType<typeof valueParser>["nodes"][number]): boolean {
  return node.type === "space" || node.type === "comment";
}

/** Whether a CSS value delimiter ignores whitespace on both sides. */
function isWhitespaceInsensitiveDelimiter(
  node: ReturnType<typeof valueParser>["nodes"][number],
): boolean {
  return node.type === "div" && (node.value === "," || node.value === "/");
}

/** Serializes one value node while normalizing nested CSS functions. */
function normalizedCssValueNode(node: ReturnType<typeof valueParser>["nodes"][number]): string {
  if (node.type === "function") {
    return `${node.value}(${normalizeCssValueNodes(node.nodes)})`;
  }
  return node.type === "string" ? valueParser.stringify(node) : node.value;
}

/** Whether adjacent CSS tokens need one whitespace separator. */
function hasCssTokenSeparator(output: string, token: string): boolean {
  return Boolean(
    output && !output.endsWith("(") && !output.endsWith("[") && token !== ")" && token !== "]",
  );
}

/** Normalizes insignificant whitespace in a custom property's CSS initial value. */
function normalizeCssValueNodes(nodes: ReturnType<typeof valueParser>["nodes"]): string {
  const state = { result: "", pendingSpace: false };
  for (const node of nodes) {
    appendNormalizedCssValueNode(state, node);
  }
  return state.result.trimEnd();
}

/** Appends one CSS value node while preserving necessary token separation. */
function appendNormalizedCssValueNode(
  state: { result: string; pendingSpace: boolean },
  node: ReturnType<typeof valueParser>["nodes"][number],
): void {
  if (isCssValueWhitespace(node)) {
    state.pendingSpace = true;
    return;
  }
  if (isWhitespaceInsensitiveDelimiter(node)) {
    state.result = state.result.trimEnd() + node.value;
    state.pendingSpace = false;
    return;
  }
  if ("before" in node && node.before) state.pendingSpace = true;
  const token = normalizedCssValueNode(node);
  if (state.pendingSpace && hasCssTokenSeparator(state.result, token)) state.result += " ";
  state.result += token;
  state.pendingSpace = node.type === "div" && Boolean(node.after);
}

/** Normalizes insignificant whitespace in a custom property's CSS initial value. */
export function normalizeCssPropertyValue(value: string): string {
  return normalizeCssValueNodes(valueParser(value).nodes).trim();
}

/**
 * A queryable view over parsed records and, when available, their source spans.
 *
 * Member-list methods return an empty array when the record is unknown. Structure methods return
 * `undefined` when the record or structure is absent. Name lookups use record names; class lookups
 * accept a base class with or without a leading dot.
 */
export class CssDocIndex {
  /** Source filename attached to returned locations, when supplied. */
  readonly file?: string;
  /** Indexed records in input order. */
  readonly records: readonly RecordInfo[];
  /** The modifier matcher for this index's convention — how members are matched and rendered. */
  readonly matcher: ModifierMatcher;
  /** Every custom property's effective value (`--x: value` declarations and `@property` initial-values). */
  readonly customPropertyValues: ReadonlyMap<string, string>;
  /** The precedence model when multiple records define the same modifier. */
  readonly globalPrecedence: "base" | "global";
  /** Release-stage names active when the model was parsed. */
  readonly releaseStages: ReadonlySet<string>;
  private readonly byName = new Map<string, RecordInfo>();
  private readonly allByName = new Map<string, RecordInfo[]>();
  private readonly byClass = new Map<string, RecordInfo>();

  constructor(
    records: RecordInfo[],
    file?: string,
    matcher?: ModifierMatcher,
    customPropertyValues: ReadonlyMap<string, string> = new Map(),
    globalPrecedence: "base" | "global" = "base",
    releaseStages: readonly string[] = DEFAULT_RELEASE_STAGES,
  ) {
    this.records = records;
    this.file = file;
    this.matcher = matcher ?? new ModifierMatcher(DEFAULT_MODIFIER_CONVENTION);
    this.customPropertyValues = customPropertyValues;
    this.globalPrecedence = globalPrecedence;
    this.releaseStages = new Set(releaseStages);
    for (const record of records) {
      this.byName.set(record.entry.name, record);
      const matches = this.allByName.get(record.entry.name);
      if (matches) matches.push(record);
      else this.allByName.set(record.entry.name, [record]);
      this.byClass.set(stripDot(record.entry.className), record);
    }
  }

  /**
   * A custom property's declared value and its fully resolved value — following `var()` references
   * through the index to a terminal literal, the way browser dev tools do. `resolved` is omitted when
   * nothing was followed (no `var()`, or the chain couldn't be resolved further).
   *
   * @param name - Custom-property name, including `--`.
   * @returns The declared and, if different, resolved values; an empty object when unknown.
   */
  resolveCustomProperty(name: string): {
    /** Value stored for the property, if present. */
    declared?: string;
    /** Value after resolving references, if it differs from the declared value. */
    resolved?: string;
  } {
    const declared = this.customPropertyValues.get(name);
    if (declared === undefined) return {};
    const resolved = resolveValue(declared, this.customPropertyValues, new Set([name]));
    return { declared, resolved: resolved === declared ? undefined : resolved };
  }

  /** Every documented record's model entry. */
  get entries(): CssDocEntry[] {
    return this.records.map((r) => r.entry);
  }

  /**
   * Look up a record by its base class.
   *
   * @param className - Base class, with or without a leading dot.
   * @returns The matching record, or `undefined` if none exists.
   */
  componentForClass(className: string): CssDocEntry | undefined {
    return this.byClass.get(stripDot(className))?.entry;
  }

  /** The full {@link RecordInfo} for a record name. */
  recordInfo(name: string): RecordInfo | undefined {
    return this.byName.get(name);
  }

  /** All records with a name, preserving duplicates and input order. */
  recordsForName(name: string): readonly RecordInfo[] {
    return [...(this.allByName.get(name) ?? [])];
  }

  /** The modifiers documented on the named record. */
  modifiersFor(name: string): CssModifier[] {
    return this.byName.get(name)?.entry.modifiers ?? [];
  }

  /** The selector-derived parts documented on the named record. */
  partsFor(name: string): CssPart[] {
    return this.byName.get(name)?.entry.parts ?? [];
  }

  /** The shadow parts documented on the named record. */
  shadowPartsFor(name: string): CssPart[] {
    return this.byName.get(name)?.entry.shadowParts ?? [];
  }

  /** The custom properties declared by the named record, not properties it consumes. */
  customPropertiesFor(name: string): CssPropertyDeclared[] {
    return this.byName.get(name)?.entry.cssPropertiesDeclared ?? [];
  }

  /** The custom functions documented on the named record. */
  functionsFor(name: string): CssFunction[] {
    return this.byName.get(name)?.entry.functions ?? [];
  }

  /** The states documented on the named record. */
  statesFor(name: string): CssState[] {
    return this.byName.get(name)?.entry.states ?? [];
  }

  /** The conditions documented on the named record. */
  conditionsFor(name: string): CssCondition[] {
    return this.byName.get(name)?.entry.conditions ?? [];
  }

  /** The animations documented on the named record. */
  animationsFor(name: string): CssAnimation[] {
    return this.byName.get(name)?.entry.animations ?? [];
  }

  /** The named record's structure tree, if present. */
  structureFor(name: string): StructureNode[] | undefined {
    return this.byName.get(name)?.entry.structure;
  }

  /** The named record's alternative structure trees, if present. */
  structureVariantsFor(name: string): StructureVariant[] | undefined {
    return this.byName.get(name)?.entry.structureVariants;
  }

  /**
   * Finds a modifier by its CSS member name, honoring global precedence.
   *
   * @param base - Record base class, with or without a leading dot.
   * @param wanted - Modifier class token or attribute expression.
   * @returns The matching modifier, including its documentation name.
   */
  modifierFor(base: string, wanted: string): CssModifier | undefined {
    const normalized = this.matcher.normalizeMember(wanted);
    const matches = (modifier: CssModifier): boolean => {
      const name = modifier.selector ? splitModifierArg(modifier.selector).name : modifier.name;
      return this.matcher.matchesModifier(this.matcher.normalizeMember(name), normalized);
    };
    const baseModifier = this.byClass.get(stripDot(base))?.entry.modifiers.find(matches);
    let globalModifier: CssModifier | undefined;
    for (const record of this.records) {
      if (!record.entry.global) continue;
      globalModifier = record.entry.modifiers.find(matches);
      if (globalModifier) break;
    }
    return this.globalPrecedence === "global"
      ? (globalModifier ?? baseModifier)
      : (baseModifier ?? globalModifier);
  }

  /**
   * Whether `modifier` (a class token or attribute expression) is a documented modifier of `base` —
   * an exact match, or an instance of a documented `*` family (`-icon-arrow` → `-icon-*`).
   * Checks both base-specific modifiers and global modifiers.
   *
   * @param base - Record base class, with or without a leading dot.
   * @param modifier - Modifier class token or attribute expression.
   * @returns Whether a matching base-specific or global modifier exists.
   */
  isModifier(base: string, modifier: string): boolean {
    return this.modifierFor(base, this.matcher.normalizeMember(modifier)) !== undefined;
  }

  /**
   * Find deprecation information for a modifier, including a matching `*` family. Checks both
   * base-specific and global modifiers, applying {@link globalPrecedence} on conflicts.
   *
   * @param base - Record base class, with or without a leading dot.
   * @param modifier - Modifier class token or attribute expression.
   * @returns The selected modifier's deprecation information, or `undefined`.
   */
  deprecationOf(base: string, modifier: string): CssModifier["deprecated"] {
    return this.modifierFor(base, this.matcher.normalizeMember(modifier))?.deprecated;
  }

  /**
   * Find a modifier's alias mapping. Checks both base-specific and global modifiers, applying
   * {@link globalPrecedence} on conflicts.
   *
   * @param base - Record base class, with or without a leading dot.
   * @param modifier - Modifier class token or attribute expression.
   * @returns The selected modifier's alias mapping, or `undefined`.
   */
  aliasOf(base: string, modifier: string): CssModifier["alias"] {
    return this.modifierFor(base, this.matcher.normalizeMember(modifier))?.alias;
  }

  /** Every declared custom property, paired with the record that declares it (for `var(...)` completion). */
  allCustomProperties(): Array<{
    /** Declared custom property. */
    property: CssPropertyDeclared;
    /** Name of the record declaring the property. */
    record: string;
  }> {
    return this.records.flatMap((r) =>
      r.entry.cssPropertiesDeclared.map((property) => ({ property, record: r.entry.name })),
    );
  }

  /** Every custom function, paired with its record. */
  allFunctions(): Array<{
    /** Documented custom function. */
    fn: CssFunction;
    /** Name of the record containing the function. */
    record: string;
  }> {
    return this.records.flatMap((r) =>
      r.entry.functions.map((fn) => ({ fn, record: r.entry.name })),
    );
  }

  /**
   * Find a record or member's definition location. For records, the rule span takes precedence over
   * the record span.
   *
   * @param name - Record name.
   * @param key - Member key from {@link memberKey}, or `record` (the default) for the record itself.
   * @returns The location, or `undefined` if the record or span is unknown.
   */
  location(name: string, key = "record"): Location | undefined {
    const record = this.byName.get(name);
    if (!record) return undefined;
    let span: SourceSpan | undefined;
    if (key === "record") {
      // For definitions, prefer the rule span; fall back to the main span (which is the doc comment span)
      span = record.ruleSpan ?? record.span;
    } else {
      span = record.memberSpans.get(key);
    }
    return span ? { file: this.file, span } : undefined;
  }

  /** A stable, serializable snapshot. */
  toManifest(): CssDocManifest {
    return { version: 1, file: this.file, entries: this.entries };
  }
}

/**
 * Build an index from a model snapshot (no source spans). `matcher` defaults to BEM when omitted —
 * pass the governing scope's own `index.matcher` when merging in provider/sibling entries, so a
 * non-BEM project's modifier convention (rscss, attribute, …) still applies to the merged index.
 *
 * @param entries - Records to index in the given order.
 * @param file - Optional filename stored in the index and its manifest.
 * @param globalPrecedence - Whether a base or global modifier wins on conflict; defaults to `base`.
 * @param matcher - Modifier matcher for the governing scope; defaults to BEM.
 * @returns An index without source spans or collected custom-property values.
 */
export function indexFromEntries(
  entries: CssDocEntry[],
  file?: string,
  globalPrecedence: "base" | "global" = "base",
  matcher?: ModifierMatcher,
): CssDocIndex {
  const records: RecordInfo[] = entries.map((entry) => ({
    entry,
    memberSpans: new Map(),
    cssPropertyRegistrations: new Map(),
    authoredModifiers: new Set(),
    authoredParts: new Map(),
    authoredShadowParts: new Set(),
    authoredModifierLines: new Map(),
    authoredPartLines: new Map(),
    selectorText: "",
    propertyValues: new Map(),
    resetValueUsages: [],
  }));
  return new CssDocIndex(records, file, matcher, new Map(), globalPrecedence);
}

/** Extends record metadata with source occurrences collected during the CSS pass. */
interface Build extends RecordInfo {
  selectorSources: string[];
  cssPropertyRegistrations: NonNullable<RecordInfo["cssPropertyRegistrations"]>;
  scopeOccurrences: ScopeOccurrence[];
  mediaOccurrences: MediaOccurrence[];
  containerOccurrences: ContainerOccurrence[];
  supportsOccurrences: SupportsOccurrence[];
}

/** Collects selector-derived member spans and record selector text. */
function scanSelector(node: Rule, build: Build, base: string, matcher: ModifierMatcher): void {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const customState = new RegExp(
    CSSDOC_CUSTOM_STATE_SELECTOR,
    "gu",
  ) as typeof CSSDOC_CUSTOM_STATE_SELECTOR;
  const shadowPart = new RegExp(
    CSSDOC_SHADOW_PART_SELECTOR,
    "gu",
  ) as typeof CSSDOC_SHADOW_PART_SELECTOR;
  const pseudo = new RegExp(
    CSSDOC_SCANNED_PSEUDO_SELECTOR,
    "gu",
  ) as typeof CSSDOC_SCANNED_PSEUDO_SELECTOR;
  const attributeState = new RegExp(
    CSSDOC_ATTRIBUTE_STATE_SELECTOR,
    "gu",
  ) as typeof CSSDOC_ATTRIBUTE_STATE_SELECTOR;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  const set = (key: string): void => setMemberSpan(build, key, node);
  const baseNoDot = stripDot(base);
  build.selectorText += ` ${node.selector}`;
  build.selectorSources.push(node.selector);
  if (`.${stripDot(node.selector.trim())}` === base) build.ruleSpan ??= spanOf(node);
  for (const selector of node.selectors) {
    scanSelectorMembers(selector, baseNoDot, matcher, set, {
      customState,
      attributeState,
      pseudo,
      shadowPart,
    });
  }
}

/** Collects each selector member span from one selector branch. */
function scanSelectorMembers(
  selector: string,
  base: string,
  matcher: ModifierMatcher,
  set: (key: string) => void,
  patterns: {
    customState: typeof CSSDOC_CUSTOM_STATE_SELECTOR;
    attributeState: typeof CSSDOC_ATTRIBUTE_STATE_SELECTOR;
    pseudo: typeof CSSDOC_SCANNED_PSEUDO_SELECTOR;
    shadowPart: typeof CSSDOC_SHADOW_PART_SELECTOR;
  },
): void {
  for (const state of selector.matchAll(patterns.customState)) {
    set(memberKey("state", state[1]));
  }
  for (const state of selector.matchAll(patterns.attributeState)) {
    set(memberKey("state", attributeStateName(state)));
  }
  for (const state of matcher.pseudoStatesIn(selector)) set(memberKey("state", state.name));
  for (const part of selector.matchAll(patterns.shadowPart)) {
    set(memberKey("shadow-part", part[1]));
  }
  for (const pseudo of matcher.pseudoElementsIn(selector)) {
    set(memberKey("pseudo-element", pseudo.name));
  }
  scanBareSelector(selector.replaceAll(patterns.pseudo, ""), base, matcher, set);
}

/** Builds the normalized identity for a matched attribute state. */
function attributeStateName(match: RegExpMatchArray): string {
  const name = match.groups?.name;
  const value = match.groups?.value;
  if (!name || value === undefined) {
    throw new Error("Attribute-state selector pattern is missing a capture.");
  }
  return `${name}=${value.replaceAll(/^["']|["']$/gu, "")}`;
}

/** Collects modifier, part, and state spans from a pseudo-stripped selector. */
function scanBareSelector(
  bare: string,
  base: string,
  matcher: ModifierMatcher,
  set: (key: string) => void,
): void {
  const modNames = new Set<string>();
  for (const mod of matcher.modifiersIn(bare, base)) {
    modNames.add(mod.name);
    set(memberKey("modifier", mod.name));
  }
  for (const el of matcher.elementsIn(bare, base)) {
    set(memberKey("part", el.name));
    for (const m of el.modifiers) set(memberKey("modifier", m.name));
  }
  for (const st of matcher.statesIn(bare.replaceAll(ATTRIBUTE_SELECTOR, ""), base)) {
    set(memberKey("state", st.name));
  }
  for (const p of bare.matchAll(CLASS_REF)) {
    if (!modNames.has(p[1])) set(memberKey("part", p[1]));
  }
}

/** Stores the first source span for a member key. */
function setMemberSpan(build: Build, key: string, node: ChildNode): void {
  const span = spanOf(node);
  if (span && !build.memberSpans.has(key)) build.memberSpans.set(key, span);
}

/** Collects property values and reset-like declaration usage spans. */
function scanDeclarations(node: Rule, build: Build): void {
  for (const child of node.nodes ?? []) {
    if (child.type !== "decl") continue;
    const property = child.prop.trim();
    const value = child.value.trim();
    const values = build.propertyValues.get(property) ?? new Set<string>();
    values.add(value);
    build.propertyValues.set(property, values);
    if (RESET_VALUE.test(value)) {
      build.resetValueUsages.push({ property, value, span: spanOf(child) });
    }
  }
}

/** Collects supported condition occurrences and at-rule member spans. */
function scanAtRule(node: AtRule, build: Build, inStyleRule: boolean): void {
  const name = node.name.toLowerCase();
  if (
    ["scope", "media", "container", "supports"].includes(name) &&
    node.nodes &&
    containsStyleRule(node.nodes, inStyleRule)
  ) {
    const span = spanOf(node);
    const occurrence = { prelude: node.params, ...(span ? { span } : {}) };
    if (name === "scope") build.scopeOccurrences.push(occurrence);
    else if (name === "media") build.mediaOccurrences.push(occurrence);
    else if (name === "container") build.containerOccurrences.push(occurrence);
    else if (name === "supports") build.supportsOccurrences.push(occurrence);
  }
  scanAtRuleMember(node, build);
}

/** Records a source span for each comma-separated layer name. */
function scanLayerMembers(node: AtRule, build: Build): void {
  for (const raw of node.params.split(",")) {
    const layer = raw.trim();
    if (layer) setMemberSpan(build, memberKey("layer", layer), node);
  }
}

/** Maps a supported at-rule to its index member key. */
function atRuleMemberKey(node: AtRule): string | undefined {
  if (node.name === "property") return memberKey("property", node.params.trim());
  if (node.name === "function") {
    const fn = CUSTOM_FUNCTION.exec(node.params.trim());
    return fn ? memberKey("function", fn[1]) : undefined;
  }
  if (node.name === "keyframes") return memberKey("animation", node.params.trim());
  if (node.name === "container" || node.name === "supports" || node.name === "media") {
    return memberKey("condition", `${node.name}:${node.params.trim()}`);
  }
  return undefined;
}

/** Records member spans for layer and other indexed at-rules. */
function scanAtRuleMember(node: AtRule, build: Build): void {
  if (node.name === "property") {
    build.cssPropertyRegistrations.set(node.params.trim(), readCssPropertyDescriptors(node));
  }
  if (node.name === "layer") {
    scanLayerMembers(node, build);
    return;
  }
  const key = atRuleMemberKey(node);
  if (key) setMemberSpan(build, key, node);
}

/** Scan a record's nodes for member spans, recording each member's first occurrence. */
function scanNodes(
  nodes: ChildNode[],
  build: Build,
  base: string,
  matcher: ModifierMatcher,
  inStyleRule = false,
): void {
  for (const node of nodes) {
    if (node.type === "rule") {
      scanSelector(node, build, base, matcher);
      scanDeclarations(node, build);
      if (node.nodes !== undefined) scanNodes(node.nodes, build, base, matcher, true);
    } else if (node.type === "atrule") {
      scanAtRule(node, build, inStyleRule);
      if (node.nodes) scanNodes(node.nodes, build, base, matcher, inStyleRule);
    }
  }
}

/** Creates a source-aware record build from its parsed entry and doc comment. */
function createBuild(
  entry: CssDocEntry,
  node: Comment,
  configuration?: CssDocConfiguration,
): Build {
  const raw = node.toString();
  const activeConfiguration = configuration ?? new CssDocConfiguration();
  const doc = parseDocComment(raw, activeConfiguration);
  const { modifierLines, partLines } = scanAuthoredTagLines(
    node.text,
    spanOf(node)?.start.line ?? 1,
  );
  const docSpan = spanOf(node);
  const sourceBase = docSpan?.start;
  const prelude = docCommentPreludeRange(raw, doc.blocks);
  return {
    entry,
    span: docSpan,
    docCommentSpan: docSpan,
    ...(prelude && sourceBase
      ? {
          docPreludeSpan: {
            start: sourcePositionAt(raw, prelude.start, sourceBase),
            end: sourcePositionAt(raw, prelude.end, sourceBase),
          },
        }
      : {}),
    authoredDocTags: authoredDocTags(doc, raw, sourceBase, activeConfiguration),
    memberSpans: new Map(),
    cssPropertyRegistrations: new Map(),
    scopeOccurrences: [],
    mediaOccurrences: [],
    containerOccurrences: [],
    supportsOccurrences: [],
    authoredModifiers: new Set(doc.modifiers.keys()),
    authoredParts: new Map(
      [...doc.parts.keys()].map((n) => [n, doc.partSelectors.get(n) ?? `.${n}`]),
    ),
    authoredShadowParts: new Set(doc.cssParts.keys()),
    authoredModifierLines: modifierLines,
    authoredPartLines: partLines,
    selectorText: "",
    selectorSources: [],
    propertyValues: new Map(),
    resetValueUsages: [],
  };
}

/** Combines a parsed entry with collected spans and authored-member metadata. */
function recordFromBuild(
  entry: CssDocEntry,
  build: Build | undefined,
  customParser: boolean,
): RecordInfo {
  return {
    entry,
    ...sourceSpansFromBuild(build),
    ...occurrencesFromBuild(build, customParser),
    ...authoredFromBuild(build),
    ...recordDataFromBuild(build),
  };
}

/** Returns source spans collected for a CSS record build. */
function sourceSpansFromBuild(build: Build | undefined) {
  return {
    span: build?.span,
    docCommentSpan: build?.docCommentSpan,
    docPreludeSpan: build?.docPreludeSpan,
    authoredDocTags: build?.authoredDocTags,
    selectorSources: build?.selectorSources,
    ruleSpan: build?.ruleSpan,
    memberSpans: build?.memberSpans ?? new Map<string, SourceSpan>(),
  };
}

/** Returns condition occurrences only when the native parser collected them. */
function occurrencesFromBuild(build: Build | undefined, customParser: boolean) {
  if (!build || customParser) return {};
  return {
    scopeOccurrences: build.scopeOccurrences,
    mediaOccurrences: build.mediaOccurrences,
    containerOccurrences: build.containerOccurrences,
    supportsOccurrences: build.supportsOccurrences,
  };
}

/** Returns selector and declaration data collected for a CSS record build. */
function recordDataFromBuild(build: Build | undefined) {
  return {
    selectorText: build?.selectorText ?? "",
    propertyValues: build?.propertyValues ?? new Map<string, Set<string>>(),
    resetValueUsages: build?.resetValueUsages ?? [],
    cssPropertyRegistrations: build?.cssPropertyRegistrations ?? new Map(),
  };
}

/** Returns authored member metadata or empty collections when unavailable. */
function authoredFromBuild(build: Build | undefined) {
  return {
    authoredModifiers: build?.authoredModifiers ?? new Set<string>(),
    authoredParts: build?.authoredParts ?? new Map<string, string>(),
    authoredShadowParts: build?.authoredShadowParts ?? new Set<string>(),
    authoredModifierLines: build?.authoredModifierLines ?? new Map<string, SourceSpan>(),
    authoredPartLines: build?.authoredPartLines ?? new Map<string, SourceSpan>(),
  };
}

/** Groups parsed entries by name while preserving duplicate record order. */
function entryQueues(entries: CssDocEntry[]): Map<string, CssDocEntry[]> {
  return Map.groupBy(entries, (entry) => entry.name);
}

/** Starts a record build when a comment matches the next parsed record. */
function buildForComment(
  node: ChildNode,
  css: string,
  queues: Map<string, CssDocEntry[]>,
  builds: Map<CssDocEntry, Build>,
  configuration?: CssDocConfiguration,
): Build | undefined {
  if (node.type !== "comment" || !isCssDocComment(node, css)) return undefined;
  const name = recordNameOf(node.toString(), configuration);
  if (!name) return undefined;
  const entry = queues.get(name)?.shift();
  if (!entry) return undefined;
  const build = createBuild(entry, node, configuration);
  builds.set(entry, build);
  return build;
}

/** Associates parsed entries with source comments and scans their CSS nodes. */
function collectBuilds(
  root: ReturnType<typeof parsePostcss>,
  css: string,
  entries: CssDocEntry[],
  matcher: ModifierMatcher,
  configuration?: CssDocConfiguration,
): Map<CssDocEntry, Build> {
  const queues = entryQueues(entries);
  const builds = new Map<CssDocEntry, Build>();
  let current: Build | undefined;
  for (const node of root.nodes) {
    const build = buildForComment(node, css, queues, builds, configuration);
    if (build) {
      current = build;
      continue;
    }
    if (current) scanNodes([node], current, current.entry.className, matcher);
  }
  return builds;
}

/**
 * Build an index from CSS, with source spans. Parses the model via `@cssdoc/core`, then makes a second
 * PostCSS pass to locate each record and member.
 *
 * @param css - The CSS source.
 * @param options - `file` (attached to locations) and `configuration` (custom tags).
 * @returns The index.
 */
export function createIndex(
  css: string,
  options: {
    file?: string;
    configuration?: CssDocConfiguration;
    modifierConvention?: ModifierConventionInput;
    /** The PostCSS parser (inject a dialect parser for `.scss`/`.less`; default `postcss.parse`). */
    parse?: (css: string) => ReturnType<typeof parsePostcss>;
    /** Leave documentation inheritance unresolved for a project-wide pass. */
    deferInheritance?: boolean;
  } = {},
): CssDocIndex {
  const matcher = new ModifierMatcher(
    resolveModifierConvention(
      options.modifierConvention ?? options.configuration?.modifierConvention,
    ),
  );
  const entries = parseCssDocs(css, {
    configuration: options.configuration,
    modifierConvention: options.modifierConvention,
    parse: options.parse,
    fileName: options.file,
    deferInheritance: options.deferInheritance,
  });
  const root = (options.parse ?? parsePostcss)(css);
  const builds = collectBuilds(root, css, entries, matcher, options.configuration);

  const records = entries.map((entry) =>
    recordFromBuild(entry, builds.get(entry), Boolean(options.parse)),
  );

  // The custom-property value graph, for dev-tools-style `var()` resolution: seed each `@property`'s
  // `initial-value`, then let plain `--x: value` declarations (the actual assignments) win.
  const customPropertyValues = new Map<string, string>();
  root.walkAtRules("property", (at) => {
    const name = at.params.trim();
    at.walkDecls("initial-value", (d) => {
      customPropertyValues.set(name, d.value);
    });
  });
  root.walkDecls((d) => {
    if (d.prop.startsWith("--")) customPropertyValues.set(d.prop, d.value);
  });

  const globalPrecedence = options.configuration?.globalPrecedence ?? ("base" as const);

  const index = new CssDocIndex(
    records,
    options.file,
    matcher,
    customPropertyValues,
    globalPrecedence,
    options.configuration?.releaseStageNames,
  );
  applyOccurrenceTagDescriptions(index);
  return index;
}

/** Reconciles scope and condition prose with uniquely resolved CSS occurrences. */
function applyOccurrenceTagDescriptions(index: CssDocIndex): void {
  const lookup: ReferenceLookup = { workspace: { complete: true, sources: [{ index }] } };
  for (const record of index.records) {
    for (const tag of record.authoredDocTags ?? []) {
      const description = tag.prose?.text.trim();
      if (!description) continue;
      const matches = descriptionTargets(index, record, tag, lookup);
      if (matches.length === 1) matches[0].description = description;
    }
  }
}

/** Finds the model surfaces matched by an authored scope or condition tag. */
function descriptionTargets(
  index: CssDocIndex,
  record: RecordInfo,
  tag: AuthoredDocTag,
  lookup: ReferenceLookup,
): Array<{ description?: string }> {
  if (isDescriptiveScopeTag(tag)) {
    const occurrence = scopeOccurrenceForTag(index, record, tag, lookup);
    return occurrence
      ? record.entry.scopes.filter((scope) => scope.prelude === occurrence.prelude)
      : [];
  }
  if (!isDescriptiveConditionTag(tag)) return [];
  const occurrence = conditionOccurrenceForTag(record, tag, lookup);
  if (!occurrence) return [];
  const fields = conditionFields(tag.canonicalName, occurrence.prelude);
  return record.entry.conditions.filter(
    (condition) =>
      condition.type === tag.canonicalName &&
      condition.query === fields.query &&
      condition.containerName === fields.containerName,
  );
}

/** Whether a source-preserved tag is an enabled scope annotation with a prose divider. */
function isDescriptiveScopeTag(tag: AuthoredDocTag): boolean {
  return tag.canonicalName === "scope" && tag.known && tag.enabled && tag.hasDivider;
}

/** Resolves an authored scope prelude to one occurrence owned by its record. */
function scopeOccurrenceForTag(
  index: CssDocIndex,
  recordInfo: RecordInfo,
  tag: AuthoredDocTag,
  lookup: ReferenceLookup,
): ScopeOccurrence | undefined {
  if (!tag.argument.trim()) {
    const sameName = index.records.filter(({ entry }) => entry.name === recordInfo.entry.name);
    return sameName.length === 1 && recordInfo.scopeOccurrences?.length === 1
      ? recordInfo.scopeOccurrences[0]
      : undefined;
  }
  const resolution = resolveScopeMemberReference(
    {
      scope: { kind: "workspace" },
      name: recordInfo.entry.name,
      member: { kind: "scope", subject: tag.argument },
    },
    lookup,
  );
  return resolution.status === "resolved" && resolution.candidate.record.record === recordInfo
    ? resolution.candidate.occurrence
    : undefined;
}

/** Whether a source-preserved tag is an enabled condition annotation with a prose divider. */
function isDescriptiveConditionTag(
  tag: AuthoredDocTag,
): tag is AuthoredDocTag & { canonicalName: "container" | "media" | "supports" } {
  return (
    (tag.canonicalName === "container" ||
      tag.canonicalName === "media" ||
      tag.canonicalName === "supports") &&
    tag.known &&
    tag.enabled &&
    tag.hasDivider
  );
}

/** Resolves a condition tag to one occurrence owned by its record. */
function conditionOccurrenceForTag(
  recordInfo: RecordInfo,
  tag: AuthoredDocTag & { canonicalName: "container" | "media" | "supports" },
  lookup: ReferenceLookup,
): ContainerOccurrence | MediaOccurrence | SupportsOccurrence | undefined {
  const reference: CssDocReference = {
    scope: { kind: "workspace" },
    name: recordInfo.entry.name,
    member: { kind: tag.canonicalName, subject: tag.argument },
  };
  const resolution =
    tag.canonicalName === "container"
      ? resolveContainerMemberReference(reference, lookup)
      : tag.canonicalName === "media"
        ? resolveMediaMemberReference(reference, lookup)
        : resolveSupportsMemberReference(reference, lookup);
  return resolution.status === "resolved" && resolution.candidate.record.record === recordInfo
    ? resolution.candidate.occurrence
    : undefined;
}

/** Converts a CSS condition prelude into the fields used by the core model. */
function conditionFields(
  type: "container" | "media" | "supports",
  prelude: string,
): { query: string; containerName?: string } {
  if (type !== "container" || !prelude || prelude.startsWith("(")) return { query: prelude };
  const separator = prelude.indexOf(" ");
  if (separator <= 0) return { query: prelude };
  return {
    containerName: prelude.slice(0, separator),
    query: prelude.slice(separator + 1).trim(),
  };
}

/**
 * Extract custom-property assignments (`--name: value`) and `var(--name, fallback)` references from
 * CSS. Parsing lives here — the CSS-parsing package — so the linters and the language server share one
 * extractor for the value-validation rules.
 *
 * @param css - The CSS source.
 * @param options - An optional CSS parser; defaults to PostCSS.
 * @returns The assignments and `var(…)` usages found.
 */
export function cssValueSites(
  css: string,
  options: { parse?: (css: string) => ReturnType<typeof parsePostcss> } = {},
): CssValueSites {
  const assignments: PropertyAssignment[] = [];
  const usages: PropertyUsage[] = [];
  const root = (options.parse ?? parsePostcss)(css);
  root.walkDecls((decl) => {
    const loc = spanOf(decl);
    if (decl.prop.startsWith("--")) {
      assignments.push({ name: decl.prop, value: decl.value, loc });
    }
    if (decl.value.includes("var(")) {
      valueParser(decl.value).walk((node) => {
        if (node.type !== "function" || node.value !== "var") return;
        const name = node.nodes.find((n) => n.type === "word")?.value;
        if (!name?.startsWith("--")) return;
        const comma = node.nodes.findIndex((n) => n.type === "div" && n.value === ",");
        const fallback =
          comma === -1 ? undefined : valueParser.stringify(node.nodes.slice(comma + 1)).trim();
        usages.push({ name, fallback: fallback || undefined, loc });
      });
    }
  });
  return { assignments, usages };
}
