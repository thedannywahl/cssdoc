import {
  type ModifierMatcher,
  CssDocConfiguration,
  containsStyleRule,
  dynamicModifierFamilies,
  dynamicPartFamilies,
  dynamicPartModifierFamilies,
  hasDynamicAtRulePrelude,
  hasDynamicInterpolation,
  docCommentPreludeRange,
  isCssDocComment,
  parseDocComment,
  partModifierOccurrences,
  partPseudoOccurrences,
  partStateOccurrences,
  recordNameOf,
  readCssPropertyDescriptors,
  rootCompound,
  selectorClassNames,
  selectorElements,
  selectorModifiers,
  staticSelectorForRule,
  ampStaysAtScope,
  scopeMatchesBase,
  scopePreludeBase,
  segmentCssDocRecords,
  type CssDocEntry,
  type CssInterpolationRange,
} from "@cssdoc/core";
import {
  CSSDOC_ATTRIBUTE_SELECTOR,
  CSSDOC_ATTRIBUTE_STATE_SELECTOR,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  CSSDOC_CUSTOM_STATE_SELECTOR,
  CSSDOC_SCANNED_PSEUDO_SELECTOR,
  CSSDOC_SHADOW_PART_SELECTOR,
} from "@cssdoc/regex";
import {
  list,
  type parse as parsePostcss,
  type AtRule,
  type ChildNode,
  type Comment,
  type Rule,
} from "postcss";

import { authoredDocTags, scanAuthoredTagLines, sourcePositionAt } from "./authored.ts";
import {
  memberKey,
  partModifierMemberKey,
  partPseudoMemberKey,
  partStateMemberKey,
  stripDot,
} from "./member-key.ts";
import type {
  RecordInfo,
  SourceSpan,
  ScopeOccurrence,
  MediaOccurrence,
  ContainerOccurrence,
  SupportsOccurrence,
} from "./model-types.ts";
import { spanOf } from "./source-spans.ts";

/** Removes attributes before matching chained state classes. */
const ATTRIBUTE_SELECTOR = new RegExp(CSSDOC_ATTRIBUTE_SELECTOR, "gu");
/** Reuses the shared custom-function name pattern. */
const CUSTOM_FUNCTION: typeof CSSDOC_CUSTOM_FUNCTION_PREFIX = CSSDOC_CUSTOM_FUNCTION_PREFIX;
/** Recognizes reset-like CSS keywords in declaration values. */
const RESET_VALUE = /\b(?:unset|initial|inherit|revert|revert-layer)\b/u;

/** Holds mutable source facts collected for one record. */
interface Build extends RecordInfo {
  interpolations?: readonly CssInterpolationRange[];
  rootSelector?: string;
  ownScopeEligible: boolean;
  selectorSources: string[];
  cssPropertyRegistrations: NonNullable<RecordInfo["cssPropertyRegistrations"]>;
  scopeOccurrences: ScopeOccurrence[];
  mediaOccurrences: MediaOccurrence[];
  containerOccurrences: ContainerOccurrence[];
  supportsOccurrences: SupportsOccurrence[];
}

/** Collects selector-derived member spans and record selector text. */
function scanSelector(
  node: Rule,
  selectorText: string,
  selectors: readonly string[],
  build: Build,
  base: string,
  matcher: ModifierMatcher,
  ampBase?: string,
): void {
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
  build.selectorText += ` ${selectorText}`;
  build.selectorSources.push(selectorText);
  if (`.${stripDot(selectorText.trim())}` === base) build.ruleSpan ??= spanOf(node);
  for (const selector of selectors) {
    scanSelectorMembers(
      selector,
      baseNoDot,
      matcher,
      set,
      {
        customState,
        attributeState,
        pseudo,
        shadowPart,
      },
      selectedCompound(selector, build, base, matcher, ampBase),
      ampBase === baseNoDot,
    );
  }
}

/** Uses the parser's subject ownership for root surface source spans. */
function selectedCompound(
  selector: string,
  build: Build,
  base: string,
  matcher: ModifierMatcher,
  ampBase?: string,
): string | undefined {
  const rootName = stripDot(base);
  if (build.entry.className === undefined && ampBase !== rootName) return undefined;
  const modifiers =
    matcher.convention.structure === "suffix"
      ? selectorModifiers(selector, rootName, matcher).map(({ name }) => name)
      : [];
  return rootCompound(
    selector,
    rootName,
    ampBase,
    modifiers,
    !base.startsWith("."),
    build.rootSelector,
  );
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
  subject = "",
  allowScope = false,
): void {
  for (const state of subject.matchAll(patterns.customState)) {
    set(memberKey("state", state[1]));
  }
  for (const state of subject.matchAll(patterns.attributeState)) {
    set(memberKey("state", attributeStateName(state)));
  }
  for (const state of matcher.pseudoStatesIn(subject)) set(memberKey("state", state.name));
  for (const state of matcher.statesIn(
    subject.replaceAll(patterns.pseudo, "").replaceAll(ATTRIBUTE_SELECTOR, ""),
    base,
  )) {
    set(memberKey("state", state.name));
  }
  for (const part of subject.matchAll(patterns.shadowPart)) {
    set(memberKey("shadow-part", part[1]));
  }
  for (const pseudo of matcher.pseudoElementsIn(subject)) {
    set(memberKey("pseudo-element", pseudo.name));
  }
  scanBareSelector(selector, base, matcher, set, allowScope);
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
  selector: string,
  base: string,
  matcher: ModifierMatcher,
  set: (key: string) => void,
  allowScope: boolean,
): void {
  const modNames = new Set<string>();
  for (const mod of selectorModifiers(selector, base, matcher, allowScope)) {
    modNames.add(mod.name);
    set(memberKey("modifier", mod.name));
  }
  for (const el of selectorElements(selector, base, matcher)) {
    set(memberKey("part", el.name));
    for (const m of el.modifiers) set(memberKey("modifier", m.name));
  }
  for (const name of selectorClassNames(selector)) {
    if (!modNames.has(name)) set(memberKey("part", name));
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
    if (child.type !== "decl" || hasDynamicInterpolation(child, build.interpolations)) continue;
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
    const declaration = node.nodes?.find(
      (child) => child.type === "decl" && child.prop === "syntax",
    );
    const syntaxSpan = declaration && spanOf(declaration);
    build.cssPropertyRegistrations.set(node.params.trim(), {
      ...readCssPropertyDescriptors(node, build.interpolations),
      ...(syntaxSpan ? { syntaxSpan } : {}),
    });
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
  ampBase?: string,
  inScope = false,
): void {
  for (const node of nodes) {
    if (node.type === "rule") {
      scanRule(node, build, base, matcher, inStyleRule, ampBase, inScope);
    } else if (node.type === "atrule") {
      scanNestedAtRule(node, build, base, matcher, inStyleRule, ampBase, inScope);
    }
  }
}

/** Collects standalone utility modifier locations only in their owning record rules. */
function scanStandaloneModifiers(
  node: Rule,
  selectors: readonly string[],
  build: Build,
  matcher: ModifierMatcher,
): void {
  if (build.entry.kind !== "utility" || !build.entry.global) return;
  for (const selector of selectors) {
    for (const modifier of matcher.standaloneModifiersIn(selector)) {
      setMemberSpan(build, memberKey("modifier", modifier.name), node);
    }
  }
}

/** Scans one rule and carries root ownership into its nested rules. */
function scanRule(
  node: Rule,
  build: Build,
  base: string,
  matcher: ModifierMatcher,
  inStyleRule: boolean,
  ampBase: string | undefined,
  inScope: boolean,
): void {
  const selectorText = staticSelectorForRule(node, build.interpolations);
  const selectors = list.comma(selectorText);
  scanSelector(node, selectorText, selectors, build, base, matcher, ampBase);
  scanDynamicModifierSpans(node, build, base, matcher, ampBase, inStyleRule, inScope);
  const prefix = base.endsWith(build.entry.name)
    ? base.slice(1, base.length - build.entry.name.length)
    : "";
  for (const name of dynamicPartFamilies(
    node,
    build.interpolations,
    stripDot(base),
    matcher,
    inScope,
    prefix,
  )) {
    setMemberSpan(build, memberKey("part", name), node);
  }
  for (const { part, modifier } of dynamicPartModifierFamilies(
    node,
    build.interpolations,
    stripDot(base),
    matcher,
  )) {
    setMemberSpan(build, memberKey("part", part), node);
    setMemberSpan(build, memberKey("modifier", modifier.name), node);
  }
  if (!inStyleRule && !inScope) scanStandaloneModifiers(node, selectors, build, matcher);
  scanDeclarations(node, build);
  if (node.nodes === undefined) return;
  const nextBase =
    selectors.length > 0 &&
    selectors.every(
      (selector) =>
        (ampBase === stripDot(base) && ampStaysAtScope(selector)) ||
        selectedCompound(selector, build, base, matcher, ampBase) !== undefined,
    )
      ? stripDot(base)
      : undefined;
  scanNodes(node.nodes, build, base, matcher, true, nextBase, inScope);
}

/** Records source spans for wildcard modifiers derived from dynamic class nodes. */
function scanDynamicModifierSpans(
  node: Rule,
  build: Build,
  base: string,
  matcher: ModifierMatcher,
  ampBase: string | undefined,
  inStyleRule: boolean,
  inScope: boolean,
): void {
  for (const modifier of dynamicModifierFamilies(
    node,
    build.interpolations,
    stripDot(base),
    matcher,
    ampBase === stripDot(base),
    build.entry.kind === "utility" && build.entry.global === true && !inStyleRule && !inScope,
  )) {
    setMemberSpan(build, memberKey("modifier", modifier.name), node);
  }
}

/** A foreign scope doesn't lend its nesting root to the current record. */
function scanNestedAtRule(
  node: AtRule,
  build: Build,
  base: string,
  matcher: ModifierMatcher,
  inStyleRule: boolean,
  ampBase: string | undefined,
  inScope: boolean,
): void {
  const dynamicPrelude = hasDynamicAtRulePrelude(node, build.interpolations);
  if (!dynamicPrelude) scanAtRule(node, build, inStyleRule);
  if (!node.nodes) return;
  const scope = node.name === "scope";
  const nextBase = scope
    ? !dynamicPrelude && scopeMatchesBase(scopePreludeBase(node.params), stripDot(base))
      ? stripDot(base)
      : undefined
    : ampBase;
  scanNodes(node.nodes, build, base, matcher, inStyleRule, nextBase, inScope || scope);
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
    rootSelector: entry.className === undefined ? "&" : doc.fullSelector,
    ownScopeEligible: !doc.selectorHasCombinator,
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
export function recordFromBuild(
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
  const {
    authoredModifiers,
    authoredParts,
    authoredShadowParts,
    authoredModifierLines,
    authoredPartLines,
  } = build ?? {
    authoredModifiers: new Set<string>(),
    authoredParts: new Map<string, string>(),
    authoredShadowParts: new Set<string>(),
    authoredModifierLines: new Map<string, SourceSpan>(),
    authoredPartLines: new Map<string, SourceSpan>(),
  };
  return {
    authoredModifiers,
    authoredParts,
    authoredShadowParts,
    authoredModifierLines,
    authoredPartLines,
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
export function collectBuilds(
  root: ReturnType<typeof parsePostcss>,
  css: string,
  entries: CssDocEntry[],
  matcher: ModifierMatcher,
  configuration?: CssDocConfiguration,
  interpolations?: readonly CssInterpolationRange[],
  recordEndOffsets?: readonly number[],
): Map<CssDocEntry, Build> {
  const queues = entryQueues(entries);
  const builds = new Map<CssDocEntry, Build>();
  const segments = segmentCssDocRecords(
    root,
    (node) =>
      isCssDocComment(node, css) ? recordNameOf(node.toString(), configuration) : undefined,
    recordEndOffsets,
  );
  for (const segment of segments) {
    const build = buildForComment(segment.comment, css, queues, builds, configuration);
    if (build) {
      build.interpolations = interpolations;
      const base = build.entry.className ?? "&";
      scanNodes(
        segment.nodes,
        build,
        base,
        matcher,
        false,
        base === "&" ? base : undefined,
        base === "&",
      );
      scanPartSurfaceSpans(segment.nodes, build, matcher);
    }
  }
  return builds;
}

/** Records each part surface's first CSS rule using core's selector ownership. */
function scanPartSurfaceSpans(nodes: ChildNode[], build: Build, matcher: ModifierMatcher): void {
  const { parts, className } = build.entry;
  const args = [nodes, parts, matcher, build.interpolations, className === undefined] as const;
  const surfaces = [
    ...partModifierOccurrences(...args).map(({ part, modifier, rule }) => ({
      key: partModifierMemberKey(part, modifier),
      rule,
    })),
    ...partPseudoOccurrences(...args).map(({ part, name, rule }) => ({
      key: partPseudoMemberKey(part, { name }),
      rule,
    })),
    ...partStateOccurrences(...args).map(({ part, state, rule }) => ({
      key: partStateMemberKey(part, state),
      rule,
    })),
  ];
  for (const { key, rule } of surfaces) {
    if (key) setMemberSpan(build, key, rule);
  }
}
