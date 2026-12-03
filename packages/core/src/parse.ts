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
  CSSDOC_ATTRIBUTE_STATE_SELECTOR,
  CSSDOC_CUSTOM_STATE_SELECTOR,
  LEADING_DOT as REGEX_LEADING_DOT,
  ASTERISK_CHAR,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  COLON_CHAR,
  DOC_COMMENT_START_TEXT,
  DASH,
  DOT_CHAR,
  EQUALS_CHAR,
} from "@cssdoc/regex";
import { HTML_ELEMENT_NAMES } from "@cssdoc/spec";
import { parse as parsePostcss, type ChildNode } from "postcss";

import { CssDocConfiguration, type InlineCommentMode } from "./configuration.ts";
import { parseElementToken } from "./element.ts";
import { parseDocComment } from "./full-grammar.ts";
import {
  deriveSelectorName,
  recordNameOf,
  splitModifierArg,
  splitPartArg,
  structureSelectorOccurrences,
  type DocModifier,
  type DocSurfaceDeclaration,
  type ParsedDoc,
} from "./grammar.ts";
import { resolveDocumentationInheritance } from "./inheritance.ts";
import type {
  CssCondition,
  CssDocEntry,
  CssElementConstraints,
  CssElementProfile,
  CssModifier,
  CssPart,
  CssPropertyDeclared,
  CssSource,
  CssState,
  StructureNode,
  CssTokenConsumed,
  ParseOptions,
} from "./model.ts";
import { ModifierMatcher, resolveModifierConvention } from "./modifier.ts";
import { collect, requiredCapture, unquote, type Collected } from "./parse-collectors.ts";
import { parseCssDocPropertyName } from "./property-name.ts";
import { queryKey, supportsKey } from "./query-normalization.ts";
import { parseReference } from "./reference.ts";
import {
  matchSelectorSubject,
  modifiersMatchingSelector,
  scopeKey,
  selectorKey,
} from "./selector-normalization.ts";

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

/**
 * Combine a member's authored tag prose with an inline `/* … *\/` comment, per the configured
 * {@link InlineCommentMode}. Either side may be absent; when both are present, `append`/`prepend` join
 * them (tag-first / comment-first), `replace` takes the comment, and `ignore` keeps only the tag.
 */
function combineDescription(
  mode: InlineCommentMode,
  tag: string | undefined,
  inline: string | undefined,
): string | undefined {
  if (mode === "ignore") return tag;
  if (!tag) return inline;
  if (!inline) return tag;
  if (mode === "replace") return inline;
  return mode === "prepend" ? `${inline}\n\n${tag}` : `${tag}\n\n${inline}`;
}

/** Build one entry from its record name, doc comment, and nodes. */
function buildEntry(
  name: string,
  doc: ParsedDoc,
  nodes: ChildNode[],
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
  source?: CssSource,
): CssDocEntry {
  const className = inferEntryClass(name, doc, nodes);
  const acc = createCollected(className);
  const baseNoDot = className.replace(LEADING_DOT, "");
  const prefixNoDot = className.endsWith(name)
    ? className.slice(1, className.length - name.length) // ".button" − "button" → ""
    : "";
  // An authored `@selector` naming a descendant compound (e.g. `.pfx-list > li`) truncates to just its
  // leading class (see the `@selector` grammar case) — that truncated base is indistinguishable from
  // (often identical to) a PARENT record's own base, so `&`/`:scope` must never resolve to it here.
  const ownScopeEligible = !doc.fullSelector || !SELECTOR_COMBINATOR.test(doc.fullSelector);
  collect(nodes, acc, {
    matcher,
    baseNoDot,
    prefixNoDot,
    inScope: false,
    inStyleRule: false,
    inlineMode,
    ownScopeEligible,
  });
  const selectedDoc = selectUniqueSurfaceDeclarations(doc, acc, matcher);
  mergeAuthoredModifiers(selectedDoc, acc, matcher, inlineMode);
  mergeAuthoredRelationships(selectedDoc, acc, matcher);
  mergeAuthoredEffects(selectedDoc, acc, matcher);
  mergePartDescriptions(selectedDoc, acc, inlineMode);
  mergeDirectDescriptions(selectedDoc.cssParts, acc.shadowParts);
  mergePseudoDescriptions(selectedDoc, acc, inlineMode);
  mergeStateDescriptions(selectedDoc, acc);
  mergePropertyDescriptions(selectedDoc, acc);
  mergeDirectDescriptions(selectedDoc.functions, acc.functions);
  mergeDirectDescriptions(selectedDoc.animations, acc.animations);
  mergeDirectDescriptions(selectedDoc.layers, acc.layers);
  mergeConditionDescriptions(selectedDoc, acc);
  mergeScopeDescriptions(selectedDoc, acc);
  return assembleEntry(name, selectedDoc, acc, source);
}

/** Keeps the last annotation for a unique CSS-backed selector, not an ambiguous name. */
function selectUniqueSurfaceDeclarations(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
): ParsedDoc {
  const groups = new Map<string, DocSurfaceDeclaration[]>();
  for (const declaration of doc.surfaceDeclarations) {
    const name =
      declaration.kind === "modifier"
        ? matcher.normalizeMember(declaration.name)
        : declaration.name;
    const key = `${declaration.kind}:${name}`;
    const group = groups.get(key) ?? [];
    group.push(declaration);
    groups.set(key, group);
  }
  const selected: ParsedDoc = {
    ...doc,
    modifiers: new Map(doc.modifiers),
    modifierSelectors: new Map(doc.modifierSelectors),
    parts: new Map(doc.parts),
    partSelectors: new Map(doc.partSelectors),
    wrappers: new Map(doc.wrappers),
    wrapperSelectors: new Map(doc.wrapperSelectors),
  };
  for (const group of groups.values()) selectSurfaceGroup(group, selected, acc, matcher);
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
  acc: Collected,
): boolean {
  const roots = [
    ...(doc.structure ?? []),
    ...(doc.structureVariants ?? []).flatMap((variant) => variant.nodes),
  ];
  return structureSelectorOccurrences(roots).some(({ name, selector }) => {
    if (
      name !== first.name ||
      matchSelectorSubject(selector, acc.selectors, "wrapper") !== "found"
    ) {
      return false;
    }
    const key = selectorKey(selector, "wrapper");
    return key.status === "valid" && [...identities].some((identity) => identity !== key.key);
  });
}

/** Checks a claimed name against an existing CSS-derived surface. */
function conflictsWithNamedSurface(
  first: DocSurfaceDeclaration,
  identities: ReadonlySet<string>,
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
): boolean {
  if (first.kind === "wrapper") return conflictsWithStructure(first, identities, doc, acc);
  const existing =
    first.kind === "modifier"
      ? acc.modifiers.get(matcher.normalizeMember(first.name))
      : first.kind === "part"
        ? acc.parts.get(first.name)
        : undefined;
  const existingSelector =
    existing &&
    (existing.selector ??
      (first.kind === "modifier" ? matcher.selectorFor(existing.name) : `.${existing.name}`));
  const existingKey = existingSelector ? selectorKey(existingSelector, first.kind) : undefined;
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
): void {
  const backed = group.filter(
    (item) =>
      matchSelectorSubject(surfaceDeclarationSelector(item, matcher), acc.selectors, item.kind) ===
      "found",
  );
  const identities = new Set(
    backed.flatMap((item) => {
      const key = selectorKey(surfaceDeclarationSelector(item, matcher), item.kind);
      return key.status === "valid" ? [key.key] : [];
    }),
  );
  if (
    identities.size > 1 ||
    conflictsWithNamedSurface(group[0], identities, selected, acc, matcher)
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
  if (declaration.selector !== `.${declaration.name}`) {
    selectors.set(declaration.name, declaration.selector);
  }
}

/** Selects record header fields from the parsed documentation. */
function entryHeaderFields(doc: ParsedDoc) {
  return {
    ...(doc.extends ? { extends: doc.extends } : {}),
    summary: doc.summary,
    remarks: doc.remarks,
    privateRemarks: doc.privateRemarks,
    releaseStage: doc.releaseStage,
    visibility: doc.visibility,
    since: doc.since,
    group: doc.group,
    accessibility: doc.accessibility,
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
    see: doc.see.map((text) => ({ text })),
    usage: doc.usage,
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
): CssDocEntry {
  const { className } = acc;
  const modifiers = [...acc.modifiers.values()].toSorted(
    (a, b) => a.prop.localeCompare(b.prop) || (a.value ?? "").localeCompare(b.value ?? ""),
  );
  const consumedTokens = entryConsumedTokens(doc, acc);
  applyWrapperDescriptions(doc);
  const elements = resolveElementConstraints(doc.elements, doc.elementDeclarations);
  const memberDeclarations = entryMemberDeclarations(doc);
  const members = memberDeclarations.map((m) => m.name);
  return {
    name,
    kind: doc.kind ?? "component",
    className,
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
    compat: doc.compat.map((text) => ({ text })),
    related: doc.related,
    ...(doc.memberOf ? { memberOf: doc.memberOf } : {}),
    ...(members.length > 0 ? { members } : {}),
    ...(memberDeclarations.length > 0 ? { memberDeclarations } : {}),
    elements,
    global: doc.global,
    ...(source ? { source } : {}),
    ...(doc.customBlocks.size > 0 ? { customBlocks: Object.fromEntries(doc.customBlocks) } : {}),
  };
}

/** Infers a record's base class from its name and top-level rules. */
function inferEntryClass(name: string, doc: ParsedDoc, nodes: ChildNode[]): string {
  let className = doc.className ?? "";
  if (!className) {
    const bare = nodes
      .filter((n): n is ChildNode & { selector: string } => n.type === "rule")
      .map((n) => n.selector.trim())
      .filter((sel) => SINGLE_CLASS.test(sel));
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

/** Creates an empty accumulator for one record's derived CSS facts. */
function createCollected(className: string): Collected {
  return {
    className,
    selectors: [],
    modifiers: new Map(),
    parts: new Map(),
    shadowParts: new Map(),
    pseudoElements: new Map(),
    states: new Map(),
    consumed: new Set(),
    declared: new Map(),
    functions: new Map(),
    animations: new Map(),
    layers: new Map(),
    conditions: [],
    conditionOccurrences: [],
    scopes: [],
    todos: [],
    annotations: new Map(),
    refs: [],
  };
}

/** Selects authored description, deprecation, and alias fields for a modifier. */
type ModifierDocumentation = Pick<CssModifier, "description" | "deprecated" | "alias">;

/** Combines authored modifier status fields. */
/** Selects modifier prose and deprecation marker. */
function modifierDocumentation(mdoc: DocModifier): ModifierDocumentation {
  return {
    description: mdoc.description,
    deprecated: mdoc.deprecatedFlag ? {} : undefined,
  };
}

/** Returns the unique CSS-backed modifier denoted by an authored selector. */
function resolveAuthoredModifier(
  subject: string,
  acc: Collected,
  matcher: ModifierMatcher,
): CssModifier | undefined {
  const selector = [".", "[", "#", ":"].some((prefix) => subject.startsWith(prefix))
    ? subject
    : matcher.selectorFor(subject);
  const key = selectorKey(selector, "modifier");
  if (key.status !== "valid") return undefined;
  const matches = modifiersMatchingSelector(acc.modifiers.values(), key.key, (name) =>
    matcher.selectorFor(name),
  );
  return matches.length === 1 ? matches[0] : undefined;
}

/** Resolves authored aliases and replacements only after all CSS-backed surfaces are collected. */
function mergeAuthoredRelationships(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
): void {
  for (const [name, authored] of doc.modifiers) {
    const source = resolveAuthoredModifier(doc.modifierSelectors.get(name) ?? name, acc, matcher);
    if (!source) continue;
    mergeAuthoredReplacement(source, authored, acc, matcher);
    mergeAuthoredAlias(source, authored, acc, matcher);
  }
}

/** Retains authored replacement provenance without overriding CSS. */
function mergeAuthoredReplacement(
  source: CssModifier,
  authored: DocModifier,
  acc: Collected,
  matcher: ModifierMatcher,
): void {
  if (!authored.deprecatedTarget || !authored.deprecatedCanonical) return;
  if (source.deprecated?.canonicalSource === "css") {
    source.deprecated.authoredTarget = authored.deprecatedTarget;
  } else if (resolveAuthoredModifier(authored.deprecatedTarget, acc, matcher)) {
    source.deprecated = {
      ...source.deprecated,
      canonical: authored.deprecatedCanonical,
      target: authored.deprecatedTarget,
      canonicalSource: "authored",
    };
  }
}

/** Attaches an alias only when its target is a CSS-backed modifier. */
function mergeAuthoredAlias(
  source: CssModifier,
  authored: DocModifier,
  acc: Collected,
  matcher: ModifierMatcher,
): void {
  if (!authored.aliasTarget || !authored.aliasCanonical) return;
  const target = resolveAuthoredModifier(authored.aliasTarget, acc, matcher);
  if (!target || target === source) return;
  source.alias = {
    canonical: authored.aliasCanonical,
    target: authored.aliasTarget,
    canonicalSource: "authored",
  };
}

/** Builds a modifier model entry from authored documentation. */
function createAuthoredModifier(
  name: string,
  authoredName: string,
  mdoc: DocModifier,
  doc: ParsedDoc,
  matcher: ModifierMatcher,
  documentation: ModifierDocumentation,
): CssModifier {
  const selector = doc.modifierSelectors.get(authoredName);
  const sourceName = selector ? matcher.normalizeMember(splitModifierArg(selector).name) : name;
  const { prop, value } = matcher.analyze(sourceName);
  return {
    name,
    prop,
    value,
    ...(name.includes(ASTERISK_CHAR) ? { pattern: true } : {}),
    ...documentation,
    ...(selector ? { selector } : {}),
    ...(mdoc.interaction ? { interaction: true } : {}),
    ...(mdoc.global ? { global: true } : {}),
  };
}

/** Merges authored modifier details into an AST-derived modifier. */
function mergeExistingModifier(
  existing: CssModifier,
  mdoc: DocModifier,
  documentation: ModifierDocumentation,
  inlineMode: InlineCommentMode,
  selector?: string,
): void {
  existing.description = combineDescription(
    inlineMode,
    documentation.description,
    existing.description,
  );
  if (documentation.deprecated) {
    existing.deprecated = { ...documentation.deprecated, ...existing.deprecated };
  }
  if (documentation.alias) existing.alias = { ...existing.alias, ...documentation.alias };
  if (mdoc.interaction) existing.interaction = true;
  if (mdoc.global) existing.global = true;
  if (selector && !existing.selector) existing.selector = selector;
}

/** Checks CSS backing and prevents attaching documentation to a different same-named surface. */
function matchesAuthoredSurface(
  subject: string,
  explicitSelector: string | undefined,
  existingSelector: string | undefined,
  selectors: string[],
  kind: "modifier" | "part",
): boolean {
  if (!explicitSelector && existingSelector) return true;
  if (matchSelectorSubject(subject, selectors, kind) !== "found") return false;
  return !existingSelector || matchSelectorSubject(existingSelector, [subject], kind) === "found";
}

/** Replaces a derived model name while preserving its underlying selector. */
function renameSurface<T extends { name: string }>(
  surfaces: Map<string, T>,
  oldName: string,
  name: string,
  surface: T,
): void {
  if (oldName === name) return;
  surfaces.delete(oldName);
  surface.name = name;
  surfaces.set(name, surface);
}

/** Merges one authored modifier into its CSS-backed surface. */
function mergeAuthoredModifier(
  [authoredName, mdoc]: [string, DocModifier],
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
): void {
  const modName = matcher.normalizeMember(authoredName);
  const selector = doc.modifierSelectors.get(authoredName);
  const derivedName = selector ? matcher.normalizeMember(splitModifierArg(selector).name) : modName;
  const existing = acc.modifiers.get(derivedName);
  if (derivedName !== modName && acc.modifiers.has(modName)) return;

  const subject = selector ?? matcher.selectorFor(modName);
  const existingSelector = existing
    ? (existing.selector ?? matcher.selectorFor(existing.name))
    : undefined;
  if (!matchesAuthoredSurface(subject, selector, existingSelector, acc.selectors, "modifier")) {
    return;
  }
  const documentation = modifierDocumentation(mdoc);
  if (existing) {
    mergeExistingModifier(existing, mdoc, documentation, inlineMode, selector);
    renameSurface(acc.modifiers, derivedName, modName, existing);
  } else {
    acc.modifiers.set(
      modName,
      createAuthoredModifier(modName, authoredName, mdoc, doc, matcher, documentation),
    );
  }
}

/** Merges authored modifier documentation only into CSS-backed surfaces. */
function mergeAuthoredModifiers(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
): void {
  for (const authored of doc.modifiers) {
    mergeAuthoredModifier(authored, doc, acc, matcher, inlineMode);
  }
}

/** Attaches effects to a uniquely matched CSS-derived modifier. */
function mergeAuthoredEffects(doc: ParsedDoc, acc: Collected, matcher: ModifierMatcher): void {
  for (const effect of doc.affects) {
    const source = selectorKey(effect.source, "modifier");
    if (source.status !== "valid") continue;
    const matches = modifiersMatchingSelector(acc.modifiers.values(), source.key, (name) =>
      matcher.selectorFor(name),
    );
    if (matches.length !== 1) continue;
    const modifier = matches[0];
    for (const target of effect.targets) {
      if (!parseReference(target).ok) continue;
      modifier.affects ??= [];
      modifier.affects.push({ target, description: effect.description });
    }
  }
}

/** Merges prose and an explicit selector into an existing part. */
function mergeExistingPart(
  existing: CssPart,
  description: string,
  selector: string | undefined,
  inlineMode: InlineCommentMode,
): void {
  existing.description = combineDescription(
    inlineMode,
    description || undefined,
    existing.description,
  );
  if (selector && !existing.selector) existing.selector = selector;
}

/** Merge one authored part's prose and selector with any AST-derived part record. */
function mergePartDescription(
  part: string,
  description: string,
  selector: string | undefined,
  acc: Collected,
  inlineMode: InlineCommentMode,
): void {
  const derivedName = selector ? splitPartArg(selector).name : part;
  const existing = acc.parts.get(derivedName);
  if (derivedName !== part && acc.parts.has(part)) return;
  const subject = selector ?? `.${part}`;
  const existingSelector = existing ? (existing.selector ?? `.${existing.name}`) : undefined;
  if (!matchesAuthoredSurface(subject, selector, existingSelector, acc.selectors, "part")) {
    return;
  }
  if (!existing) {
    acc.parts.set(part, { name: part, description, ...(selector ? { selector } : {}) });
    return;
  }
  mergeExistingPart(existing, description, selector, inlineMode);
  renameSurface(acc.parts, derivedName, part, existing);
}

/** Merge authored part descriptions with AST-derived part records. */
function mergePartDescriptions(
  doc: ParsedDoc,
  acc: Collected,
  inlineMode: InlineCommentMode,
): void {
  for (const [part, description] of doc.parts) {
    mergePartDescription(part, description, doc.partSelectors.get(part), acc, inlineMode);
  }
}

/** Merges authored descriptions into AST-derived model entries without creating new surfaces. */
function mergeDirectDescriptions<T extends { name: string; description?: string }>(
  descriptions: ReadonlyMap<string, string>,
  collected: Map<string, T>,
): void {
  for (const [name, description] of descriptions) {
    const existing = collected.get(name);
    if (existing) existing.description = description || existing.description;
  }
}

/** Merges authored descriptions into AST-derived pseudo-element entries. */
function mergePseudoDescriptions(
  doc: ParsedDoc,
  acc: Collected,
  inlineMode: InlineCommentMode,
): void {
  for (const [pseudo, description] of doc.pseudoElements) {
    const existing = acc.pseudoElements.get(pseudo);
    if (existing) {
      existing.description = combineDescription(
        inlineMode,
        description || undefined,
        existing.description,
      );
    }
  }
}

/** Normalizes an authored state selector to its model identity. */
function authoredStateIdentity(rawState: string): Pick<CssState, "name" | "kind" | "selector"> {
  // Attribute keys match AST-derived states; selectors retain the authored quoting.
  const attrMatch = CSSDOC_ATTRIBUTE_STATE_SELECTOR.exec(rawState);
  if (rawState.startsWith(COLON_CHAR)) {
    const customState = CSSDOC_CUSTOM_STATE_SELECTOR.exec(rawState);
    if (customState?.[0] === rawState) {
      return { name: requiredCapture(customState.groups?.name), kind: "custom" };
    }
    return { name: rawState.slice(1), kind: "pseudo-class" };
  }
  if (rawState.startsWith(DOT_CHAR)) {
    return { name: rawState.slice(1), kind: "class" };
  }
  if (attrMatch?.[0] !== rawState) return { name: rawState, kind: "custom" };
  const name = requiredCapture(attrMatch.groups.name);
  const value = requiredCapture(attrMatch.groups.value);
  return {
    name: `${name}${EQUALS_CHAR}${unquote(value)}`,
    kind: "attribute",
    selector: `${BRACKET_OPEN_CHAR}${name}${EQUALS_CHAR}${value}${BRACKET_CLOSE_CHAR}`,
  };
}

/** Merges authored state descriptions with selector-derived states. */
function mergeStateDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const [rawState, description] of doc.cssStates) {
    const identity = authoredStateIdentity(rawState);
    const existing = acc.states.get(identity.name);
    if (existing) existing.description = description || existing.description;
    else {
      acc.states.set(identity.name, {
        name: identity.name,
        kind: identity.kind,
        description: description || undefined,
        ...(identity.selector ? { selector: identity.selector } : {}),
      });
    }
  }
}

/** Merges a registered descriptor and preserves its CSS or authored provenance. */
function descriptorFields<K extends "syntax" | "inherits" | "initialValue">(
  key: K,
  existing: CssPropertyDeclared | undefined,
  authored: ParsedDoc["cssProperties"][number],
): Partial<Pick<CssPropertyDeclared, K | `${K}Source`>> {
  const value = existing?.[key] ?? authored[key];
  if (value === undefined) return {};
  const sourceKey: `${K}Source` = `${key}Source`;
  const fields: Partial<Pick<CssPropertyDeclared, K | `${K}Source`>> = {};
  return Object.assign(fields, {
    [key]: value,
    [sourceKey]: existing?.[key] === undefined ? "authored" : (existing[sourceKey] ?? "css"),
  });
}

/** Retains legacy documentation defaults separately from registered initial values. */
function legacyDefaultValueFields(
  existing: CssPropertyDeclared | undefined,
  authored: ParsedDoc["cssProperties"][number],
): Pick<CssPropertyDeclared, "defaultValue"> {
  const defaultValue = existing?.defaultValue ?? authored.defaultValue;
  return defaultValue === undefined ? {} : { defaultValue };
}

/** Combines authored property prose and descriptor gaps with the current entry. */
function mergePropertyDescription(
  prop: ParsedDoc["cssProperties"][number],
  existing: CssPropertyDeclared | undefined,
): CssPropertyDeclared {
  return {
    name: prop.name,
    ...descriptorFields("syntax", existing, prop),
    ...descriptorFields("inherits", existing, prop),
    ...descriptorFields("initialValue", existing, prop),
    ...legacyDefaultValueFields(existing, prop),
    description: prop.description ?? existing?.description,
  };
}

/** Merges authored custom-property details with CSS declarations. */
function mergePropertyDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const prop of doc.cssProperties) {
    const existing = acc.declared.get(prop.name);
    acc.declared.set(prop.name, mergePropertyDescription(prop, existing));
  }
}

/** Merges authored prose into matching condition entries. */
function mergeConditionDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const cond of doc.conditions) {
    const existing = matchingCondition(cond, acc.conditionOccurrences);
    if (existing) existing.description = cond.description || existing.description;
  }
}

/** Builds the CSS-aware identity for an authored or collected condition. */
function conditionKey(condition: CssCondition) {
  const prelude = condition.containerName
    ? `${condition.containerName} ${condition.query}`
    : condition.query;
  return condition.type === "supports" ? supportsKey(prelude) : queryKey(prelude, condition.type);
}

/** Whether different normalized keys could still refer to the same CSS condition. */
function indeterminateCondition(
  candidate: Extract<ReturnType<typeof conditionKey>, { status: "valid" }>,
  subject: Extract<ReturnType<typeof conditionKey>, { status: "valid" }>,
  kind: CssCondition["type"],
): boolean {
  if ("caseFoldedKey" in candidate && "caseFoldedKey" in subject) {
    return candidate.caseFoldedKey === subject.caseFoldedKey;
  }
  if ("numericKey" in candidate && "numericKey" in subject) {
    return (
      candidate.numericKey === subject.numericKey ||
      (kind === "container" && (candidate.opaque || subject.opaque))
    );
  }
  return false;
}

/** Resolves a condition only when all relevant occurrences have an unambiguous identity. */
function matchingCondition(
  authored: CssCondition,
  occurrences: readonly CssCondition[],
): CssCondition | undefined {
  const key = conditionKey(authored);
  if (key.status !== "valid") return undefined;
  const matches: CssCondition[] = [];
  for (const condition of occurrences) {
    if (condition.type !== authored.type) continue;
    const candidate = conditionKey(condition);
    if (candidate.status !== "valid") return undefined;
    if (candidate.key === key.key) matches.push(condition);
    else if (indeterminateCondition(candidate, key, authored.type)) return undefined;
  }
  return matches.length === 1 ? matches[0] : undefined;
}

/** Merges scope-tag prose only when its subject identifies one AST-derived occurrence. */
function mergeScopeDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const authored of doc.scopes) {
    let matches = acc.scopes;
    if (authored.prelude) {
      const key = scopeKey(authored.prelude);
      if (key.status !== "valid") continue;
      matches = acc.scopes.filter((scope) => {
        const candidate = scopeKey(scope.prelude);
        return candidate.status === "valid" && candidate.key === key.key;
      });
    }
    if (matches.length === 1 && authored.description?.trim()) {
      matches[0].description = authored.description;
    }
  }
}

/** Combines consumed custom properties with authored descriptions. */
function entryConsumedTokens(doc: ParsedDoc, acc: Collected): Map<string, CssTokenConsumed> {
  const consumedTokens = new Map<string, CssTokenConsumed>();
  for (const tokenName of acc.consumed) consumedTokens.set(tokenName, { name: tokenName });
  for (const [authoredName, description] of doc.tokens) {
    const parsedName = parseCssDocPropertyName(authoredName);
    if (
      !parsedName?.prefixed ||
      authoredName.slice(parsedName.authoredName.length).trim().length > 0
    ) {
      continue;
    }
    const consumed = consumedTokens.get(parsedName.canonicalName);
    if (consumed && !consumed.description?.trim() && description.trim()) {
      consumed.description = description;
    }
  }
  return consumedTokens;
}

/** Finds authored wrapper documentation by selector identity. */
function wrapperDocumentation(
  doc: ParsedDoc,
  selector: string,
): { name: string; description: string } | undefined {
  const key = selectorKey(selector, "wrapper");
  if (key.status !== "valid") return undefined;
  for (const [name, description] of doc.wrappers) {
    const candidate = selectorKey(doc.wrapperSelectors.get(name) ?? `.${name}`, "wrapper");
    if (candidate.status === "valid" && candidate.key === key.key) return { name, description };
  }
  return undefined;
}

/** Applies authored wrapper descriptions throughout a structure tree. */
function applyWrappersToNodes(doc: ParsedDoc, nodes: StructureNode[]): void {
  for (const node of nodes) {
    const documentation = wrapperDocumentation(doc, node.selector);
    if (documentation?.description) node.description = documentation.description;
    if (documentation && documentation.name !== deriveSelectorName(node.selector)) {
      node.name = documentation.name;
    }
    applyWrappersToNodes(doc, node.children);
    for (const variant of node.variants ?? []) applyWrappersToNodes(doc, variant.nodes);
  }
}

/** Applies wrapper prose to the parsed structure and its variants. */
function applyWrapperDescriptions(doc: ParsedDoc): void {
  const { structure } = doc;
  if (doc.wrappers.size === 0 || !structure?.length) return;
  applyWrappersToNodes(doc, structure);
  for (const variant of doc.structureVariants ?? []) {
    if (variant.nodes !== structure) applyWrappersToNodes(doc, variant.nodes);
  }
}

/** Combines member names and declarations while preserving private flags. */
function entryMemberDeclarations(doc: ParsedDoc): NonNullable<CssDocEntry["memberDeclarations"]> {
  const memberDeclsByName = new Map<string, { name: string; private: boolean }>();
  for (const member of doc.memberEntries) {
    const existing = memberDeclsByName.get(member.name);
    if (existing) {
      existing.private ||= member.private;
      continue;
    }
    memberDeclsByName.set(member.name, { ...member });
  }
  const memberDeclarations = [...memberDeclsByName.values()];
  return memberDeclarations;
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
  const name = options.isRecordBoundary
    ? options.isRecordBoundary(node.text)
    : recordNameOf(node.toString(), configuration);
  if (!name) return undefined;
  const start = node.source?.start;
  const source: CssSource | undefined =
    options.fileName || start
      ? { file: options.fileName, line: start?.line, column: start?.column }
      : undefined;
  return {
    name,
    doc: parseDocComment(node.toString(), configuration, parse),
    nodes: [],
    source,
  };
}

/** Split a stylesheet into record segments using its configured documentation boundaries. */
function collectDocRecords(
  css: string,
  configuration: CssDocConfiguration,
  options: ParseOptions,
): CssDocRecord[] {
  const parse = options.parse ?? parsePostcss;
  const root = parse(css);
  const records: CssDocRecord[] = [];
  let current: CssDocRecord | null = null;
  for (const node of root.nodes) {
    if (node.type === "comment") {
      const record = recordFromComment(node, css, configuration, parse, options);
      if (record) {
        current = record;
        records.push(current);
        continue;
      }
    }
    if (current) current.nodes.push(node);
  }
  return records;
}

/**
 * Parse a CSS string into a documentation model. Records are delimited by `/**` doc comments carrying a
 * record tag (`@component`/`@name` by default; override via {@link ParseOptions.isRecordBoundary});
 * everything from one boundary comment to the next belongs to that record.
 *
 * @param css - The CSS source (a generated stylesheet, with authored doc comments).
 * @param options - {@link ParseOptions}.
 * @returns One {@link CssDocEntry} per record, in document order.
 *
 * @example
 * ```ts
 * import { parseCssDocs } from "@cssdoc/core";
 *
 * const [badge] = parseCssDocs(badgeCssWithDocComments);
 * badge.modifiers.map((m) => m.name); // ["-color-danger", "-color-success", …]
 * ```
 */
export function parseCssDocs(css: string, options: ParseOptions = {}): CssDocEntry[] {
  const configuration = options.configuration ?? new CssDocConfiguration();
  const matcher = new ModifierMatcher(
    resolveModifierConvention(options.modifierConvention ?? configuration.modifierConvention),
  );
  const entries = collectDocRecords(css, configuration, options).map((record) =>
    buildEntry(
      record.name,
      record.doc,
      record.nodes,
      matcher,
      configuration.inlineComments,
      record.source,
    ),
  );
  return options.deferInheritance
    ? entries
    : resolveDocumentationInheritance(entries, configuration);
}

export { ampStaysAtScope, scopeMatchesBase, scopePreludeBase } from "./parse-scope.ts";

export { containsStyleRule, readCssPropertyDescriptors } from "./parse-collectors.ts";
