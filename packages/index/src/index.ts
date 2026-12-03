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
import type { CssDocConfiguration } from "@cssdoc/core";
import {
  type CssAnimation,
  type CssCondition,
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
  DEFAULT_RELEASE_STAGES,
  DEFAULT_MODIFIER_CONVENTION,
  isPortableSourceKey,
  ModifierMatcher,
  parseCssDocs,
  resolveModifierConvention,
  splitModifierArg,
} from "@cssdoc/core";
import { parse as parsePostcss } from "postcss";

import { collectBuilds, recordFromBuild } from "./build.ts";
import { stripDot } from "./member-key.ts";
import type {
  SourceSpan,
  AuthoredDocTag,
  Location,
  ScopeOccurrence,
  MediaOccurrence,
  ContainerOccurrence,
  SupportsOccurrence,
  RecordInfo,
  CssDocManifest,
} from "./model-types.ts";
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
import { resolveValue } from "./values.ts";

export { sourcePositionAt } from "./authored.ts";
export { memberKey } from "./member-key.ts";
export { cssValueSites, normalizeCssPropertyValue } from "./values.ts";
export type {
  Position,
  SourceSpan,
  AuthoredDocTag,
  Location,
  ScopeOccurrence,
  MediaOccurrence,
  ContainerOccurrence,
  SupportsOccurrence,
  ClassUsage,
  PropertyUsage,
  PropertyAssignment,
  CssValueSites,
  MemberKind,
  RecordInfo,
  CssDocManifest,
} from "./model-types.ts";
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
