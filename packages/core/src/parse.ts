/**
 * The PostCSS-based parser: turn a CSS string into a {@link CssDocEntry}[] documentation model.
 *
 * It is AST-first — the machine facts (base class, modifiers, parts, consumed/declared custom
 * properties, custom functions, animations, cascade layers, conditional-support blocks, states, and
 * deprecated-alias links) are derived from the actual selectors and at-rules, so they can't drift from
 * the shipping CSS. Authored `/** … *\/` doc comments (parsed by {@link parseDocComment}) supply only
 * prose (summaries, descriptions) and demo/see links, and delimit one component from the next.
 *
 * @module
 */
import {
  LEADING_DOT as REGEX_LEADING_DOT,
  ASTERISK_CHAR,
  DOC_COMMENT_START_TEXT,
  DASH,
  DOT_CHAR,
} from "@cssdoc/regex";
import { HTML_ELEMENT_NAMES } from "@cssdoc/spec";
import { parse as parsePostcss, type ChildNode, type Root } from "postcss";

import { collectDocCommentBlocks } from "./blocks.ts";
import { CssDocConfiguration, type InlineCommentMode } from "./configuration.ts";
import { customBlockFields } from "./custom-block-model.ts";
import { assertCustomBlockConfiguration } from "./custom-block-permissions.ts";
import { parseElementToken } from "./element.ts";
import { parseDocCommentBlocks } from "./full-grammar.ts";
import {
  structureSelectorOccurrences,
  type DocSurfaceDeclaration,
  type ParsedDoc,
} from "./grammar.ts";
import { recordNameOfBlocks } from "./grammar/record.ts";
import { resolveDocumentationInheritance } from "./inheritance.ts";
import { hasDynamicRuleSelector, validateInterpolationRanges } from "./interpolation.ts";
import type {
  CssDocEntry,
  CssElementConstraints,
  CssElementProfile,
  CssPropertyDeclared,
  CssSource,
  ParseOptions,
} from "./model.ts";
import { ModifierMatcher, resolveModifierConvention } from "./modifier.ts";
import { collect, createCollected, type Collected } from "./parse/collectors.ts";
import { collectPartModifiers } from "./parse/part-modifiers.ts";
import { collectPartPseudos } from "./parse/part-pseudos.ts";
import { collectPartStates } from "./parse/part-states.ts";
import {
  mergeRegistrations,
  registrationRegion,
  stylesheetRegistrations,
} from "./parse/registrations.ts";
import {
  mergeAuthoredModifiers,
  mergeAuthoredRelationships,
  mergeAuthoredEffects,
  mergePartDescriptions,
  mergeDirectDescriptions,
  mergePseudoDescriptions,
  mergeStateDescriptions,
  mergePropertyDescriptions,
  mergeConditionDescriptions,
  mergeScopeDescriptions,
  entryConsumedTokens,
  applyWrapperDescriptions,
} from "./parse/surfaces.ts";
import { isStandalonePartUnion, selectorPartCandidates } from "./part-identity.ts";
import { segmentCssDocRecords } from "./record-segments.ts";
import {
  createSelectorSubjectMatcher,
  matchSelectorSubject,
  selectorKey,
  type SelectorSubjectMatcher,
} from "./selector-normalization.ts";
import { maskLeadingBom } from "./source.ts";

/** Reuses the shared leading-dot pattern for class names. */
const LEADING_DOT: RegExp = REGEX_LEADING_DOT;
/** Recognizes selector combinators that split compound selectors. */
const SELECTOR_COMBINATOR: RegExp = /[\s>+~]/u;

/**
 * A documented CSS class name (without the leading dot): a letter or `_` start — any case — then word
 * characters or hyphens. CSS idents may also start with `-`/escapes/non-ASCII, but a `-`-led class is a
 * bare modifier here (`.-secondary`), and an unescaped ident can't start with a digit — so those are
 * intentionally excluded. Accepting UPPERCASE (not just `a-z`) is what lets a PascalCase or
 * namespaced/prefixed base class (`.Button`, `.PFX-badge`) be recognized as the component's class rather
 * than silently mis-inferred to the bare `@name`. Used for base-class inference and the scoped-part scan.
 */
/** A selector that is exactly one class — the base-class inference candidate filter. */
const SINGLE_CLASS: RegExp = /^\.[A-Za-z_][\w-]*$/u;
// A curated allow-list of ARIA/data-* attributes that reflect element *state* (not identity or
// labeling) — avoids false positives on incidental attribute selectors like `[data-testid]`.

/** Lowercases, de-duplicates, and sorts a collection of names. */
const sortUnique = (values: Iterable<string>): string[] =>
  [...new Set([...values].map((v) => v.toLowerCase()))].toSorted((a, b) => a.localeCompare(b));

/** Accumulates included and excluded element names and groups. */
interface ElementSelection {
  any: boolean;
  include: Set<string>;
  exclude: Set<string>;
  groups: Set<string>;
  excludedGroups: Set<string>;
}

/** Represents a successfully parsed element-constraint token. */
type ParsedElementToken = NonNullable<ReturnType<typeof parseElementToken>>;

/** Apply one parsed include, exclude, group, or wildcard term to the profile selection. */
function applyParsedElementToken(
  parsed: ParsedElementToken,
  negated: boolean,
  selection: ElementSelection,
): void {
  if (parsed.kind === "any") {
    if (!negated) selection.any = true;
    return;
  }
  const members = negated ? selection.exclude : selection.include;
  if (parsed.kind === "group") {
    const groups = negated ? selection.excludedGroups : selection.groups;
    groups.add(parsed.alias);
    for (const member of parsed.members) members.add(member);
    return;
  }
  members.add(parsed.name);
}

/** Parse and apply a single element-profile term, preserving whether it was negated. */
function applyElementTerm(item: string, selection: ElementSelection): void {
  const term = item.trim();
  const negated = term.startsWith("!");
  const parsed = parseElementToken(negated ? term.slice(1) : term);
  if (!parsed) return;
  applyParsedElementToken(parsed, negated, selection);
}

/** Resolves include and exclude terms into an element profile. */
function resolveElementProfile(chunks: string[] = []): CssElementProfile {
  const selection: ElementSelection = {
    any: chunks.length === 0,
    include: new Set<string>(),
    exclude: new Set<string>(),
    groups: new Set<string>(),
    excludedGroups: new Set<string>(),
  };
  for (const chunk of chunks) {
    for (const item of chunk.split(",")) applyElementTerm(item, selection);
  }

  // An absent profile is unconstrained but doesn't enumerate the HTML vocabulary.
  const allowed = new Set<string>(
    chunks.length === 0 ? [] : selection.any ? HTML_ELEMENT_NAMES : selection.include,
  );
  for (const x of selection.exclude) allowed.delete(x);

  return {
    any: selection.any,
    allowed: sortUnique(allowed),
    include: sortUnique(selection.include),
    exclude: sortUnique(selection.exclude),
    groups: sortUnique(selection.groups),
    excludedGroups: sortUnique(selection.excludedGroups),
  };
}

/** Builds the default and named element profiles from parsed documentation. */
function resolveElementConstraints(
  profiles: ParsedDoc["elements"],
  declarations: ParsedDoc["elementDeclarations"],
): CssElementConstraints {
  const named: Record<string, CssElementProfile> = {};
  for (const [name, chunks] of profiles) {
    if (!name) continue;
    named[name] = resolveElementProfile(chunks);
  }
  return {
    default: resolveElementProfile(profiles.get("")),
    profiles: named,
    ...(declarations.length > 0 ? { declarations } : {}),
  };
}

/** Sorts named model entries alphabetically by name. */
const byName = (a: { name: string }, b: { name: string }): number => a.name.localeCompare(b.name);

/** Reports when an explicit base-class rule exists for the record name. */
function hasExplicitBaseRule(name: string, nodes: readonly ChildNode[]): boolean {
  return nodes.some(
    (node) =>
      node.type === "rule" &&
      node.selectors?.some((selector) =>
        selector.split(",").some((branch) => branch.trim() === `.${name}`),
      ),
  );
}

/** Build one entry from its record name, doc comment, and nodes. */
function buildEntry(
  name: string,
  doc: ParsedDoc,
  nodes: ChildNode[],
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
  registrations: ReadonlyMap<string, CssPropertyDeclared>,
  source?: CssSource,
  interpolations?: ParseOptions["interpolations"],
  generatedRootEvidence = false,
): { entry: CssDocEntry; partNames: readonly string[] } {
  const generatedRoot =
    generatedRootEvidence && !doc.className && !hasExplicitBaseRule(name, nodes);
  const className = generatedRoot ? "&" : inferEntryClass(name, doc, nodes, interpolations);
  const acc = createCollected(className);
  const baseNoDot = className.replace(LEADING_DOT, "");
  const prefixNoDot = className.endsWith(name)
    ? className.slice(1, className.length - name.length) // ".button" − "button" → ""
    : "";
  // An authored `@selector` naming a descendant compound (e.g. `.pfx-list > li`) truncates to just its
  // leading class (see the `@selector` grammar case) — that truncated base is indistinguishable from
  // (often identical to) a PARENT record's own base, so `&`/`:scope` must never resolve to it here.
  const ownScopeEligible = !(
    doc.selectorHasCombinator ??
    (doc.fullSelector !== undefined && SELECTOR_COMBINATOR.test(doc.fullSelector))
  );
  collect(nodes, acc, {
    matcher,
    baseNoDot,
    typeRoot: !className.startsWith("."),
    rootSelector: generatedRoot ? "&" : doc.fullSelector,
    prefixNoDot,
    inScope: generatedRoot,
    inStyleRule: false,
    ...(generatedRoot ? { ampBase: className, surfaceAmpBase: className } : {}),
    inlineMode,
    ownScopeEligible,
    globalUtility: doc.kind === "utility" && doc.global === true,
    interpolations,
  });
  const partNames = [...acc.parts.keys()];
  const matchSurface = createSelectorSubjectMatcher(acc.selectors);
  const selectedDoc = selectUniqueSurfaceDeclarations(doc, acc, matcher, matchSurface);
  mergePartDescriptions(selectedDoc, acc, inlineMode, matchSurface);
  collectPartModifiers(selectedDoc, acc, matcher, nodes, interpolations, generatedRoot);
  mergeAuthoredModifiers(selectedDoc, acc, matcher, inlineMode, matchSurface);
  mergeAuthoredRelationships(selectedDoc, acc, matcher);
  mergeAuthoredEffects(selectedDoc, acc, matcher);
  collectPartPseudos(selectedDoc, acc, matcher, inlineMode, nodes, interpolations, generatedRoot);
  collectPartStates(selectedDoc, acc, matcher, inlineMode, nodes, interpolations, generatedRoot);
  mergeDirectDescriptions(selectedDoc.cssParts, acc.shadowParts);
  mergePseudoDescriptions(selectedDoc, acc, inlineMode);
  mergeStateDescriptions(selectedDoc, acc);
  mergeRegistrations(selectedDoc, acc, registrations);
  mergePropertyDescriptions(selectedDoc, acc);
  mergeDirectDescriptions(selectedDoc.functions, acc.functions);
  mergeDirectDescriptions(selectedDoc.animations, acc.animations);
  mergeDirectDescriptions(selectedDoc.layers, acc.layers);
  mergeConditionDescriptions(selectedDoc, acc);
  mergeScopeDescriptions(selectedDoc, acc);
  return { entry: assembleEntry(name, selectedDoc, acc, source, generatedRoot), partNames };
}

/** Resolves a part declaration against its CSS-derived candidates. */
function reconcilePartDeclaration(
  authored: DocSurfaceDeclaration,
  partNames: Pick<ReadonlySet<string>, "has">,
): DocSurfaceDeclaration | undefined {
  if (authored.kind !== "part") return authored;
  if (isStandalonePartUnion(authored.selector)) return undefined;
  const candidates = selectorPartCandidates(authored.selector, partNames);
  if (candidates.length > 1) return undefined;
  return candidates.length === 1 && authored.explicitName === undefined
    ? { ...authored, name: candidates[0] }
    : authored;
}

/** Groups declarations by their resolved documentation names. */
function surfaceDeclarationGroups(
  declarations: readonly DocSurfaceDeclaration[],
  partNames: Pick<ReadonlySet<string>, "has">,
  matcher: ModifierMatcher,
): Map<string, DocSurfaceDeclaration[]> {
  const groups = new Map<string, DocSurfaceDeclaration[]>();
  for (const authored of declarations) {
    const declaration = reconcilePartDeclaration(authored, partNames);
    if (!declaration) continue;
    const name =
      declaration.kind === "modifier"
        ? matcher.normalizeMember(declaration.name)
        : declaration.name;
    const key = `${declaration.kind}:${name}`;
    const group = groups.get(key) ?? [];
    group.push(declaration);
    groups.set(key, group);
  }
  return groups;
}

/** Keeps the last annotation for a unique CSS-backed selector, not an ambiguous name. */
function selectUniqueSurfaceDeclarations(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  matchSurface: SelectorSubjectMatcher,
): ParsedDoc {
  const groups = surfaceDeclarationGroups(doc.surfaceDeclarations, acc.parts, matcher);
  const selected: ParsedDoc = {
    ...doc,
    modifiers: new Map(doc.modifiers),
    modifierSelectors: new Map(doc.modifierSelectors),
    parts: new Map(),
    partSelectors: new Map(),
    wrappers: new Map(doc.wrappers),
    wrapperSelectors: new Map(doc.wrapperSelectors),
  };
  for (const group of groups.values()) {
    if (group[0].kind === "part") {
      for (const declaration of group) storeSurfaceDeclaration(selected, declaration);
    }
    selectSurfaceGroup(group, selected, acc, matcher, matchSurface);
  }
  return selected;
}

/** Applies the modifier convention to a bare selector subject. */
function surfaceDeclarationSelector(item: DocSurfaceDeclaration, matcher: ModifierMatcher): string {
  return item.kind === "modifier" && ![".", "[", "#", ":"].some((p) => item.selector.startsWith(p))
    ? matcher.selectorFor(item.selector)
    : item.selector;
}

/** Checks a wrapper name against CSS-backed structure nodes. */
function conflictsWithStructure(
  first: DocSurfaceDeclaration,
  identities: ReadonlySet<string>,
  doc: ParsedDoc,
  matchSurface: SelectorSubjectMatcher,
): boolean {
  const roots = [
    ...(doc.structure ?? []),
    ...(doc.structureVariants ?? []).flatMap((variant) => variant.nodes),
  ];
  return structureSelectorOccurrences(roots).some(({ name, selector }) => {
    if (name !== first.name || matchSurface(selector, "wrapper") !== "found") {
      return false;
    }
    const key = selectorKey(selector, "wrapper");
    return key.status === "valid" && [...identities].some((identity) => identity !== key.key);
  });
}

/** Checks a claimed name against an existing CSS-derived surface. */
function conflictsWithPartSelector(
  existingSelector: string,
  identities: ReadonlySet<string>,
): boolean {
  return [...identities].some(
    (identity) => matchSelectorSubject(existingSelector, [identity], "part") !== "found",
  );
}

/** Returns the existing CSS selector for a claimed modifier or part name. */
function namedSurfaceSelector(
  first: DocSurfaceDeclaration,
  acc: Collected,
  matcher: ModifierMatcher,
): string | undefined {
  if (first.kind === "modifier") {
    const existing = acc.modifiers.get(matcher.normalizeMember(first.name));
    return existing && (existing.selector ?? matcher.selectorFor(existing.name));
  }
  if (first.kind === "part") {
    const existing = acc.parts.get(first.name);
    return existing && (existing.selector ?? `.${existing.name}`);
  }
  return undefined;
}

/** Checks a claimed name against an existing CSS-derived surface. */
function conflictsWithNamedSurface(
  first: DocSurfaceDeclaration,
  identities: ReadonlySet<string>,
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  matchSurface: SelectorSubjectMatcher,
): boolean {
  if (first.kind === "wrapper") return conflictsWithStructure(first, identities, doc, matchSurface);
  const existingSelector = namedSurfaceSelector(first, acc, matcher);
  const existingKey = existingSelector ? selectorKey(existingSelector, first.kind) : undefined;
  if (first.kind === "part" && existingSelector) {
    return conflictsWithPartSelector(existingSelector, identities);
  }
  return (
    existingKey?.status === "valid" &&
    [...identities].some((identity) => identity !== existingKey.key)
  );
}

/** Selects a unique CSS-backed declaration from one documentation-name group. */
function selectSurfaceGroup(
  group: DocSurfaceDeclaration[],
  selected: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  matchSurface: SelectorSubjectMatcher,
): void {
  const backed = group.filter(
    (item) => matchSurface(surfaceDeclarationSelector(item, matcher), item.kind) === "found",
  );
  const identities = new Set(
    backed.flatMap((item) => {
      const key = selectorKey(surfaceDeclarationSelector(item, matcher), item.kind);
      return key.status === "valid" ? [key.key] : [];
    }),
  );
  if (
    identities.size > 1 ||
    conflictsWithNamedSurface(group[0], identities, selected, acc, matcher, matchSurface)
  ) {
    for (const item of group) removeSurfaceDeclaration(selected, item);
  } else if (group.length > 1 && backed.at(-1)) {
    for (const item of group) removeSurfaceDeclaration(selected, item);
    storeSurfaceDeclaration(selected, backed.at(-1)!);
  }
}

/** Removes one name from the selected annotation maps. */
function removeSurfaceDeclaration(doc: ParsedDoc, declaration: DocSurfaceDeclaration): void {
  if (declaration.kind === "modifier") {
    doc.modifiers.delete(declaration.name);
    doc.modifierSelectors.delete(declaration.name);
  } else {
    const descriptions = declaration.kind === "part" ? doc.parts : doc.wrappers;
    const selectors = declaration.kind === "part" ? doc.partSelectors : doc.wrapperSelectors;
    descriptions.delete(declaration.name);
    selectors.delete(declaration.name);
  }
}

/** Restores one selected annotation and its original selector. */
function storeSurfaceDeclaration(doc: ParsedDoc, declaration: DocSurfaceDeclaration): void {
  if (declaration.kind === "modifier") {
    doc.modifiers.set(declaration.name, declaration.documentation);
    if (
      declaration.selector !== `.${declaration.name}` &&
      [".", "[", "#", ":"].some((prefix) => declaration.selector.startsWith(prefix))
    ) {
      doc.modifierSelectors.set(declaration.name, declaration.selector);
    }
    return;
  }
  const descriptions = declaration.kind === "part" ? doc.parts : doc.wrappers;
  const selectors = declaration.kind === "part" ? doc.partSelectors : doc.wrapperSelectors;
  descriptions.set(declaration.name, declaration.description);
  if (declaration.selector === `.${declaration.name}`) {
    selectors.delete(declaration.name);
  } else {
    selectors.set(declaration.name, declaration.selector);
  }
}

/** Selects record header fields from the parsed documentation. */
function entryHeaderFields(doc: ParsedDoc) {
  return {
    ...(doc.extends ? { extends: doc.extends } : {}),
    summary: doc.summary,
    remarks: doc.remarks,
    releaseStage: doc.releaseStage,
    visibility: doc.visibility,
    since: doc.since,
    group: doc.group,
  };
}

/** Selects prose and structure fields for a record entry. */
function entryDocumentationFields(doc: ParsedDoc) {
  const exampleBodies = new Map<number, (typeof doc.prose)[number]>();
  const prose: Array<(typeof doc.prose)[number]> = [];
  for (const body of doc.prose) {
    if (body.exampleIndex === undefined) prose.push(body);
    else if (!exampleBodies.has(body.exampleIndex)) exampleBodies.set(body.exampleIndex, body);
  }
  const privateExamples = new Set(doc.privateExamples);
  const examples = doc.examples.map((text, index) => {
    const body = exampleBodies.get(index);
    const labels = doc.exampleLabels?.[index];
    const isPrivate = privateExamples.has(index) || body?.private;
    const exampleProse = body && (({ exampleIndex: _exampleIndex, ...rest }) => rest)(body);
    return {
      text,
      ...(labels ? { labels } : {}),
      ...(isPrivate ? { private: true } : {}),
      ...(exampleProse ? { prose: exampleProse } : {}),
    };
  });
  return {
    examples,
    ...(prose.length > 0 ? { prose } : {}),
    structure: doc.structure,
    structureVariants: doc.structureVariants,
    structureDescription: doc.structureDescription,
    deprecated: doc.deprecated,
    deprecatedReplacement: doc.deprecatedReplacement,
    tokenProse: doc.tokenProse.map((text) => ({ text })),
  };
}

/** Combines parsed and inline annotation definitions. */
function entryAnnotations(doc: ParsedDoc, acc: Collected): CssDocEntry["annotations"] {
  const numeric = new Map(doc.annotations);
  for (const [ref, text] of acc.annotations) {
    if (!numeric.has(ref)) numeric.set(ref, text);
  }
  return [
    ...[...numeric].map(([ref, text]) => ({
      ref,
      text,
      ...(doc.privateAnnotationIds?.has(ref) ? { private: true } : {}),
    })),
    ...[...(doc.namedAnnotations?.entries() ?? [])].map(([ref, annotation]) => ({
      ref,
      text: annotation.text,
      ...(annotation.private || doc.privateAnnotationIds?.has(ref) ? { private: true } : {}),
    })),
  ];
}

/** Converts parsed record decorator flags into model values. */
function entryDecorators(doc: ParsedDoc): CssDocEntry["decorators"] {
  return [
    ...(doc.decorators.isReadonly ? (["readonly"] as const) : []),
    ...(doc.decorators.preventExtensions ? (["preventExtensions"] as const) : []),
    ...(doc.decorators.sealed ? (["sealed"] as const) : []),
    ...(doc.decorators.frozen ? (["frozen"] as const) : []),
  ];
}

/** Combines parsed prose and collected CSS facts into a record entry. */
function assembleEntry(
  name: string,
  doc: ParsedDoc,
  acc: Collected,
  source?: CssSource,
  generatedRoot = false,
): CssDocEntry {
  const { className } = acc;
  const modifiers = [...acc.modifiers.values()].toSorted(
    (a, b) => a.prop.localeCompare(b.prop) || (a.value ?? "").localeCompare(b.value ?? ""),
  );
  const consumedTokens = entryConsumedTokens(doc, acc);
  applyWrapperDescriptions(doc);
  const elements = resolveElementConstraints(doc.elements, doc.elementDeclarations);
  const memberDeclarations = doc.memberEntries.map((member) => ({ ...member }));
  const members = [...new Set(memberDeclarations.map((member) => member.name))];
  return {
    name,
    kind: doc.kind ?? "component",
    ...(generatedRoot ? {} : { className }),
    ...entryHeaderFields(doc),
    modifiers,
    parts: [...acc.parts.values()]
      .toSorted(byName)
      .map((p) => (p.modifiers ? { ...p, modifiers: [...p.modifiers].toSorted(byName) } : p)),
    shadowParts: [...acc.shadowParts.values()].toSorted(byName),
    pseudoElements: [...acc.pseudoElements.values()].toSorted(byName),
    states: [...acc.states.values()].toSorted(byName),
    slots: [...doc.slots]
      .map(([slotName, description]) => ({
        name: slotName,
        description: description || undefined,
      }))
      .toSorted(byName),
    todos: [...doc.todos, ...acc.todos],
    cssPropertiesConsumed: [...consumedTokens.values()].toSorted(byName),
    cssPropertiesDeclared: [...acc.declared.values()].toSorted(byName),
    functions: [...acc.functions.values()].toSorted(byName),
    animations: [...acc.animations.values()].toSorted(byName),
    layers: [...acc.layers.values()].toSorted(byName),
    conditions: acc.conditions,
    scopes: acc.scopes,
    ...entryDocumentationFields(doc),
    annotations: entryAnnotations(doc, acc),
    refs: [...doc.refs, ...acc.refs, ...(doc.namedRefs ?? [])],
    decorators: entryDecorators(doc),
    related: doc.related,
    ...(doc.memberOf ? { memberOf: doc.memberOf } : {}),
    ...(doc.memberOfDeclarations.length > 0
      ? { memberOfDeclarations: doc.memberOfDeclarations }
      : {}),
    ...(doc.memberOfInvalid ? { memberOfInvalid: true } : {}),
    ...(members.length > 0 ? { members } : {}),
    ...(memberDeclarations.length > 0 ? { memberDeclarations } : {}),
    elements,
    global: doc.global,
    ...(source ? { source } : {}),
    ...customBlockFields(doc),
  };
}

/** Infers a record's base class from its name and top-level rules. */
function inferEntryClass(
  name: string,
  doc: ParsedDoc,
  nodes: ChildNode[],
  interpolations?: ParseOptions["interpolations"],
): string {
  let className = doc.className ?? "";
  if (!className) {
    const bare = bareSelectors(nodes, interpolations);
    const nameEsc = RegExp.escape(name);
    const endsWithName: RegExp = new RegExp(`(?:^|${DASH.source})${nameEsc}$`, "u");
    // A masked `${p}` prefix abuts the name with no `-` (`.aaaabadge`), so the boundary match above
    // misses it and would fall through to the first bare rule — a wrapper like `.aaaabadge-wrapper`.
    // Fall back to any bare class ending in the name (shortest first, so `.badge` beats `.superbadge`).
    const endsLoose: RegExp = new RegExp(`${nameEsc}$`, "u");
    className =
      bare.find((sel) => endsWithName.test(sel.slice(1))) ??
      bare
        .filter((sel) => endsLoose.test(sel.slice(1)))
        .toSorted((a, b) => a.length - b.length)[0] ??
      bare[0] ??
      "";
  }
  if (!className) className = `${DOT_CHAR}${name}`;
  return className;
}

/** Finds bare style rules, including those nested in at-rules. */
function bareSelectors(
  nodes: readonly ChildNode[],
  interpolations?: ParseOptions["interpolations"],
): string[] {
  return nodes.flatMap((node) => {
    if (node.type === "rule") {
      if (hasDynamicRuleSelector(node, interpolations)) return [];
      const selector = node.selector.trim();
      return SINGLE_CLASS.test(selector) ? [selector] : [];
    }
    return node.type === "atrule" && node.nodes ? bareSelectors(node.nodes, interpolations) : [];
  });
}

/**
 * A cssdoc record is opened only by a JSDoc-style doc comment (its opener is `/**`) — never a plain
 * block comment. PostCSS doesn't distinguish the two, so an ordinary comment that merely mentions
 * `@component` (a TODO, a banner) would otherwise mint a phantom, summary-less record. We check the raw
 * source at the comment's offset for the `/**` opener, falling back to the leftover `*` that a `/**`
 * leaves at the start of the comment body when no offset is available.
 *
 * @param node - The PostCSS comment.
 * @param source - The original stylesheet.
 * @returns Whether the comment has a doc-comment opener.
 */
export function isCssDocComment(
  node: Extract<ChildNode, { type: "comment" }>,
  source: string,
): boolean {
  const offset = node.source?.start?.offset;
  return offset === undefined
    ? node.text.startsWith(ASTERISK_CHAR)
    : source.startsWith(DOC_COMMENT_START_TEXT, offset);
}

/** Stores one parsed documentation boundary and its following CSS nodes. */
interface CssDocRecord {
  name: string;
  doc: ParsedDoc;
  nodes: ChildNode[];
  source?: CssSource;
  offset?: number;
}

/** Creates a record segment when a comment is a configured documentation boundary. */
function recordFromComment(
  node: Extract<ChildNode, { type: "comment" }>,
  css: string,
  configuration: CssDocConfiguration,
  parse: NonNullable<ParseOptions["parse"]>,
  options: ParseOptions,
): CssDocRecord | undefined {
  if (!isCssDocComment(node, css)) return undefined;
  const customName = options.isRecordBoundary?.(node.text);
  if (options.isRecordBoundary && !customName) return undefined;
  const comment = node.toString();
  const blocks = collectDocCommentBlocks(comment, configuration);
  const name = options.isRecordBoundary ? customName : recordNameOfBlocks(blocks, configuration);
  if (!name) return undefined;
  const start = node.source?.start;
  const source: CssSource | undefined =
    options.fileName || start
      ? { file: options.fileName, line: start?.line, column: start?.column }
      : undefined;
  return {
    name,
    doc: parseDocCommentBlocks(comment, blocks, configuration, parse),
    nodes: [],
    source,
  };
}

/** Split a stylesheet into record segments using its configured documentation boundaries. */
function collectDocRecords(
  css: string,
  root: Root,
  configuration: CssDocConfiguration,
  options: ParseOptions,
): CssDocRecord[] {
  const parse = options.parse ?? parsePostcss;
  const records = new WeakMap<Extract<ChildNode, { type: "comment" }>, CssDocRecord>();
  return segmentCssDocRecords(
    root,
    (comment) => {
      const record = recordFromComment(comment, css, configuration, parse, options);
      if (record) records.set(comment, record);
      return record?.name;
    },
    options.recordEndOffsets,
  ).map(({ comment, nodes }) => ({
    ...records.get(comment)!,
    nodes,
    offset: comment.source?.start?.offset,
  }));
}

/**
 * Parse authored comments and stylesheet syntax into the authoring documentation model.
 *
 * Configured record-opening tags divide the stylesheet in source order, including records inside
 * at-rules. CSS supplies surface facts; tags attach prose without inventing unmatched modifiers,
 * parts, or consumption. The full entry defaults to Markdown-aware prose. Results retain private
 * content: use a resolved project and an output adapter before publishing across sources.
 *
 * @param css - One complete stylesheet, optionally beginning with a BOM.
 * @param options - Parser/configuration, convention overrides, and source metadata. This call doesn't
 * load cssdoc.json, discover project files, or resolve unavailable provider scopes automatically.
 * @returns One entry per configured record boundary in document order, or an empty array if none exist.
 * @throws If custom block configuration is invalid or the selected CSS parser fails.
 *
 * @example
 * ```ts
 * import { parseCssDocs } from "@cssdoc/core";
 * const css = "/** @component button - Saves changes. *\/\n.button {}";
 * const [button] = parseCssDocs(css);
 * console.log(button.name, button.className); // button .button
 * ```
 */
export function parseCssDocs(css: string, options: ParseOptions = {}): CssDocEntry[] {
  return parseCssDocsWithPartNames(css, options).entries;
}

/** Parses the model and preserves the CSS-derived part identities before authored aliases. */
export function parseCssDocsWithPartNames(
  css: string,
  options: ParseOptions = {},
): { entries: CssDocEntry[]; partNames: ReadonlyArray<readonly string[]> } {
  validateInterpolationRanges(css, options.interpolations);
  const configuration = options.configuration ?? new CssDocConfiguration();
  assertCustomBlockConfiguration(configuration);
  const matcher = new ModifierMatcher(
    resolveModifierConvention(options.modifierConvention ?? configuration.modifierConvention),
  );
  const root = (options.parse ?? parsePostcss)(maskLeadingBom(css));
  const segments = collectDocRecords(css, root, configuration, options);
  const registrations = stylesheetRegistrations(root, options);
  const generatedRoots = new Set(options.generatedRootOffsets);
  const records = segments.map((record) =>
    buildEntry(
      record.name,
      record.doc,
      record.nodes,
      matcher,
      configuration.inlineComments,
      registrations.get(registrationRegion(record.offset, options.recordEndOffsets)) ?? new Map(),
      record.source,
      options.interpolations,
      record.offset !== undefined && generatedRoots.has(record.offset),
    ),
  );
  const entries = records.map((record) => record.entry);
  return {
    entries: options.deferInheritance
      ? entries
      : resolveDocumentationInheritance(entries, configuration),
    partNames: records.map((record) => record.partNames),
  };
}

export { ampStaysAtScope, scopeMatchesBase, scopePreludeBase } from "./parse/scope.ts";

export { containsStyleRule, readCssPropertyDescriptors } from "./parse/collectors.ts";
