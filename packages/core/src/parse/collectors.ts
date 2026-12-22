import {
  CSSDOC_ATTRIBUTE_SELECTOR,
  CSSDOC_ATTRIBUTE_STATE_SELECTOR,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  CSSDOC_CUSTOM_STATE_SELECTOR,
  CSSDOC_SCANNED_PSEUDO_SELECTOR,
  CSSDOC_SHADOW_PART_SELECTOR,
  WHITESPACE_RUN,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  EQUALS_CHAR,
  PAREN_OPEN_CHAR,
  type NamedRegExp,
} from "@cssdoc/regex";
import { ident } from "css-tree";
import { list, type ChildNode, type Comment, type Rule } from "postcss";

import type { InlineCommentMode } from "../configuration.ts";
import { parseCssString } from "../css-string.ts";
import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";
import { stripCommentFraming } from "../grammar.ts";
import { dynamicModifierFamilies, staticSelectorForRule } from "../interpolated-selector.ts";
import { hasDynamicAtRulePrelude, hasDynamicInterpolation } from "../interpolation.ts";
import type {
  CssAnimation,
  CssCondition,
  CssFunction,
  CssLayer,
  CssModifier,
  CssPart,
  CssPropertyDeclared,
  CssPseudoElement,
  CssScope,
  CssSourceSpan,
  CssState,
  ParseOptions,
} from "../model.ts";
import type { ModifierMatcher } from "../modifier.ts";
import { parseCssDocPropertyName } from "../property-name.ts";
import { selectorModifiers } from "../selector-modifiers.ts";
import { scopeRoots } from "./part-pseudo-selectors.ts";
import { collectDynamicParts, collectScopedParts, collectSelectorElements } from "./parts.ts";
import {
  ampStaysAtScope,
  rootCompound,
  scopeMatchesBase,
  scopePreludeBase,
  containsStyleRule,
} from "./scope.ts";

/** Form-control elements that give `:optional` an explicit state meaning. */
const OPTIONAL_FORM_CONTROL_SELECTOR =
  /(?:input|select|textarea|button|option|optgroup|fieldset|output|progress)\b/iu;

export { containsStyleRule } from "./scope.ts";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches the shared prefix for CSS custom-function names. */
const FUNCTION_NAME: typeof CSSDOC_CUSTOM_FUNCTION_PREFIX = CSSDOC_CUSTOM_FUNCTION_PREFIX;
/** Captures a custom function's parameter list. */
const PARAMETERS = /^[^(]*\((?<parameters>[^)]*)\)/u as NamedRegExp<
  LocalCaptureNames["parse/collectors.PARAMETERS"]
>;
/** Captures the return type from custom function parameters. */
const RETURNS = /\breturns\s(?<result>.+)$/iu as NamedRegExp<
  LocalCaptureNames["parse/collectors.RETURNS"]
>;
/** Captures the replacement selector from an inline deprecation comment. */
const DEPRECATED = /@deprecated.*?use\s+(?<reference>\.[\w-]+|\[[^\]]*\])/u as NamedRegExp<
  LocalCaptureNames["parse/collectors.DEPRECATED"]
>;
/** Recognizes TODO markers in inline comments. */
const TODO: RegExp = /(?:^|\s)@todo\b/u;
/** Removes a leading TODO marker and its separator. */
const TODO_PREFIX: RegExp = /^@todo\b[:\s]*/u;
/** Recognizes cssdoc control directives that are not prose. */
const CSSDOC_DIRECTIVE: RegExp = /^\s*cssdoc-/u;
/** Parses a true value in a CSS property descriptor. */
const TRUE: RegExp = /^true$/iu;
/** Removes complete attribute selectors before matching chained state classes. */
const ATTRIBUTE_SELECTOR = new RegExp(CSSDOC_ATTRIBUTE_SELECTOR, "gu");
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches whitespace runs when normalizing inline comment prose. */
const WHITESPACE = new RegExp(WHITESPACE_RUN, "gu");
/** Returns a required named capture or throws when it did not participate. */
export function requiredCapture(value: string | undefined): string {
  if (value === undefined) throw new Error("A required regex capture did not participate");
  return value;
}

/** Trims surrounding quotes from a CSS string value. */
export const unquote = (value: string): string => {
  const QUOTES: RegExp = /^["']|["']$/gu;
  return value.trim().replaceAll(QUOTES, "");
};
/** Accumulates AST-derived and inline-comment facts for one record. */
export interface Collected {
  className: string;
  selectors: string[];
  rootSelectors: string[];
  modifiers: Map<string, CssModifier>;
  parts: Map<string, CssPart>;
  shadowParts: Map<string, CssPart>;
  pseudoElements: Map<string, CssPseudoElement>;
  partPseudoRuleDescriptions: Map<Rule, string>;
  states: Map<string, CssState>;
  consumed: Set<string>;
  declared: Map<string, CssPropertyDeclared>;
  functions: Map<string, CssFunction>;
  animations: Map<string, CssAnimation>;
  layers: Map<string, CssLayer>;
  conditions: CssCondition[];
  conditionOccurrences: CssCondition[];
  scopes: CssScope[];
  todos: string[];
  annotations: Map<number, string>;
  refs: number[];
}

/** Creates an empty accumulator for one record's derived CSS facts. */
export function createCollected(className: string): Collected {
  return {
    className,
    selectors: [],
    rootSelectors: [],
    partPseudoRuleDescriptions: new Map(),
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

/** Parse inline refs from plain text, capturing optional prose (`@ref 1. Prevent…`). */
function parseInlineRefs(text: string): { refs: number[]; annotations: Map<number, string> } {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const INLINE_REF = /@ref\s+(?<number>\d+)\.?\s*(?<description>[^\n]*)/gu as NamedRegExp<
    LocalCaptureNames["parse/collectors.INLINE_REF"]
  >;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  const refs: number[] = [];
  const annotations = new Map<number, string>();
  for (let m = INLINE_REF.exec(text); m; m = INLINE_REF.exec(text)) {
    const n = Number(requiredCapture(m.groups.number));
    refs.push(n);
    const prose = requiredCapture(m.groups.description).trim();
    if (prose) annotations.set(n, prose);
  }
  return { refs, annotations };
}

/** Record a conditional-support block, de-duplicating by type + query. */
function addCondition(acc: Collected, condition: CssCondition): void {
  acc.conditionOccurrences.push(condition);
  const exists = acc.conditions.some(
    (c) =>
      c.type === condition.type &&
      c.query === condition.query &&
      c.containerName === condition.containerName,
  );
  if (!exists) acc.conditions.push(condition);
}

/** Derive a CSS custom function from an `@function` at-rule. */
function collectFunction(
  node: Extract<ChildNode, { type: "atrule" }>,
  acc: Collected,
  interpolations?: ParseOptions["interpolations"],
): void {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const PARAMETER = /(?<name>--[\w-]+)/gu as NamedRegExp<
    LocalCaptureNames["parse/collectors.PARAMETER"]
  >;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  const params = node.params.trim();
  const nameMatch = FUNCTION_NAME.exec(params);
  if (!nameMatch) return;
  const name = requiredCapture(nameMatch.groups.name);
  const paren = PARAMETERS.exec(params);
  const parameters: string[] = [];
  if (paren) {
    const text = requiredCapture(paren.groups.parameters);
    for (let match = PARAMETER.exec(text); match; match = PARAMETER.exec(text)) {
      parameters.push(requiredCapture(match.groups.name));
    }
  }
  const returns = RETURNS.exec(params);
  let result = returns?.groups.result?.trim();
  if (!result) {
    const resultDecl = node.nodes?.find((n) => n.type === "decl" && n.prop === "result");
    if (
      resultDecl &&
      "value" in resultDecl &&
      !hasDynamicInterpolation(resultDecl, interpolations)
    ) {
      result = resultDecl.value.trim();
    }
  }
  acc.functions.set(name, { name, parameters, result });
}

/** Holds traversal-local selector, scope, and inline-comment settings. */
export interface CollectionContext {
  matcher: ModifierMatcher;
  baseNoDot: string;
  typeRoot: boolean;
  rootSelector?: string;
  prefixNoDot: string;
  inScope: boolean;
  inStyleRule: boolean;
  inlineMode: InlineCommentMode;
  // Always the record's own base or undefined, never a different scope's base.
  ampBase?: string;
  // Surface matching validates full authored ancestry without lending it to modifier matching.
  surfaceAmpBase?: string;
  // Descendant @selector compounds must not borrow their parent's truncated base.
  ownScopeEligible: boolean;
  globalUtility: boolean;
  interpolations?: ParseOptions["interpolations"];
}

/** Holds prose and deprecation data until the next CSS rule consumes it. */
interface PendingMemberDocumentation {
  canonical?: string;
  target?: string;
  targetSpan?: CssSourceSpan;
  description?: string;
}

/** Captures the source range of an inline CSS comment when available. */
function commentSourceSpan(node: Comment): CssSourceSpan | undefined {
  const start = node.source?.start;
  const end = node.source?.end ?? start;
  return start && end
    ? {
        start: { line: start.line, column: start.column },
        end: { line: end.line, column: end.column },
      }
    : undefined;
}

/** Collects annotation refs, TODOs, and pending prose from an inline comment. */
function collectComment(
  node: Comment,
  acc: Collected,
  context: CollectionContext,
  pending: PendingMemberDocumentation,
): void {
  const { text } = node;
  const references = parseInlineRefs(stripCommentFraming(text));
  for (const [ref, prose] of references.annotations) acc.annotations.set(ref, prose);
  for (const ref of references.refs) acc.refs.push(ref);
  const dep = DEPRECATED.exec(text);
  if (dep) {
    pending.target = requiredCapture(dep.groups.reference);
    pending.canonical = context.matcher.normalizeMember(pending.target);
    pending.targetSpan = commentSourceSpan(node);
  } else if (TODO.test(text)) {
    const todo = stripCommentFraming(text).replace(TODO_PREFIX, "").trim();
    if (todo) acc.todos.push(todo);
  } else if (!CSSDOC_DIRECTIVE.test(text) && context.inlineMode !== "ignore") {
    const prose = stripCommentFraming(text).replaceAll(WHITESPACE, " ").trim();
    if (prose) pending.description = prose;
  }
}

/** Collects custom properties consumed by var() references. */
function collectConsumedTokens(value: string, acc: Collected): void {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const VAR = /var\(\s*(?<name>--[A-Za-z][\w\-]*)/gu as NamedRegExp<
    LocalCaptureNames["parse/collectors.VAR"]
  >;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  for (let match = VAR.exec(value); match; match = VAR.exec(value)) {
    acc.consumed.add(requiredCapture(match.groups.name));
  }
}

/** Avoids inferring token references from a declaration containing dynamic source. */
function collectDeclaration(
  node: Extract<ChildNode, { type: "decl" }>,
  acc: Collected,
  context: CollectionContext,
): void {
  if (hasDynamicInterpolation(node, context.interpolations)) return;
  collectConsumedTokens(node.value, acc);
}

/** Decodes CSS string escapes in a registered syntax descriptor. */
function decodePropertySyntax(syntax: string | undefined): string | undefined {
  return syntax === undefined ? undefined : (parseCssString(syntax) ?? unquote(syntax));
}

/** Collects the descriptors declared by an `@property` rule. */
function collectProperty(
  node: Extract<ChildNode, { type: "atrule" }>,
  acc: Collected,
  interpolations?: ParseOptions["interpolations"],
): void {
  const property = readCssPropertyRegistration(node, interpolations);
  acc.declared.set(property.name, property);
}

/** Converts CSS registration descriptors into model fields. */
export function readCssPropertyRegistration(
  node: Extract<ChildNode, { type: "atrule" }>,
  interpolations?: ParseOptions["interpolations"],
): CssPropertyDeclared {
  const rawName = node.params.trim();
  const parsedName = parseCssDocPropertyName(rawName);
  const name =
    parsedName?.prefixed && parsedName.authoredName === rawName
      ? parsedName.canonicalName
      : rawName;
  const {
    inherits,
    initialValue: initial,
    syntax,
  } = readCssPropertyDescriptors(node, interpolations);
  return {
    name,
    syntax: decodePropertySyntax(syntax),
    ...(syntax === undefined ? {} : { syntaxSource: "css" as const }),
    inherits: inherits === undefined ? undefined : TRUE.test(inherits.trim()),
    ...(inherits === undefined ? {} : { inheritsSource: "css" as const }),
    initialValue: initial === undefined ? undefined : initial.trim(),
    ...(initial === undefined ? {} : { initialValueSource: "css" as const }),
  };
}

/**
 * Read the authored descriptor values from a CSS property registration.
 *
 * @param node - Parsed property at-rule.
 * @param interpolations - Dynamic source ranges excluded from descriptor values.
 * @returns Raw syntax, inheritance, and initial-value descriptors without model normalization.
 */
export function readCssPropertyDescriptors(
  node: Extract<ChildNode, { type: "atrule" }>,
  interpolations?: ParseOptions["interpolations"],
): {
  syntax: string | undefined;
  inherits: string | undefined;
  initialValue: string | undefined;
} {
  const decl = (prop: string): string | undefined => {
    const d = node.nodes?.find((n) => n.type === "decl" && n.prop === prop);
    return d && "value" in d && !hasDynamicInterpolation(d, interpolations) ? d.value : undefined;
  };
  return {
    syntax: decl("syntax"),
    inherits: decl("inherits"),
    initialValue: decl("initial-value"),
  };
}

/** Adds a container condition from an `@container` prelude. */
function collectContainer(params: string, acc: Collected): void {
  let containerName: string | undefined;
  let query = params;
  if (params && !params.startsWith(PAREN_OPEN_CHAR)) {
    const sp = params.indexOf(" ");
    if (sp > 0) {
      containerName = params.slice(0, sp);
      query = params.slice(sp + 1).trim();
    }
  }
  addCondition(acc, { type: "container", query, containerName });
}

/** Collects properties, functions, animations, and named at-rule facts. */
function collectNamedAtRule(
  node: Extract<ChildNode, { type: "atrule" }>,
  acc: Collected,
  interpolations?: ParseOptions["interpolations"],
): void {
  if (node.name === "property") {
    collectProperty(node, acc, interpolations);
  } else if (node.name === "function") {
    collectFunction(node, acc, interpolations);
  } else if (node.name === "keyframes") {
    const name = node.params.trim();
    if (name) acc.animations.set(name, { name });
  } else {
    collectNamedAtRuleTail(node, acc);
  }
}

/** Collects layer, container, and condition at-rules after identity at-rules. */
function collectNamedAtRuleTail(
  node: Extract<ChildNode, { type: "atrule" }>,
  acc: Collected,
): void {
  if (node.name === "layer") {
    for (const raw of node.params.split(",")) {
      const name = raw.trim();
      if (name) acc.layers.set(name, { name });
    }
  } else if (node.name === "container") {
    collectContainer(node.params.trim(), acc);
  } else if (node.name === "supports" || node.name === "media") {
    addCondition(acc, { type: node.name, query: node.params.trim() });
  }
}

/** Collects model facts represented by supported CSS at-rules. */
function collectAtRule(
  node: Extract<ChildNode, { type: "atrule" }>,
  acc: Collected,
  inStyleRule: boolean,
  interpolations?: ParseOptions["interpolations"],
): void {
  if (
    node.name.toLowerCase() === "scope" &&
    node.nodes &&
    containsStyleRule(node.nodes, inStyleRule)
  ) {
    acc.scopes.push({ prelude: node.params.trim() });
  }
  collectNamedAtRule(node, acc, interpolations);
}

/** Collects CSS-backed parts from explicit scope roots. */
function collectScopeRootParts(
  node: Extract<ChildNode, { type: "atrule" }>,
  acc: Collected,
  context: CollectionContext,
): void {
  if (
    node.name.toLowerCase() !== "scope" ||
    !node.nodes ||
    !containsStyleRule(node.nodes, context.inStyleRule)
  ) {
    return;
  }
  for (const root of scopeRoots(node.params) ?? []) {
    acc.selectors.push(root);
    collectSelectorElements(root, acc, context);
  }
}

/** Updates selector-scope context when traversing an `@scope` rule. */
function atRuleContext(
  node: Extract<ChildNode, { type: "atrule" }>,
  context: CollectionContext,
): CollectionContext {
  if (node.name !== "scope") return context;
  if (hasDynamicAtRulePrelude(node, context.interpolations)) {
    return { ...context, inScope: true, ampBase: undefined, surfaceAmpBase: undefined };
  }
  const ampBase =
    context.ownScopeEligible && scopeMatchesBase(scopePreludeBase(node.params), context.baseNoDot)
      ? context.baseNoDot
      : undefined;
  const surfaceAmpBase = scopeMatchesBase(scopePreludeBase(node.params), context.baseNoDot)
    ? context.baseNoDot
    : undefined;
  return { ...context, inScope: true, ampBase, surfaceAmpBase };
}

/** Collect custom-state names matched by the shared CSS selector pattern. */
function collectCustomStateSelectors(
  selector: string,
  acc: Collected,
  pattern: typeof CSSDOC_CUSTOM_STATE_SELECTOR,
): void {
  collectNamedSelectorMatches(selector, acc.states, pattern, (name) => ({ name, kind: "custom" }));
}

/** Collect pseudo-class states exposed by the modifier convention. */
function collectPseudoClassStates(
  selector: string,
  acc: Collected,
  matcher: ModifierMatcher,
): void {
  for (const state of matcher.pseudoStatesIn(selector)) {
    if (state.name === "optional" && !OPTIONAL_FORM_CONTROL_SELECTOR.test(selector)) {
      continue;
    }
    if (!acc.states.has(state.name)) {
      acc.states.set(state.name, { name: state.name, kind: "pseudo-class" });
    }
  }
}

/** Collect aria/data-state selectors with their source selector spelling. */
function collectAttributeStates(
  selector: string,
  acc: Collected,
  pattern: typeof CSSDOC_ATTRIBUTE_STATE_SELECTOR,
): void {
  for (let match = pattern.exec(selector); match; match = pattern.exec(selector)) {
    const attribute = requiredCapture(match.groups.name);
    const value = requiredCapture(match.groups.value);
    const attrSelector = `${BRACKET_OPEN_CHAR}${attribute}${EQUALS_CHAR}${value}${BRACKET_CLOSE_CHAR}`;
    const name = `${attribute}${EQUALS_CHAR}${unquote(value)}`;
    if (!acc.states.has(name)) {
      acc.states.set(name, { name, kind: "attribute", selector: attrSelector });
    }
  }
}

/** Collect shadow-part names matched by the shared CSS selector pattern. */
function collectShadowPartSelectors(
  selector: string,
  acc: Collected,
  pattern: typeof CSSDOC_SHADOW_PART_SELECTOR,
): void {
  collectNamedSelectorMatches(selector, acc.shadowParts, pattern, (name) => ({ name }));
}

/** Adds unique named captures from a global selector pattern to its destination map. */
function collectNamedSelectorMatches<T>(
  selector: string,
  target: Map<string, T>,
  pattern: RegExp,
  create: (name: string) => T,
): void {
  for (const match of selector.matchAll(pattern)) {
    const name = requiredCapture(match.groups?.name);
    if (!target.has(name)) target.set(name, create(name));
  }
}

/** Discover custom, pseudo-class, attribute, and shadow-part states in one authored selector. */
function collectSelectorStates(selector: string, acc: Collected, matcher: ModifierMatcher): void {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const CUSTOM_STATE = new RegExp(
    CSSDOC_CUSTOM_STATE_SELECTOR,
    "gu",
  ) as typeof CSSDOC_CUSTOM_STATE_SELECTOR;
  const ATTRIBUTE_STATE = new RegExp(
    CSSDOC_ATTRIBUTE_STATE_SELECTOR,
    "gu",
  ) as typeof CSSDOC_ATTRIBUTE_STATE_SELECTOR;
  const SHADOW_PART = new RegExp(
    CSSDOC_SHADOW_PART_SELECTOR,
    "gu",
  ) as typeof CSSDOC_SHADOW_PART_SELECTOR;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  collectCustomStateSelectors(selector, acc, CUSTOM_STATE);
  collectPseudoClassStates(selector, acc, matcher);
  collectAttributeStates(selector, acc, ATTRIBUTE_STATE);
  collectShadowPartSelectors(selector, acc, SHADOW_PART);
}

/** Collects pseudo-elements and removes scanned pseudo selectors. */
function collectSelectorPseudos(
  selector: string,
  acc: Collected,
  matcher: ModifierMatcher,
  description?: string,
): string {
  for (const pe of matcher.pseudoElementsIn(selector)) {
    if (!acc.pseudoElements.has(pe.name)) {
      acc.pseudoElements.set(pe.name, { name: pe.name, description });
    }
  }
  const PSEUDO = new RegExp(CSSDOC_SCANNED_PSEUDO_SELECTOR, "gu");
  return selector.replaceAll(PSEUDO, "");
}

/** Builds a modifier entry with a valid escaped class selector when needed. */
function createModifierEntry(mod: CssModifier, matcher: ModifierMatcher): CssModifier {
  const encoded = ident.encode(mod.name);
  return {
    name: mod.name,
    prop: mod.prop,
    value: mod.value,
    ...(mod.pattern ? { pattern: true } : {}),
    ...(matcher.convention.structure !== "attribute" && !mod.pattern && encoded !== mod.name
      ? { selector: `.${encoded}` }
      : {}),
  };
}

/** Collects modifiers found in a selector and returns their names. */
function collectSelectorModifiers(
  selector: string,
  originalSelector: string,
  acc: Collected,
  context: CollectionContext,
  pending: PendingMemberDocumentation,
): Set<string> {
  const mods = [
    ...selectorModifiers(
      selector,
      context.baseNoDot,
      context.matcher,
      context.ampBase === context.baseNoDot,
    ),
    ...(context.globalUtility && !context.inStyleRule && !context.inScope
      ? context.matcher.standaloneModifiersIn(originalSelector)
      : []),
  ];
  for (const mod of mods) {
    recordSelectorModifier(mod, acc, context.matcher, pending);
  }
  return new Set(mods.map((mod) => mod.name));
}

/** Merges selector evidence and pending documentation into one modifier. */
function recordSelectorModifier(
  mod: CssModifier,
  acc: Collected,
  matcher: ModifierMatcher,
  pending: PendingMemberDocumentation,
): void {
  const entry = acc.modifiers.get(mod.name) ?? createModifierEntry(mod, matcher);
  if (matcher.convention.structure === "attribute" && mod.pattern) {
    entry.pattern = true;
    entry.value = mod.value;
  }
  applyPendingModifierDocumentation(entry, pending);
  acc.modifiers.set(mod.name, entry);
}

/** Applies the inline CSS comment that immediately precedes a modifier. */
function applyPendingModifierDocumentation(
  entry: CssModifier,
  pending: PendingMemberDocumentation,
): void {
  if (pending.canonical) {
    entry.deprecated = {
      canonical: pending.canonical,
      target: pending.target,
      ...(pending.targetSpan ? { targetSpan: pending.targetSpan } : {}),
      canonicalSource: "css",
    };
  }
  if (pending.description && !entry.description) entry.description = pending.description;
}

/** Finds the record root or one of its suffix-modifier variants. */
function selectedRootCompound(selector: string, context: CollectionContext): string | undefined {
  if (
    context.rootSelector === "&" &&
    (context.surfaceAmpBase ?? context.ampBase) !== context.baseNoDot
  ) {
    return undefined;
  }
  return rootCompound(
    selector,
    context.baseNoDot,
    context.surfaceAmpBase ?? context.ampBase,
    context.matcher.convention.structure === "suffix"
      ? selectorModifiers(selector, context.baseNoDot, context.matcher).map(({ name }) => name)
      : [],
    context.typeRoot,
    context.rootSelector,
  );
}

/** Collects selector-derived states, modifiers, parts, and scoped classes. */
function collectSelector(
  selector: string,
  acc: Collected,
  context: CollectionContext,
  pending: PendingMemberDocumentation,
): void {
  // Read states and shadow parts before stripping pseudo selectors.
  const root = selectedRootCompound(selector, context);
  if (root) {
    acc.rootSelectors.push(root);
    collectSelectorStates(root, acc, context.matcher);
    collectSelectorPseudos(root, acc, context.matcher, pending.description);
  }
  const modNames = collectSelectorModifiers(selector, selector, acc, context, pending);
  collectSelectorElements(selector, acc, context, pending.description);
  for (const state of context.matcher.statesIn(
    (root ?? "")
      .replaceAll(new RegExp(CSSDOC_SCANNED_PSEUDO_SELECTOR, "gu"), "")
      .replaceAll(ATTRIBUTE_SELECTOR, ""),
    context.baseNoDot,
  )) {
    if (!acc.states.has(state.name)) {
      acc.states.set(state.name, { name: state.name, kind: "class" });
    }
  }
  if (context.inScope) collectScopedParts(selector, modNames, acc, context, pending.description);
}

/** Processes a CSS rule and traverses its children with updated scope. */
function collectRule(
  node: Extract<ChildNode, { type: "rule" }>,
  acc: Collected,
  context: CollectionContext,
  pending: PendingMemberDocumentation,
): void {
  recordPartPseudoDescription(node, acc, pending);
  const selectorText = staticSelectorForRule(node, context.interpolations);
  acc.selectors.push(selectorText);
  const selectors = list.comma(selectorText);
  for (const selector of selectors) collectSelector(selector, acc, context, pending);
  collectDynamicModifiers(node, acc, context, pending);
  collectDynamicParts(node, acc, context, pending.description);
  for (const child of node.nodes ?? []) {
    if (child.type === "decl") collectDeclaration(child, acc, context);
  }
  if (node.nodes !== undefined) {
    // Every branch must keep the same root; a descendant compound changes what nested & means.
    const surfaceAmpBase = selectors.every(
      (branch) =>
        (context.surfaceAmpBase === context.baseNoDot && ampStaysAtScope(branch)) ||
        selectedRootCompound(branch, context) !== undefined,
    )
      ? context.baseNoDot
      : undefined;
    const ampBase = context.ownScopeEligible ? surfaceAmpBase : undefined;
    collect(node.nodes, acc, { ...context, ampBase, surfaceAmpBase, inStyleRule: true });
  }
}

/** Retains the pending inline prose for a rule's part pseudo-elements. */
function recordPartPseudoDescription(
  node: Rule,
  acc: Collected,
  pending: PendingMemberDocumentation,
): void {
  if (pending.description) acc.partPseudoRuleDescriptions.set(node, pending.description);
}

/** Adds wildcard modifiers derived from dynamic class nodes. */
function collectDynamicModifiers(
  node: Extract<ChildNode, { type: "rule" }>,
  acc: Collected,
  context: CollectionContext,
  pending: PendingMemberDocumentation,
): void {
  for (const mod of dynamicModifierFamilies(
    node,
    context.interpolations,
    context.baseNoDot,
    context.matcher,
    context.ampBase === context.baseNoDot,
    context.globalUtility && !context.inStyleRule && !context.inScope,
  )) {
    recordSelectorModifier(mod, acc, context.matcher, pending);
  }
}

/** Extract facts with traversal-local scope and pending prose. Only a rule consumes pending prose. */
export function collect(nodes: ChildNode[], acc: Collected, context: CollectionContext): void {
  const pending: PendingMemberDocumentation = {};
  for (const node of nodes) {
    switch (node.type) {
      case "comment":
        collectComment(node, acc, context, pending);
        break;
      case "decl":
        collectDeclaration(node, acc, context);
        break;
      case "atrule":
        if (!hasDynamicAtRulePrelude(node, context.interpolations)) {
          collectScopeRootParts(node, acc, context);
          collectAtRule(node, acc, context.inStyleRule, context.interpolations);
        }
        if (node.nodes) collect(node.nodes, acc, atRuleContext(node, context));
        break;
      case "rule":
        collectRule(node, acc, context, pending);
        pending.canonical = undefined;
        pending.target = undefined;
        pending.targetSpan = undefined;
        pending.description = undefined;
        break;
      default:
        break;
    }
  }
}
