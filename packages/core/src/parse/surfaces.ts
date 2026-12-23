import {
  CSSDOC_ATTRIBUTE_STATE_SELECTOR,
  CSSDOC_CUSTOM_STATE_SELECTOR,
  ASTERISK_CHAR,
  BRACKET_OPEN_CHAR,
  BRACKET_CLOSE_CHAR,
  COLON_CHAR,
  DOT_CHAR,
  EQUALS_CHAR,
} from "@cssdoc/regex";

import type { InlineCommentMode } from "../configuration.ts";
import {
  deriveSelectorName,
  splitModifierArg,
  type DocModifier,
  type DocSurfaceDeclaration,
  type ParsedDoc,
} from "../grammar.ts";
import { parsePartModifierArg } from "../grammar/headers.ts";
import type {
  CssCondition,
  CssModifier,
  CssPart,
  CssPropertyDeclared,
  CssState,
  CssTokenConsumed,
  StructureNode,
} from "../model.ts";
import type { ModifierMatcher } from "../modifier.ts";
import { selectorPartCandidates, selectorPartName } from "../part-identity.ts";
import { resolvePartModifierSubject } from "../part-modifier-identity.ts";
import { parseCssDocPropertyName } from "../property-name.ts";
import { indeterminatePreludeKeys, queryKey, supportsKey } from "../query-normalization.ts";
import { parseReference } from "../reference.ts";
import {
  matchSelectorSubject,
  modifiersMatchingSelector,
  scopeKey,
  selectorKey,
  type SelectorSubjectMatcher,
} from "../selector-normalization.ts";
import { requiredCapture, unquote, type Collected } from "./collectors.ts";

/**
 * Combine a member's authored tag prose with an inline `/* … *\/` comment, per the configured
 * {@link InlineCommentMode}. Either side may be absent; when both are present, `append`/`prepend` join
 * them (tag-first / comment-first), `replace` takes the comment, and `ignore` keeps only the tag.
 */
export function combineDescription(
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
  const qualified = parsePartModifierArg(subject);
  if (qualified) {
    const found = resolvePartModifierSubject(
      [...acc.parts.values()],
      qualified.owner,
      qualified.modifier,
    );
    return found.status === "resolved" ? found.modifier : undefined;
  }
  const selector = [".", "[", "#", ":"].some((prefix) => subject.startsWith(prefix))
    ? subject
    : matcher.selectorFor(subject);
  const key = selectorKey(selector, "modifier");
  if (key.status !== "valid") return undefined;
  const selectorFor = (name: string) => matcher.selectorFor(name);
  const rootMatches = modifiersMatchingSelector([...acc.modifiers.values()], key.key, selectorFor);
  if (rootMatches.length === 1) return rootMatches[0];
  if (rootMatches.length > 1) return undefined;
  const partMatches = modifiersMatchingSelector(
    [...acc.parts.values()].flatMap((part) => part.modifiers ?? []),
    key.key,
    selectorFor,
  );
  return partMatches.length === 1 ? partMatches[0] : undefined;
}

/** Resolves authored aliases and replacements only after all CSS-backed surfaces are collected. */
export function mergeAuthoredRelationships(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
): void {
  for (const [name, authored] of doc.modifiers) {
    if (isQualifiedModifierDocumentation(doc, name, authored)) continue;
    const source = resolveAuthoredModifier(doc.modifierSelectors.get(name) ?? name, acc, matcher);
    if (!source) continue;
    mergeAuthoredReplacement(source, authored, acc, matcher);
    mergeAuthoredAlias(source, authored, acc, matcher);
  }
  for (const declaration of doc.surfaceDeclarations) {
    mergeQualifiedModifierRelationship(declaration, acc, matcher);
  }
}

/** Applies relationship metadata to a qualified CSS-backed modifier. */
function mergeQualifiedModifierRelationship(
  declaration: DocSurfaceDeclaration,
  acc: Collected,
  matcher: ModifierMatcher,
): void {
  if (declaration.kind !== "modifier" || !parsePartModifierArg(declaration.selector)) return;
  const source = resolveAuthoredModifier(declaration.selector, acc, matcher);
  if (!source) return;
  mergeAuthoredReplacement(source, declaration.documentation, acc, matcher);
  mergeAuthoredAlias(source, declaration.documentation, acc, matcher);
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
  matchSurface: SelectorSubjectMatcher,
  kind: "modifier" | "part",
): boolean {
  if (!explicitSelector && existingSelector) return true;
  if (matchSurface(subject, kind) !== "found") return false;
  return !existingSelector || matchSelectorSubject(existingSelector, [subject], kind) === "found";
}

/** Recognizes a CSS-derived family whose synthetic selector names the authored subject. */
function matchesAuthoredFamily(
  existing: CssModifier | undefined,
  existingSelector: string | undefined,
  subject: string,
  matcher: ModifierMatcher,
): boolean {
  return Boolean(
    matcher.convention.structure === "attribute" &&
    existing?.pattern &&
    existingSelector &&
    matchSelectorSubject(subject, [existingSelector], "modifier") === "found",
  );
}

/** A class family is backed when an owned concrete modifier matches it. */
function hasConcreteFamily(
  name: string,
  subject: string,
  acc: Collected,
  matcher: ModifierMatcher,
): boolean {
  return (
    matcher.convention.structure !== "attribute" &&
    name.includes(ASTERISK_CHAR) &&
    subject === matcher.selectorFor(name) &&
    [...acc.modifiers.values()].some(
      (candidate) => !candidate.pattern && matcher.matchesModifier(name, candidate.name),
    )
  );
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

/** Returns the CSS subject for a previously collected modifier. */
function existingModifierSelector(
  existing: CssModifier | undefined,
  matcher: ModifierMatcher,
): string | undefined {
  return existing ? (existing.selector ?? matcher.selectorFor(existing.name)) : undefined;
}

/** Merges one authored modifier into its CSS-backed surface. */
function mergeAuthoredModifier(
  [authoredName, mdoc]: [string, DocModifier],
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
  matchSurface: SelectorSubjectMatcher,
): void {
  const modName = matcher.normalizeMember(authoredName);
  const selector = doc.modifierSelectors.get(authoredName);
  const derivedName = selector ? matcher.normalizeMember(splitModifierArg(selector).name) : modName;
  const existing = acc.modifiers.get(derivedName);
  if (derivedName !== modName && acc.modifiers.has(modName)) return;

  const subject = selector ?? matcher.selectorFor(modName);
  const existingSelector = existingModifierSelector(existing, matcher);
  const sameFamily = matchesAuthoredFamily(existing, existingSelector, subject, matcher);
  if (
    !sameFamily &&
    !hasConcreteFamily(modName, subject, acc, matcher) &&
    !matchesAuthoredSurface(subject, selector, existingSelector, matchSurface, "modifier")
  ) {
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

/** Merges a modifier annotation only when it identifies one CSS-derived part modifier. */
function mergePartModifier(
  [name, documentation]: [string, DocModifier],
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
): boolean {
  const selector = doc.modifierSelectors.get(name) ?? matcher.selectorFor(name);
  const key = selectorKey(selector, "modifier");
  if (key.status !== "valid") return false;
  const matching = [...acc.parts.values()].flatMap((part) =>
    modifiersMatchingSelector(part.modifiers ?? [], key.key, (member) =>
      matcher.selectorFor(member),
    ).map((modifier) => ({ part, modifier })),
  );
  if (matching.length === 0) return false;
  const rootMatches = modifiersMatchingSelector(acc.modifiers.values(), key.key, (member) =>
    matcher.selectorFor(member),
  );
  if (rootMatches.length > 0) return false;
  if (matching.length !== 1) return true;
  const { part, modifier } = matching[0];
  const normalized = matcher.normalizeMember(name);
  if (part.modifiers?.some((item) => item !== modifier && item.name === normalized)) return true;
  mergeExistingModifier(modifier, documentation, modifierDocumentation(documentation), inlineMode);
  if (modifier.name !== normalized) {
    modifier.selector ??= selector;
    modifier.name = normalized;
  }
  return true;
}

/** Merges authored modifier documentation only into CSS-backed surfaces. */
export function mergeAuthoredModifiers(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
  matchSurface: SelectorSubjectMatcher,
): void {
  for (const authored of doc.modifiers) {
    if (isQualifiedModifierDocumentation(doc, authored[0], authored[1])) continue;
    if (!mergePartModifier(authored, doc, acc, matcher, inlineMode)) {
      mergeAuthoredModifier(authored, doc, acc, matcher, inlineMode, matchSurface);
    }
  }
  mergeQualifiedPartModifiers(doc, acc, matcher, inlineMode);
}

/** Identifies modifier-map entries backed by an owner-qualified declaration. */
function isQualifiedModifierDocumentation(
  doc: ParsedDoc,
  name: string,
  documentation: DocModifier,
): boolean {
  return doc.surfaceDeclarations.some(
    (item) =>
      item.kind === "modifier" &&
      item.name === name &&
      item.documentation === documentation &&
      parsePartModifierArg(item.selector) !== undefined,
  );
}

/** Attaches owner-qualified prose only to an existing unique part modifier. */
function mergeQualifiedPartModifiers(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
): void {
  for (const declaration of doc.surfaceDeclarations) {
    mergeQualifiedPartModifier(declaration, acc, matcher, inlineMode);
  }
}

/** Applies one owner-qualified annotation to its uniquely resolved part modifier. */
function mergeQualifiedPartModifier(
  declaration: DocSurfaceDeclaration,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
): void {
  if (declaration.kind !== "modifier") return;
  const parsed = parsePartModifierArg(declaration.selector);
  if (!parsed) return;
  const found = resolvePartModifierSubject([...acc.parts.values()], parsed.owner, parsed.modifier);
  if (found.status !== "resolved") return;
  const explicitName = declaration.name !== splitModifierArg(declaration.selector).name;
  const name = explicitName ? matcher.normalizeMember(declaration.name) : found.modifier.name;
  if (found.part.modifiers?.some((item) => item !== found.modifier && item.name === name)) return;
  mergeExistingModifier(
    found.modifier,
    declaration.documentation,
    modifierDocumentation(declaration.documentation),
    inlineMode,
  );
  if (name !== found.modifier.name) {
    found.modifier.selector ??= parsed.modifier;
    found.modifier.name = name;
  }
}

/** Attaches effects to a uniquely matched CSS-derived modifier. */
export function mergeAuthoredEffects(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
): void {
  for (const effect of doc.affects) {
    const modifier = effectSourceModifier(effect.source, acc, matcher);
    if (!modifier) continue;
    for (const target of effect.targets) {
      if (!parseReference(target).ok) continue;
      modifier.affects ??= [];
      modifier.affects.push({ target, description: effect.description });
    }
  }
}

/** Resolves an effect source only when it has a supported selector shape. */
function effectSourceModifier(
  source: string,
  acc: Collected,
  matcher: ModifierMatcher,
): CssModifier | undefined {
  if (!parsePartModifierArg(source) && selectorKey(source, "modifier").status !== "valid") {
    return undefined;
  }
  return resolveAuthoredModifier(source, acc, matcher);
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

/** Finds the CSS-derived identity behind an authored part or alias. */
function partNameForMerge(part: string, selector: string | undefined, acc: Collected): string {
  if (!selector) return part;
  const candidates = selectorPartCandidates(selector, acc.parts);
  if (candidates.length === 1) return candidates[0];
  return acc.parts.has(part) ? part : selectorPartName(selector);
}

/** A shared derived name doesn't identify distinct attribute selector surfaces. */
function matchingPart(
  candidate: CssPart | undefined,
  selector: string | undefined,
): CssPart | undefined {
  if (!candidate || !selector) return candidate;
  return matchSelectorSubject(candidate.selector ?? `.${candidate.name}`, [selector], "part") ===
    "found"
    ? candidate
    : undefined;
}

/** Merge one authored part's prose and selector with any AST-derived part record. */
function mergePartDescription(
  part: string,
  description: string,
  selector: string | undefined,
  acc: Collected,
  inlineMode: InlineCommentMode,
  matchSurface: SelectorSubjectMatcher,
): void {
  const derivedName = partNameForMerge(part, selector, acc);
  const existing = matchingPart(acc.parts.get(derivedName), selector);
  if (derivedName !== part && acc.parts.has(part)) return;
  const subject = selector ?? `.${part}`;
  const existingSelector = existing ? (existing.selector ?? `.${existing.name}`) : undefined;
  if (!matchesAuthoredSurface(subject, selector, existingSelector, matchSurface, "part")) {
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
export function mergePartDescriptions(
  doc: ParsedDoc,
  acc: Collected,
  inlineMode: InlineCommentMode,
  matchSurface: SelectorSubjectMatcher,
): void {
  for (const [part, description] of doc.parts) {
    mergePartDescription(
      part,
      description,
      doc.partSelectors.get(part),
      acc,
      inlineMode,
      matchSurface,
    );
  }
}

/** Merges authored descriptions into AST-derived model entries without creating new surfaces. */
export function mergeDirectDescriptions<T extends { name: string; description?: string }>(
  descriptions: ReadonlyMap<string, string>,
  collected: Map<string, T>,
): void {
  for (const [name, description] of descriptions) {
    const existing = collected.get(name);
    if (existing) existing.description = description || existing.description;
  }
}

/** Merges authored descriptions into AST-derived pseudo-element entries. */
export function mergePseudoDescriptions(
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

/** CSS evidence on a descendant must not become a root state through authored prose. */
function authoredStateIsDescendant(rawState: string, acc: Collected): boolean {
  const subject =
    rawState.startsWith(":") || rawState.startsWith(".") || rawState.startsWith("[")
      ? rawState
      : `:state(${rawState})`;
  return (
    matchSelectorSubject(subject, acc.selectors, "state") === "found" &&
    matchSelectorSubject(subject, acc.rootSelectors, "state") !== "found"
  );
}

/** Merges authored state descriptions with selector-derived states. */
export function mergeStateDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const [rawState, description] of doc.cssStates) {
    const identity = authoredStateIdentity(rawState);
    if (authoredStateIsDescendant(rawState, acc)) continue;
    const existing = acc.states.get(identity.name);
    if (existing) existing.description = description || existing.description;
    else {
      acc.states.set(identity.name, {
        ...identity,
        description: description || undefined,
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
    description: prop.description ?? existing?.description,
  };
}

/** Merges authored custom-property details with CSS declarations. */
export function mergePropertyDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const prop of doc.cssProperties) {
    const existing = acc.declared.get(prop.name);
    acc.declared.set(prop.name, mergePropertyDescription(prop, existing));
  }
}

/** Merges authored prose into matching condition entries. */
export function mergeConditionDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const cond of doc.conditions) {
    for (const existing of matchingConditions(cond, acc.conditionOccurrences)) {
      existing.description = cond.description || existing.description;
    }
  }
}

/** Builds the CSS-aware identity for an authored or collected condition. */
function conditionKey(condition: CssCondition) {
  const prelude = condition.containerName
    ? `${condition.containerName} ${condition.query}`
    : condition.query;
  return condition.type === "supports" ? supportsKey(prelude) : queryKey(prelude, condition.type);
}

/** Resolves a condition only when all relevant occurrences have an unambiguous identity. */
function matchingConditions(
  authored: CssCondition,
  occurrences: readonly CssCondition[],
): CssCondition[] {
  const key = conditionKey(authored);
  if (key.status !== "valid") return [];
  const matches: CssCondition[] = [];
  for (const condition of occurrences) {
    if (condition.type !== authored.type) continue;
    const candidate = conditionKey(condition);
    if (candidate.status !== "valid") return [];
    if (candidate.key === key.key) matches.push(condition);
    else if (indeterminatePreludeKeys(candidate, key, authored.type)) return [];
  }
  return matches;
}

/** Merges scope-tag prose only when its subject identifies one AST-derived occurrence. */
export function mergeScopeDescriptions(doc: ParsedDoc, acc: Collected): void {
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
export function entryConsumedTokens(doc: ParsedDoc, acc: Collected): Map<string, CssTokenConsumed> {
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
export function applyWrapperDescriptions(doc: ParsedDoc): void {
  const { structure } = doc;
  if (doc.wrappers.size === 0 || !structure?.length) return;
  applyWrappersToNodes(doc, structure);
  for (const variant of doc.structureVariants ?? []) {
    if (variant.nodes !== structure) applyWrappersToNodes(doc, variant.nodes);
  }
}
