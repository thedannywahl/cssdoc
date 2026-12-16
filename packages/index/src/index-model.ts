import {
  type CssDocConfiguration,
  type CssAnimation,
  type CssCondition,
  type CssDocReference,
  type CssDocEntry,
  type CssInterpolationRange,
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
  ModifierMatcher,
  maskLeadingBom,
  hasDynamicAtRulePrelude,
  hasDynamicInterpolation,
  parseCssDocsWithPartNames,
  parseCssDocPropertyName,
  readCssPropertyDescriptors,
  resolveModifierConvention,
  splitModifierArg,
} from "@cssdoc/core";
import { indeterminatePreludeKeys, queryKey, scopeKey, supportsKey } from "@cssdoc/core/selectors";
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
import {
  resolveContainerMemberReference,
  resolveMediaMemberReference,
  resolveScopeMemberReference,
  resolveSupportsMemberReference,
  type ReferenceLookup,
} from "./reference.ts";
import { resolveValue } from "./values.ts";

/** Returns the CSS identity of a modifier, including authored selector aliases. */
function modifierIdentity(modifier: CssModifier, matcher: ModifierMatcher): string {
  const name = modifier.selector ? splitModifierArg(modifier.selector).name : modifier.name;
  return matcher.normalizeMember(name);
}

/** Prefers a concrete modifier over a matching wildcard within one record. */
function findModifier(
  modifiers: readonly CssModifier[],
  wanted: string,
  matcher: ModifierMatcher,
): CssModifier | undefined {
  return (
    modifiers.find((modifier) => modifierIdentity(modifier, matcher) === wanted) ??
    modifiers.find(
      (modifier) =>
        (matcher.convention.structure !== "attribute" || modifier.pattern === true) &&
        matcher.matchesModifier(modifierIdentity(modifier, matcher), wanted),
    )
  );
}

/** Finds the best modifier among global records in source order. */
function findGlobalModifier(
  records: readonly RecordInfo[],
  wanted: string,
  matcher: ModifierMatcher,
): CssModifier | undefined {
  let family: CssModifier | undefined;
  for (const record of records) {
    if (!record.entry.global) continue;
    const match = findModifier(record.entry.modifiers, wanted, matcher);
    if (match && modifierIdentity(match, matcher) === wanted) return match;
    family ??= match;
  }
  return family;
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

  /**
   * Index already parsed records and retain their original order and source evidence.
   *
   * @param records - Authoring records with spans and CSS facts; no source is reparsed here.
   * @param file - Optional filename used by returned navigation locations.
   * @param matcher - Recognition convention; defaults to a matcher for BEM.
   * @param customPropertyValues - Effective values used for property hover/value-chain resolution.
   * @param globalPrecedence - Conflict preference for local versus global modifiers; defaults to base.
   * @param releaseStages - Active case-sensitive maturity vocabulary; copied into a set.
   */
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
      if (record.entry.className) this.byClass.set(stripDot(record.entry.className), record);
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
    const baseModifier = findModifier(
      this.byClass.get(stripDot(base))?.entry.modifiers ?? [],
      normalized,
      this.matcher,
    );
    const globalModifier = findGlobalModifier(this.records, normalized, this.matcher);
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
 * Build a query index from existing model entries without recovering original CSS evidence.
 *
 * This is appropriate for published models and custom integrations that already own parsing.
 * Entry-only indexes cannot reconstruct every source occurrence, selector, conditional prelude,
 * or original source span. Supply source-backed occurrence context when a resolver requires it;
 * absence is unavailable evidence rather than proof of a missing target.
 *
 * @param entries - Authoring or projected entries to index in the supplied order.
 * @param file - Optional source filename for returned locations.
 * @param globalPrecedence - Choose local or global modifiers when identities conflict; defaults to base.
 * @param matcher - Optional modifier matcher; omission uses the default convention.
 * @returns A query index over the supplied entries; this call performs no file/config discovery.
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
    /** Dynamic ranges in the source projection. */
    interpolations?: readonly CssInterpolationRange[];
    /** Exclusive source offsets ending embedded record scopes. */
    recordEndOffsets?: readonly number[];
    /** Doc-comment offsets identifying generated template roots. */
    generatedRootOffsets?: readonly number[];
  } = {},
): CssDocIndex {
  const modifierConvention =
    options.configuration?.modifierConvention ?? options.modifierConvention;
  const matcher = new ModifierMatcher(resolveModifierConvention(modifierConvention));
  const { entries, partNames } = parseCssDocsWithPartNames(css, {
    configuration: options.configuration,
    modifierConvention,
    parse: options.parse,
    fileName: options.file,
    deferInheritance: options.deferInheritance,
    interpolations: options.interpolations,
    recordEndOffsets: options.recordEndOffsets,
    generatedRootOffsets: options.generatedRootOffsets,
  });
  const root = (options.parse ?? parsePostcss)(maskLeadingBom(css));
  const builds = collectBuilds(
    root,
    css,
    entries,
    matcher,
    options.configuration,
    options.interpolations,
    options.recordEndOffsets,
  );
  const stylesheetPropertyRegistrations = collectStylesheetRegistrations(
    root,
    options.interpolations,
  );

  const records = entries.map((entry, index) => ({
    ...recordFromBuild(entry, builds.get(entry), Boolean(options.parse)),
    stylesheetPropertyRegistrations,
    cssPartNames: partNames[index],
  }));

  const customPropertyValues = collectCustomPropertyValues(root, options.interpolations);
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

/** Collects static defaults and assignments for custom-property value resolution. */
function collectCustomPropertyValues(
  root: ReturnType<typeof parsePostcss>,
  interpolations?: readonly CssInterpolationRange[],
): Map<string, string> {
  const values = new Map<string, string>();
  root.walkAtRules("property", (at) => {
    if (hasDynamicAtRulePrelude(at, interpolations)) return;
    const name = at.params.trim();
    at.walkDecls("initial-value", (d) => {
      if (hasDynamicInterpolation(d, interpolations)) return;
      values.set(name, d.value);
    });
  });
  root.walkDecls((d) => {
    if (hasDynamicInterpolation(d, interpolations)) return;
    if (d.prop.startsWith("--")) values.set(d.prop, d.value);
  });
  return values;
}

/** Collects property descriptors independently of record ownership. */
function collectStylesheetRegistrations(
  root: ReturnType<typeof parsePostcss>,
  interpolations?: readonly CssInterpolationRange[],
): NonNullable<RecordInfo["stylesheetPropertyRegistrations"]> {
  const registrations: NonNullable<RecordInfo["stylesheetPropertyRegistrations"]> = new Map();
  root.walkAtRules("property", (node) => {
    if (hasDynamicAtRulePrelude(node, interpolations)) return;
    const rawName = node.params.trim();
    const parsedName = parseCssDocPropertyName(rawName);
    const name =
      parsedName?.prefixed && parsedName.authoredName === rawName
        ? parsedName.canonicalName
        : rawName;
    registrations.set(name, readCssPropertyDescriptors(node, interpolations));
  });
  return registrations;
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
export function descriptionTargets(
  index: CssDocIndex,
  record: RecordInfo,
  tag: AuthoredDocTag,
  lookup: ReferenceLookup,
): Array<{ description?: string }> {
  if (isDescriptiveScopeTag(tag)) {
    const occurrence = scopeOccurrenceForTag(index, record, tag, lookup);
    return occurrence
      ? matchingPreludeTargets(
          record.entry.scopes,
          occurrence.prelude,
          scopeKey,
          (scope) => scope.prelude,
        )
      : [];
  }
  if (!isDescriptiveConditionTag(tag)) return [];
  const occurrence = conditionOccurrenceForTag(record, tag, lookup);
  if (!occurrence) return [];
  const type = tag.canonicalName;
  return matchingPreludeTargets(
    record.entry.conditions.filter((condition) => condition.type === type),
    occurrence.prelude,
    (prelude) => (type === "supports" ? supportsKey(prelude) : queryKey(prelude, type)),
    (condition) =>
      condition.containerName ? `${condition.containerName} ${condition.query}` : condition.query,
    type,
  );
}

/** Match only when every model prelude has a known canonical identity. */
function matchingPreludeTargets<T>(
  candidates: T[],
  prelude: string,
  normalize: (value: string) => ReturnType<typeof scopeKey | typeof queryKey | typeof supportsKey>,
  subject: (candidate: T) => string,
  kind?: CssCondition["type"],
): T[] {
  const key = normalize(prelude);
  if (key.status !== "valid") return [];
  const matches: T[] = [];
  for (const candidate of candidates) {
    const candidateKey = normalize(subject(candidate));
    if (candidateKey.status !== "valid") return [];
    if (candidateKey.key === key.key) matches.push(candidate);
    else if (indeterminatePreludeKeys(candidateKey, key, kind)) return [];
  }
  return matches;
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
    const sameName = index
      .recordsForName(recordInfo.entry.name)
      .filter(({ entry }) => entry.kind === recordInfo.entry.kind);
    return sameName.length === 1 && recordInfo.scopeOccurrences?.length === 1
      ? recordInfo.scopeOccurrences[0]
      : undefined;
  }
  const resolution = resolveScopeMemberReference(
    {
      scope: { kind: "workspace" },
      name: recordInfo.entry.name,
      kind: recordInfo.entry.kind,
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
    kind: recordInfo.entry.kind,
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
