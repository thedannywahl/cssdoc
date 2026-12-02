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
  type NamedRegExp,
  CSSDOC_ANNOTATION_MARKER,
  CSSDOC_BASE_CLASS_REFERENCE,
  CSSDOC_ATTRIBUTE_SELECTOR,
  CSSDOC_ATTRIBUTE_STATE_SELECTOR,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  CSSDOC_CUSTOM_STATE_SELECTOR,
  CSSDOC_FINAL_COMPOUND,
  CSSDOC_SCANNED_PSEUDO_SELECTOR,
  CSSDOC_SHADOW_PART_SELECTOR,
  LEADING_DOT as REGEX_LEADING_DOT,
  WHITESPACE_RUN,
  ASTERISK_CHAR,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  COLON_CHAR,
  DOC_COMMENT_START_TEXT,
  DASH,
  DOT_CHAR,
  EQUALS_CHAR,
  PAREN_OPEN_CHAR,
} from "@cssdoc/regex";
import { HTML_ELEMENT_GROUPS, HTML_ELEMENT_NAMES } from "@cssdoc/spec";
import { parse as parseSelector } from "css-tree";
import { parse as parsePostcss, type ChildNode, type Comment } from "postcss";

import { CssDocConfiguration, type InlineCommentMode } from "./configuration.ts";
import { parseDocComment } from "./full-grammar.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import {
  deriveSelectorName,
  recordNameOf,
  splitModifierArg,
  splitPartArg,
  structureSelectorOccurrences,
  stripCommentFraming,
  type DocModifier,
  type DocSurfaceDeclaration,
  type ParsedDoc,
} from "./grammar.ts";
import type {
  CssAnimation,
  CssCondition,
  CssDocEntry,
  CssElementConstraints,
  CssElementProfile,
  CssFunction,
  CssLayer,
  CssModifier,
  CssPart,
  CssPropertyDeclared,
  CssPseudoElement,
  CssScope,
  CssSource,
  CssSourceSpan,
  CssState,
  StructureNode,
  CssTokenConsumed,
  ParseOptions,
} from "./model.ts";
import { ModifierMatcher, resolveModifierConvention } from "./modifier.ts";
import { parseCssDocPropertyName } from "./property-name.ts";
import { parseReference } from "./reference.ts";
import { matchSelectorSubject, modifiersMatchingSelector, selectorKey } from "./selectors.ts";

/** Matches an opening parenthesis at the start of an `@scope` prelude. */
const OPEN_PAREN: RegExp = /^\(/u;
/** Matches a closing parenthesis at the end of an `@scope` prelude. */
const CLOSE_PAREN: RegExp = /\)$/u;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Parses a simple class selector from an `@scope` prelude. */
const SCOPE_CLASS = /^\.(?<name>[\w-]+)$/u as NamedRegExp<LocalCaptureNames["parse.SCOPE_CLASS"]>;
/** Parses a single HTML element name from an element constraint. */
const ELEMENT_TAG = /^<?\s*(?<name>[a-z][a-z0-9-]*)\s*>?$/u as NamedRegExp<
  LocalCaptureNames["parse.ELEMENT_TAG"]
>;
/** Recognizes the start of a documentation tag line. */
const TAG_START: RegExp = /^@[A-Za-z]/u;
/** Parses a numbered row in an annotation legend. */
const LEGEND_ROW: typeof CSSDOC_ANNOTATION_MARKER = CSSDOC_ANNOTATION_MARKER;
/** Recognizes the `@annotations` legend directive. */
const LEGEND_TAG: RegExp = /^@annotations\b/u;
/** Matches the shared prefix for CSS custom-function names. */
const FUNCTION_NAME: typeof CSSDOC_CUSTOM_FUNCTION_PREFIX = CSSDOC_CUSTOM_FUNCTION_PREFIX;
/** Captures a custom function's parameter list. */
const PARAMETERS = /^[^(]*\((?<parameters>[^)]*)\)/u as NamedRegExp<
  LocalCaptureNames["parse.PARAMETERS"]
>;
/** Captures the return type from custom function parameters. */
const RETURNS = /\breturns\s(?<result>.+)$/iu as NamedRegExp<LocalCaptureNames["parse.RETURNS"]>;
/** Captures the replacement selector from an inline deprecation comment. */
const DEPRECATED = /@deprecated.*?use\s+(?<reference>\.[\w-]+|\[[^\]]*\])/u as NamedRegExp<
  LocalCaptureNames["parse.DEPRECATED"]
>;
/** Recognizes TODO markers in inline comments. */
const TODO: RegExp = /(?:^|\s)@todo\b/u;
/** Removes a leading TODO marker and its separator. */
const TODO_PREFIX: RegExp = /^@todo\b[:\s]*/u;
/** Recognizes cssdoc control directives that are not prose. */
const CSSDOC_DIRECTIVE: RegExp = /^\s*cssdoc-/u;
/** Parses a true value in a CSS property descriptor. */
const TRUE: RegExp = /^true$/iu;
/** Reuses the shared final-compound selector pattern. */
const FINAL_COMPOUND: typeof CSSDOC_FINAL_COMPOUND = CSSDOC_FINAL_COMPOUND;
/** Removes complete attribute selectors before matching chained state classes. */
const ATTRIBUTE_SELECTOR = new RegExp(CSSDOC_ATTRIBUTE_SELECTOR, "gu");
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Reuses the shared leading-dot pattern for class names. */
const LEADING_DOT: RegExp = REGEX_LEADING_DOT;

/** Matches whitespace runs when normalizing inline comment prose. */
const WHITESPACE = new RegExp(WHITESPACE_RUN, "gu");
/** Recognizes selector combinators that split compound selectors. */
const SELECTOR_COMBINATOR: RegExp = /[\s>+~]/u;

/** Returns a required named capture or throws when it did not participate. */
function requiredCapture(value: string | undefined): string {
  if (value === undefined) throw new Error("A required regex capture did not participate");
  return value;
}

/**
 * Reduce an `@scope` at-rule's `params` (e.g. `(.pfx-alert)`) to a bare class name, or `undefined` for
 * anything that isn't a single simple class selector (a multi-selector or non-class prelude can't be
 * resolved to "this is the record's own base" safely, so `&`/`:scope` inside it are left unmatched).
 */
export function scopePreludeBase(params: string): string | undefined {
  const inner = params.trim().replace(OPEN_PAREN, "").replace(CLOSE_PAREN, "").trim();
  return SCOPE_CLASS.exec(inner)?.groups.name;
}

/**
 * Whether an `@scope`'s prelude base is the record's own base — exactly, or as the literal prefix of an
 * authored compound base selector built on it (e.g. a base of `pfx-transition.-transition-fade-entering`
 * for a prelude of `pfx-transition`). Only when this holds does `&`/`:scope` inside that `@scope` mean
 * "this record's own base" — otherwise the `@scope` belongs to a different record (commonly a parent
 * component reaching into this one as a member, or a sibling part's own scope), and `&`/`:scope` there
 * refer to THAT selector, not this record's.
 */
export function scopeMatchesBase(preludeBase: string | undefined, baseNoDot: string): boolean {
  return (
    preludeBase !== undefined &&
    (preludeBase === baseNoDot || baseNoDot.startsWith(`${preludeBase}${DOT_CHAR}`))
  );
}

/**
 * Whether a single selector branch (no commas) keeps `&`/`:scope` meaning "the same scope root" one
 * nesting level deeper — true for `&`, `&.-mod`, `&::before`, `&:hover` (chained onto the same compound,
 * no combinator); false once a combinator introduces a new compound (`& > .part`, `.part &`, …), since
 * a rule nested inside THAT one would have `&` refer to the new compound, not the original scope root.
 */
export function ampStaysAtScope(branch: string): boolean {
  try {
    const selector = parseSelector(branch, {
      context: "selector",
      onParseError(error) {
        throw error;
      },
    });
    if (selector.type !== "Selector") return false;
    const nodes = selector.children.toArray();
    const first = nodes[0];
    if (
      first?.type !== "NestingSelector" &&
      !(first?.type === "PseudoClassSelector" && first.name === "scope" && !first.children)
    ) {
      return false;
    }
    return nodes.every((node) => node.type !== "Combinator" && node.type !== "Raw");
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
}

/** Remove `&`/`:scope` tokens from a selector fragment so they can't be mistaken for the record's base
 * by {@link ModifierMatcher}'s matchers — used when the enclosing `@scope` doesn't resolve to this
 * record's own base (see {@link scopeMatchesBase}). */
function neutralizeAmp(selector: string): string {
  const AMP: RegExp = /&/gu;
  const SCOPE: RegExp = /:scope\b/gu;
  return selector.replaceAll(AMP, "").replaceAll(SCOPE, "");
}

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

/** Trims surrounding quotes from a CSS string value. */
const unquote = (value: string): string => {
  const QUOTES: RegExp = /^["']|["']$/gu;
  return value.trim().replaceAll(QUOTES, "");
};
/** Lowercases, de-duplicates, and sorts a collection of names. */
const sortUnique = (values: Iterable<string>): string[] =>
  [...new Set([...values].map((v) => v.toLowerCase()))].toSorted((a, b) => a.localeCompare(b));

/** Parses one wildcard, element-group, or element-name token. */
function parseElementToken(
  token: string,
):
  | { kind: "any" }
  | { kind: "group"; alias: string; members: readonly string[] }
  | { kind: "tag"; name: string }
  | undefined {
  const trimmed = token.trim().toLowerCase();
  if (!trimmed) return undefined;
  if (trimmed === ASTERISK_CHAR || trimmed === "any") return { kind: "any" };
  const group = HTML_ELEMENT_GROUPS[trimmed];
  if (group !== undefined) return { kind: "group", alias: trimmed, members: group };

  const m = ELEMENT_TAG.exec(trimmed);
  if (m) return { kind: "tag", name: requiredCapture(m.groups.name) };
  return undefined;
}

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

/** Accumulates AST-derived and inline-comment facts for one record. */
interface Collected {
  className: string;
  selectors: string[];
  modifiers: Map<string, CssModifier>;
  parts: Map<string, CssPart>;
  shadowParts: Map<string, CssPart>;
  pseudoElements: Map<string, CssPseudoElement>;
  states: Map<string, CssState>;
  consumed: Set<string>;
  declared: Map<string, CssPropertyDeclared>;
  functions: Map<string, CssFunction>;
  animations: Map<string, CssAnimation>;
  layers: Map<string, CssLayer>;
  conditions: CssCondition[];
  scopes: CssScope[];
  todos: string[];
  annotations: Map<number, string>;
  refs: number[];
}

/** Parse numbered legend rows (`1. ...`) from plain text. */
function parseLegendRows(text: string): Map<number, string> {
  const out = new Map<number, string>();
  let current: number | undefined;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (TAG_START.exec(trimmed) !== null) break;
    const marker = LEGEND_ROW.exec(trimmed);
    if (marker) {
      current = Number(requiredCapture(marker.groups.number));
      out.set(current, requiredCapture(marker.groups.text).trim());
      continue;
    }
    if (current !== undefined) out.set(current, `${out.get(current) ?? ""}\n${trimmed}`.trim());
  }
  return out;
}

/** Parse inline refs from plain text, capturing optional prose (`@ref 1. Prevent…`). */
function parseInlineRefs(text: string): { refs: number[]; annotations: Map<number, string> } {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const INLINE_REF = /@ref\s+(?<number>\d+)\.?\s*(?<description>[^\n]*)/gu as NamedRegExp<
    LocalCaptureNames["parse.INLINE_REF"]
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

/**
 * Parse explicit-gated inline legend content from `/* ... *\/` comments.
 * Escape hatch: this runs even when inline comments are globally ignored.
 */
function parseLegendFromInlineComment(text: string): {
  annotations: Map<number, string>;
  refs: number[];
} {
  const stripped = stripCommentFraming(text);
  const lines = stripped.split("\n");
  const first = lines.find((line) => line.trim().length > 0)?.trim() ?? "";
  const { refs, annotations: inlineAnnotations } = parseInlineRefs(stripped);
  if (!LEGEND_TAG.test(first)) return { annotations: inlineAnnotations, refs };
  const body = lines.slice(1).join("\n");
  const legendAnnotations = parseLegendRows(body);
  // Merge: legend rows take precedence; inline @ref prose fills in any gaps.
  for (const [k, v] of inlineAnnotations) {
    if (!legendAnnotations.has(k)) legendAnnotations.set(k, v);
  }
  return { annotations: legendAnnotations, refs };
}

/** Record a conditional-support block, de-duplicating by type + query. */
function addCondition(acc: Collected, condition: CssCondition): void {
  const exists = acc.conditions.some(
    (c) => c.type === condition.type && c.query === condition.query,
  );
  if (!exists) acc.conditions.push(condition);
}

/** Derive a CSS custom function from an `@function` at-rule. */
function collectFunction(node: Extract<ChildNode, { type: "atrule" }>, acc: Collected): void {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const PARAMETER = /(?<name>--[\w-]+)/gu as NamedRegExp<LocalCaptureNames["parse.PARAMETER"]>;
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
    if (resultDecl && "value" in resultDecl) result = resultDecl.value.trim();
  }
  acc.functions.set(name, { name, parameters, result });
}

/** Holds traversal-local selector, scope, and inline-comment settings. */
interface CollectionContext {
  matcher: ModifierMatcher;
  baseNoDot: string;
  prefixNoDot: string;
  inScope: boolean;
  inStyleRule: boolean;
  inlineMode: InlineCommentMode;
  // Always the record's own base or undefined, never a different scope's base.
  ampBase?: string;
  // Descendant @selector compounds must not borrow their parent's truncated base.
  ownScopeEligible: boolean;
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
  const legend = parseLegendFromInlineComment(text);
  for (const [ref, prose] of legend.annotations) acc.annotations.set(ref, prose);
  for (const ref of legend.refs) acc.refs.push(ref);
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
  const VAR = /var\(\s*(?<name>--[A-Za-z][\w\-]*)/gu as NamedRegExp<LocalCaptureNames["parse.VAR"]>;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  for (let match = VAR.exec(value); match; match = VAR.exec(value)) {
    acc.consumed.add(requiredCapture(match.groups.name));
  }
}

/** Collects the descriptors declared by an `@property` rule. */
function collectProperty(node: Extract<ChildNode, { type: "atrule" }>, acc: Collected): void {
  const name = node.params.trim();
  const { inherits, initialValue: initial, syntax } = readCssPropertyDescriptors(node);
  acc.declared.set(name, {
    name,
    syntax: syntax === undefined ? undefined : unquote(syntax),
    ...(syntax === undefined ? {} : { syntaxSource: "css" as const }),
    inherits: inherits === undefined ? undefined : TRUE.test(inherits.trim()),
    ...(inherits === undefined ? {} : { inheritsSource: "css" as const }),
    initialValue: initial === undefined ? undefined : initial.trim(),
    ...(initial === undefined ? {} : { initialValueSource: "css" as const }),
  });
}

/**
 * Read the authored descriptor values from a CSS property registration.
 *
 * @param node - Parsed property at-rule.
 * @returns Raw syntax, inheritance, and initial-value descriptors without model normalization.
 */
export function readCssPropertyDescriptors(node: Extract<ChildNode, { type: "atrule" }>): {
  syntax: string | undefined;
  inherits: string | undefined;
  initialValue: string | undefined;
} {
  const decl = (prop: string): string | undefined => {
    const d = node.nodes?.find((n) => n.type === "decl" && n.prop === prop);
    return d && "value" in d ? d.value : undefined;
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

/**
 * Check for a style rule or an in-rule declaration, excluding keyframe steps.
 *
 * @param nodes - Parsed nodes to inspect.
 * @param inStyleRule - Whether declarations already belong to a style rule.
 * @returns Whether the nodes contain a style surface.
 */
export function containsStyleRule(nodes: readonly ChildNode[], inStyleRule: boolean): boolean {
  return nodes.some((node) => {
    if (node.type === "rule") return true;
    if (node.type === "decl") return inStyleRule;
    if (node.type !== "atrule" || !node.nodes) return false;
    const name = node.name.toLowerCase();
    return (
      name !== "keyframes" &&
      !name.endsWith("-keyframes") &&
      containsStyleRule(node.nodes, inStyleRule)
    );
  });
}

/** Collects model facts represented by supported CSS at-rules. */
function collectAtRule(
  node: Extract<ChildNode, { type: "atrule" }>,
  acc: Collected,
  inStyleRule: boolean,
): void {
  if (
    node.name.toLowerCase() === "scope" &&
    node.nodes &&
    containsStyleRule(node.nodes, inStyleRule)
  ) {
    acc.scopes.push({ prelude: node.params.trim() });
  }
  switch (node.name) {
    case "property":
      collectProperty(node, acc);
      break;
    case "function":
      collectFunction(node, acc);
      break;
    case "keyframes": {
      const name = node.params.trim();
      if (name) acc.animations.set(name, { name });
      break;
    }
    case "layer":
      for (const raw of node.params.split(",")) {
        const name = raw.trim();
        if (name) acc.layers.set(name, { name });
      }
      break;
    case "container":
      collectContainer(node.params.trim(), acc);
      break;
    case "supports":
    case "media":
      addCondition(acc, { type: node.name, query: node.params.trim() });
      break;
    default:
      break;
  }
}

/** Updates selector-scope context when traversing an `@scope` rule. */
function atRuleContext(
  node: Extract<ChildNode, { type: "atrule" }>,
  context: CollectionContext,
): CollectionContext {
  if (node.name !== "scope") return context;
  const ampBase =
    context.ownScopeEligible && scopeMatchesBase(scopePreludeBase(node.params), context.baseNoDot)
      ? context.baseNoDot
      : undefined;
  return { ...context, inScope: true, ampBase };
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

/** Collects modifiers found in a selector and returns their names. */
function collectSelectorModifiers(
  selector: string,
  acc: Collected,
  context: CollectionContext,
  pending: PendingMemberDocumentation,
): Set<string> {
  const mods = context.matcher.modifiersIn(selector, context.baseNoDot);
  for (const mod of mods) {
    const entry: CssModifier = acc.modifiers.get(mod.name) ?? {
      name: mod.name,
      prop: mod.prop,
      value: mod.value,
      ...(mod.pattern ? { pattern: true } : {}),
    };
    applyPendingModifierDocumentation(entry, pending);
    acc.modifiers.set(mod.name, entry);
  }
  return new Set(mods.map((mod) => mod.name));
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

/** Collects class-based parts and their modifier variants. */
function collectSelectorElements(
  selector: string,
  acc: Collected,
  context: CollectionContext,
  description?: string,
): void {
  for (const el of context.matcher.elementsIn(selector, context.baseNoDot)) {
    const part = acc.parts.get(el.name) ?? { name: el.name };
    if (description && !part.description) part.description = description;
    for (const m of el.modifiers) {
      part.modifiers ??= [];
      if (!part.modifiers.some((x) => x.name === m.name)) {
        part.modifiers.push({ name: m.name, prop: m.prop, value: m.value });
      }
    }
    acc.parts.set(el.name, part);
  }
}

/** Return the final compound selector, leaving ancestor compounds as scope only. */
function finalCompoundSelector(selector: string): string {
  const match = FINAL_COMPOUND.exec(selector);
  return match ? requiredCapture(match.groups.selector) : selector;
}

/** Add a scoped class as a part only when it isn't a modifier, base, or configured prefix. */
function recordScopedPart(
  name: string,
  modNames: Set<string>,
  acc: Collected,
  context: CollectionContext,
  description?: string,
): void {
  if (modNames.has(name) || name === context.baseNoDot) return;
  if (context.prefixNoDot && name.startsWith(context.prefixNoDot)) return;
  if (!acc.parts.has(name)) acc.parts.set(name, { name, description });
}

/** Collect class parts from only the final compound of a scoped selector. */
function collectScopedParts(
  selector: string,
  modNames: Set<string>,
  acc: Collected,
  context: CollectionContext,
  description?: string,
): void {
  // Ancestor compounds provide scope, not parts.
  const finalBare = finalCompoundSelector(selector);
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const CLASS_REF = new RegExp(
    CSSDOC_BASE_CLASS_REFERENCE,
    "gu",
  ) as typeof CSSDOC_BASE_CLASS_REFERENCE;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  for (let match = CLASS_REF.exec(finalBare); match; match = CLASS_REF.exec(finalBare)) {
    recordScopedPart(requiredCapture(match.groups.name), modNames, acc, context, description);
  }
}

/** Collects selector-derived states, modifiers, parts, and scoped classes. */
function collectSelector(
  selector: string,
  acc: Collected,
  context: CollectionContext,
  pending: PendingMemberDocumentation,
): void {
  // Read states and shadow parts before stripping pseudo selectors.
  collectSelectorStates(selector, acc, context.matcher);
  const bare = collectSelectorPseudos(selector, acc, context.matcher, pending.description);
  const matchable = context.ampBase === context.baseNoDot ? bare : neutralizeAmp(bare);
  const modNames = collectSelectorModifiers(matchable, acc, context, pending);
  collectSelectorElements(bare, acc, context, pending.description);
  for (const state of context.matcher.statesIn(
    matchable.replaceAll(ATTRIBUTE_SELECTOR, ""),
    context.baseNoDot,
  )) {
    if (!acc.states.has(state.name)) {
      acc.states.set(state.name, { name: state.name, kind: "class" });
    }
  }
  if (context.inScope) collectScopedParts(bare, modNames, acc, context, pending.description);
}

/** Processes a CSS rule and traverses its children with updated scope. */
function collectRule(
  node: Extract<ChildNode, { type: "rule" }>,
  acc: Collected,
  context: CollectionContext,
  pending: PendingMemberDocumentation,
): void {
  acc.selectors.push(node.selector);
  const { selectors } = node;
  for (const selector of selectors) collectSelector(selector, acc, context, pending);
  for (const child of node.nodes ?? []) {
    if (child.type === "decl") collectConsumedTokens(child.value, acc);
  }
  if (node.nodes !== undefined) {
    // Every branch must keep the same root; a descendant compound changes what nested & means.
    const ampBase =
      context.ampBase === context.baseNoDot && selectors.every((branch) => ampStaysAtScope(branch))
        ? context.ampBase
        : undefined;
    collect(node.nodes, acc, { ...context, ampBase, inStyleRule: true });
  }
}

/** Extract facts with traversal-local scope and pending prose. Only a rule consumes pending prose. */
function collect(nodes: ChildNode[], acc: Collected, context: CollectionContext): void {
  const pending: PendingMemberDocumentation = {};
  for (const node of nodes) {
    switch (node.type) {
      case "comment":
        collectComment(node, acc, context, pending);
        break;
      case "decl":
        collectConsumedTokens(node.value, acc);
        break;
      case "atrule":
        collectAtRule(node, acc, context.inStyleRule);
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
  return {
    examples: doc.examples,
    ...(doc.prose.length > 0 ? { prose: doc.prose } : {}),
    ...(doc.exampleLabels ? { exampleLabels: doc.exampleLabels } : {}),
    ...(doc.privateExamples ? { privateExamples: doc.privateExamples } : {}),
    structure: doc.structure,
    structureVariants: doc.structureVariants,
    structureDescription: doc.structureDescription,
    deprecated: doc.deprecated,
    see: doc.see,
    usage: doc.usage,
    tokenProse: doc.tokenProse,
  };
}

/** Combines parsed and inline annotation legend entries. */
function entryAnnotations(doc: ParsedDoc, acc: Collected): CssDocEntry["annotations"] {
  return [
    ...[...doc.annotations, ...acc.annotations].map(([ref, text]) => ({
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
    compat: doc.compat,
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
    const existing = acc.conditions.find((c) => c.type === cond.type && c.query === cond.query);
    if (existing) existing.description = cond.description || existing.description;
  }
}

/** Merges scope-tag prose only when its subject identifies one AST-derived occurrence. */
function mergeScopeDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const authored of doc.scopes) {
    const matches = authored.prelude
      ? acc.scopes.filter((scope) => scope.prelude === authored.prelude)
      : acc.scopes;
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

/** Merges repeatable model collections according to an inheritance policy. */
function mergeInheritedArray<T>(
  local: readonly T[],
  inherited: readonly T[],
  policy: "fill" | "append" | "prepend" | "local-if-present" | "local-only",
): T[] {
  if (policy === "local-only") return [...local];
  if (policy === "local-if-present") return local.length > 0 ? [...local] : [...inherited];
  if (policy === "prepend") return [...local, ...inherited];
  if (policy === "append") return [...inherited, ...local];
  return local.length > 0 ? [...local] : [...inherited];
}

/** Copies one inherited single-value field only when the local field is absent. */
function inheritSingleField(
  copy: CssDocEntry,
  inherited: CssDocEntry,
  field: "summary" | "remarks" | "usage" | "accessibility" | "deprecated" | "structureDescription",
  configuration: CssDocConfiguration,
): void {
  if (copy[field] !== undefined) return;
  if (configuration.inheritancePolicy(field, false) === "local-only") return;
  copy[field] = inherited[field];
  if (copy[field] === undefined) return;
  copy.inheritedFrom = {
    name: inherited.name,
    ...(inherited.source?.file ? { file: inherited.source.file } : {}),
  };
}

/** Pairs each example with its original index and visibility. */
const examplesFor = (entry: CssDocEntry, origin: "local" | "inherited") =>
  entry.examples.map((text, index) => ({
    text,
    index,
    origin,
    labels: entry.exampleLabels?.[index],
    private: entry.privateExamples?.includes(index) ?? false,
  }));

/** Merges examples together with the metadata keyed by their original indexes. */
function inheritExamples(
  copy: CssDocEntry,
  inherited: CssDocEntry,
  configuration: CssDocConfiguration,
): { local: Map<number, number>; inherited: Map<number, number> } {
  const items = mergeInheritedArray(
    examplesFor(copy, "local"),
    examplesFor(inherited, "inherited"),
    configuration.inheritancePolicy("examples", true),
  );
  const indices = { local: new Map<number, number>(), inherited: new Map<number, number>() };
  const labels: Record<number, readonly string[]> = {};
  const privateExamples: number[] = [];
  copy.examples = items.map((item, index) => {
    indices[item.origin].set(item.index, index);
    if (item.labels) labels[index] = item.labels;
    if (item.private) privateExamples.push(index);
    return item.text;
  });
  copy.exampleLabels = Object.keys(labels).length > 0 ? labels : undefined;
  copy.privateExamples = privateExamples.length > 0 ? privateExamples : undefined;
  return indices;
}

/** Reindexes example prose, dropping bodies whose examples weren't inherited. */
function reindexExampleProse(
  bodies: NonNullable<CssDocEntry["prose"]>,
  indices: ReadonlyMap<number, number>,
): NonNullable<CssDocEntry["prose"]> {
  return bodies.flatMap((body) => {
    if (body.exampleIndex === undefined) return [body];
    const exampleIndex = indices.get(body.exampleIndex);
    return exampleIndex === undefined ? [] : [{ ...body, exampleIndex }];
  });
}

/** Identifies remark bodies with an independently configurable kind. */
function isNamedRemark(body: NonNullable<CssDocEntry["prose"]>[number]): boolean {
  return body.tag === "remarks" && body.remarkKind !== undefined;
}

/** Groups named remark occurrences in source order. */
function remarksByKind(
  bodies: NonNullable<CssDocEntry["prose"]>,
): Map<string, Array<NonNullable<CssDocEntry["prose"]>[number]>> {
  const groups = new Map<string, Array<NonNullable<CssDocEntry["prose"]>[number]>>();
  for (const body of bodies) {
    if (!isNamedRemark(body)) continue;
    const kind = body.remarkKind!;
    const group = groups.get(kind) ?? [];
    group.push(body);
    groups.set(kind, group);
  }
  return groups;
}

/** Merges named remarks independently of the general prose policy. */
function mergeRemarkProse(
  local: NonNullable<CssDocEntry["prose"]>,
  inherited: NonNullable<CssDocEntry["prose"]>,
  configuration: CssDocConfiguration,
): Array<NonNullable<CssDocEntry["prose"]>[number]> {
  const localKinds = remarksByKind(local);
  const inheritedKinds = remarksByKind(inherited);
  const ordinary = mergeInheritedArray(
    local.filter((body) => !isNamedRemark(body)),
    inherited.filter((body) => !isNamedRemark(body)),
    configuration.inheritancePolicy("prose", true),
  );
  const remaining = new Set(ordinary);
  const kinds = new Set<string>();
  const result: Array<NonNullable<CssDocEntry["prose"]>[number]> = [];
  const order = mergeInheritedArray(
    local,
    inherited,
    configuration.inheritancePolicy("prose", true),
  );
  for (const body of [...order, ...local, ...inherited]) {
    if (!isNamedRemark(body)) {
      if (remaining.delete(body)) result.push(body);
      continue;
    }
    const kind = body.remarkKind!;
    if (kinds.has(kind)) continue;
    kinds.add(kind);
    result.push(
      ...mergeInheritedArray(
        localKinds.get(kind) ?? [],
        inheritedKinds.get(kind) ?? [],
        configuration.inheritancePolicy("prose", true, kind),
      ),
    );
  }
  return result;
}

/** Retains inherited field prose only when its field may be inherited. */
function shouldInheritProse(
  body: NonNullable<CssDocEntry["prose"]>[number],
  entry: CssDocEntry,
  configuration: CssDocConfiguration,
): boolean {
  return (
    isNamedRemark(body) ||
    !body.field ||
    (entry[body.field] === undefined &&
      configuration.inheritancePolicy(body.field, false) !== "local-only")
  );
}

/** Keeps the inherited legacy remarks field aligned with the selected remark bodies. */
function reconcileInheritedRemarks(
  copy: CssDocEntry,
  entry: CssDocEntry,
  inherited: NonNullable<CssDocEntry["prose"]>,
  selected: NonNullable<CssDocEntry["prose"]>,
): void {
  if (
    entry.remarks === undefined &&
    inherited.some((body) => body.field === "remarks") &&
    !selected.some((body) => body.field === "remarks")
  ) {
    delete copy.remarks;
  }
}

/** Merges prose while preserving privacy and the selected example identities. */
function inheritProse(
  copy: CssDocEntry,
  entry: CssDocEntry,
  inherited: CssDocEntry,
  indices: { local: ReadonlyMap<number, number>; inherited: ReadonlyMap<number, number> },
  configuration: CssDocConfiguration,
): void {
  if (!entry.prose && !inherited.prose) return;
  const local = reindexExampleProse(entry.prose ?? [], indices.local);
  const inheritedBodies = reindexExampleProse(inherited.prose ?? [], indices.inherited)
    .filter((body) => shouldInheritProse(body, entry, configuration))
    .map((body) => {
      const inheritedBody = { ...body };
      if (inheritedBody.field === "remarks" && entry.remarks !== undefined) {
        delete inheritedBody.field;
      }
      inheritedBody.inheritedFrom ??= {
        name: inherited.name,
        ...(inherited.source?.file ? { file: inherited.source.file } : {}),
      };
      return inheritedBody;
    });
  const prose = mergeRemarkProse(local, inheritedBodies, configuration);
  reconcileInheritedRemarks(copy, entry, inheritedBodies, prose);
  for (const body of inheritedBodies) {
    if (
      body.private &&
      body.field &&
      body.remarkKind === undefined &&
      copy[body.field] !== undefined &&
      !prose.includes(body)
    ) {
      prose.push(body);
    }
  }
  copy.prose = prose;
}

/** Applies one inherited record to a local entry according to the resolved inheritance policies. */
function mergeInheritedEntry(
  entry: CssDocEntry,
  inherited: CssDocEntry,
  configuration: CssDocConfiguration,
): CssDocEntry {
  const copy: CssDocEntry = { ...entry };
  for (const field of [
    "summary",
    "remarks",
    "usage",
    "accessibility",
    "deprecated",
    "structureDescription",
  ] as const) {
    inheritSingleField(copy, inherited, field, configuration);
  }
  for (const field of ["compat", "see", "tokenProse"] as const) {
    const policy = configuration.inheritancePolicy(field, true);
    copy[field] = mergeInheritedArray(copy[field] ?? [], inherited[field] ?? [], policy);
  }
  const exampleIndices = inheritExamples(copy, inherited, configuration);
  copy.related = mergeInheritedArray(
    copy.related,
    inherited.related,
    configuration.inheritancePolicy("related", true),
  );
  inheritProse(copy, entry, inherited, exampleIndices, configuration);
  return copy;
}

/** Resolves transitive record documentation inheritance without manufacturing CSS surfaces. */
function resolveDocumentationInheritance(
  entries: readonly CssDocEntry[],
  configuration: CssDocConfiguration,
): CssDocEntry[] {
  const entriesByName = new Map<string, CssDocEntry[]>();
  for (const entry of entries) {
    const matches = entriesByName.get(entry.name) ?? [];
    matches.push(entry);
    entriesByName.set(entry.name, matches);
  }
  const resolved = new Map<CssDocEntry, CssDocEntry | undefined>();
  const resolving = new Set<CssDocEntry>();

  const resolve = (entry: CssDocEntry): CssDocEntry | undefined => {
    if (resolved.has(entry)) return resolved.get(entry);
    if (resolving.has(entry) || entry.visibility === "internal") return undefined;
    if (!entry.extends?.trim()) {
      resolved.set(entry, entry);
      return entry;
    }
    resolving.add(entry);
    const inherited = inheritanceBase(entry, entriesByName, resolve);
    resolving.delete(entry);
    if (!inherited) {
      resolved.set(entry, undefined);
      return undefined;
    }

    const copy = mergeInheritedEntry(entry, inherited, configuration);
    resolved.set(entry, copy);
    return copy;
  };

  return entries.map((entry) => resolve(entry) ?? entry);
}

/** Resolves an unambiguous public inheritance source. */
function inheritanceBase(
  entry: CssDocEntry,
  entriesByName: ReadonlyMap<string, CssDocEntry[]>,
  resolve: (entry: CssDocEntry) => CssDocEntry | undefined,
): CssDocEntry | undefined {
  const source = entry.extends?.trim();
  if (!source) return undefined;
  const bases = entriesByName.get(source) ?? [];
  if (bases.length !== 1 || bases[0].name === entry.name) return undefined;
  const base = resolve(bases[0]);
  return base?.visibility === "internal" ? undefined : base;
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
