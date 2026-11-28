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
  CSSDOC_ALIAS_ANNOTATION,
  CSSDOC_ANNOTATION_MARKER,
  CSSDOC_BASE_CLASS_REFERENCE,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  CSSDOC_CUSTOM_STATE_SELECTOR,
  CSSDOC_DEPRECATED_ANNOTATION,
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
import { parse as parsePostcss, type ChildNode } from "postcss";

import { CssDocConfiguration, type InlineCommentMode } from "./configuration.ts";
import { parseDocComment } from "./full-grammar.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import {
  deriveSelectorName,
  parseCanonicalAndNote,
  recordNameOf,
  stripCommentFraming,
  type DocModifier,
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
  CssSource,
  CssState,
  StructureNode,
  CssTokenConsumed,
  ParseOptions,
} from "./model.ts";
import { ModifierMatcher, resolveModifierConvention } from "./modifier.ts";

const OPEN_PAREN: RegExp = /^\(/u;
const CLOSE_PAREN: RegExp = /\)$/u;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
const SCOPE_CLASS = /^\.(?<name>[\w-]+)$/u as NamedRegExp<LocalCaptureNames["parse.SCOPE_CLASS"]>;
const SCOPE_ROOT: RegExp = /^(?:&|:scope)/u;
const ELEMENT_TAG = /^<?\s*(?<name>[a-z][a-z0-9-]*)\s*>?$/u as NamedRegExp<
  LocalCaptureNames["parse.ELEMENT_TAG"]
>;
const TAG_START: RegExp = /^@[A-Za-z]/u;
const LEGEND_ROW: typeof CSSDOC_ANNOTATION_MARKER = CSSDOC_ANNOTATION_MARKER;
const LEGEND_TAG: RegExp = /^@annotations\b/u;
const FUNCTION_NAME: typeof CSSDOC_CUSTOM_FUNCTION_PREFIX = CSSDOC_CUSTOM_FUNCTION_PREFIX;
const PARAMETERS = /^[^(]*\((?<parameters>[^)]*)\)/u as NamedRegExp<
  LocalCaptureNames["parse.PARAMETERS"]
>;
const RETURNS = /\breturns\s(?<result>.+)$/iu as NamedRegExp<LocalCaptureNames["parse.RETURNS"]>;
const DEPRECATED = /@deprecated.*?use\s+(?<reference>\.[\w-]+|\[[^\]]*\])/u as NamedRegExp<
  LocalCaptureNames["parse.DEPRECATED"]
>;
const TODO: RegExp = /(?:^|\s)@todo\b/u;
const TODO_PREFIX: RegExp = /^@todo\b[:\s]*/u;
const CSSDOC_DIRECTIVE: RegExp = /^\s*cssdoc-/u;
const TRUE: RegExp = /^true$/iu;
const FINAL_COMPOUND: typeof CSSDOC_FINAL_COMPOUND = CSSDOC_FINAL_COMPOUND;
const ATTRIBUTE_STATE_TAG =
  /^\[\s*(?<name>aria-[\w-]+|data-state)\s*=\s*(?<value>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[\w-]+)\s*\]$/u as NamedRegExp<
    LocalCaptureNames["parse.ATTRIBUTE_STATE_TAG"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
const LEADING_DOT: RegExp = REGEX_LEADING_DOT;
const DEPRECATED_INLINE: typeof CSSDOC_DEPRECATED_ANNOTATION = CSSDOC_DEPRECATED_ANNOTATION;
const ALIAS_INLINE: typeof CSSDOC_ALIAS_ANNOTATION = CSSDOC_ALIAS_ANNOTATION;

const WHITESPACE = new RegExp(WHITESPACE_RUN, "gu");
const SELECTOR_COMBINATOR: RegExp = /[\s>+~]/u;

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
  // Ignore combinators inside a pseudo-class argument (e.g. `:not(a > b)`) — they don't touch this
  // selector's own structure. Uses PSEUDO_SELECTOR_FUNCTIONAL pattern to match :pseudo(...).
  const stripped = branch.replaceAll(/:[A-Z][\w\-]*\([^)]*\)/gi, "");
  const trimmed = stripped.trim();
  if (!SCOPE_ROOT.test(trimmed)) return false;
  const rest = trimmed.replace(SCOPE_ROOT, "");
  return !SELECTOR_COMBINATOR.test(rest);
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

const unquote = (value: string): string => {
  const QUOTES: RegExp = /^["']|["']$/gu;
  return value.trim().replaceAll(QUOTES, "");
};
const sortUnique = (values: Iterable<string>): string[] =>
  [...new Set([...values].map((v) => v.toLowerCase()))].toSorted((a, b) => a.localeCompare(b));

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
  if (m) return { kind: "tag", name: m[1] };
  return undefined;
}

function resolveElementProfile(chunks?: string[]): CssElementProfile {
  if (!chunks?.length) {
    return {
      any: true,
      allowed: [],
      include: [],
      exclude: [],
      groups: [],
      excludedGroups: [],
    };
  }

  let any = false;
  const include = new Set<string>();
  const exclude = new Set<string>();
  const groups = new Set<string>();
  const excludedGroups = new Set<string>();
  for (const chunk of chunks) {
    for (const item of chunk.split(",")) {
      const term = item.trim();
      if (!term) continue;
      const negated = term.startsWith("!");
      const parsed = parseElementToken(negated ? term.slice(1) : term);
      if (!parsed) continue;
      if (parsed.kind === "any") {
        if (!negated) any = true;
        continue;
      }
      if (parsed.kind === "group") {
        if (negated) {
          excludedGroups.add(parsed.alias);
          for (const member of parsed.members) exclude.add(member);
        } else {
          groups.add(parsed.alias);
          for (const member of parsed.members) include.add(member);
        }
        continue;
      }
      if (negated) exclude.add(parsed.name);
      else include.add(parsed.name);
    }
  }

  const allowed = new Set<string>(any ? HTML_ELEMENT_NAMES : include);
  for (const x of exclude) allowed.delete(x);

  return {
    any,
    allowed: sortUnique(allowed),
    include: sortUnique(include),
    exclude: sortUnique(exclude),
    groups: sortUnique(groups),
    excludedGroups: sortUnique(excludedGroups),
  };
}

function resolveElementConstraints(profiles: ParsedDoc["elements"]): CssElementConstraints {
  const named: Record<string, CssElementProfile> = {};
  for (const [name, chunks] of profiles) {
    if (!name) continue;
    named[name] = resolveElementProfile(chunks);
  }
  return { default: resolveElementProfile(profiles.get("")), profiles: named };
}

interface Collected {
  className: string;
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
      current = Number(marker[1]);
      out.set(current, marker[2].trim());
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
  for (const m of text.matchAll(INLINE_REF)) {
    const n = Number(m[1]);
    refs.push(n);
    const prose = m[2].trim();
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
  const paren = PARAMETERS.exec(params);
  const parameters = paren ? [...paren[1].matchAll(PARAMETER)].map((m) => m[1]) : [];
  const returns = RETURNS.exec(params);
  let result = returns?.[1]?.trim();
  if (!result) {
    const resultDecl = node.nodes?.find((n) => n.type === "decl" && n.prop === "result");
    if (resultDecl && "value" in resultDecl) result = resultDecl.value.trim();
  }
  acc.functions.set(nameMatch[1], { name: nameMatch[1], parameters, result });
}

/** Extract every fact from one record's nodes into `acc`. */
function collect(
  nodes: ChildNode[],
  acc: Collected,
  matcher: ModifierMatcher,
  baseNoDot: string,
  prefixNoDot: string,
  inScope: boolean,
  inlineMode: InlineCommentMode,
  // The base `&`/`:scope` currently resolve to, or `undefined` if they don't resolve to this record's
  // own base at all here (see {@link scopeMatchesBase}/{@link ampStaysAtScope}). Always `baseNoDot` or
  // `undefined` — never a third value.
  ampBase?: string,
  // Whether this record's own `baseNoDot` can EVER be the target of an `&`/`:scope` substitution. False
  // for a record whose authored `@selector` named a descendant compound (e.g. `.pfx-list > li`) that got
  // truncated to just its leading class (`.pfx-list`) — that truncated class is indistinguishable from
  // (often identical to) a PARENT record's own base, so treating `&` there as "this record's base" would
  // misattribute the parent's modifiers to this member (see `scopeMatchesBase`'s docs).
  ownScopeEligible = true,
): void {
  /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
  const VAR = /var\(\s*(?<name>--[A-Za-z][\w\-]*)/gu as NamedRegExp<LocalCaptureNames["parse.VAR"]>;
  const CUSTOM_STATE = new RegExp(
    CSSDOC_CUSTOM_STATE_SELECTOR,
    "gu",
  ) as typeof CSSDOC_CUSTOM_STATE_SELECTOR;
  const ATTRIBUTE_STATE =
    /\[\s*(?<name>aria-[\w-]+|data-state)\s*=\s*(?<value>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[\w-]+)\s*\]/gu as NamedRegExp<
      LocalCaptureNames["parse.ATTRIBUTE_STATE"]
    >;
  const SHADOW_PART = new RegExp(
    CSSDOC_SHADOW_PART_SELECTOR,
    "gu",
  ) as typeof CSSDOC_SHADOW_PART_SELECTOR;
  const PSEUDO = new RegExp(
    CSSDOC_SCANNED_PSEUDO_SELECTOR,
    "gu",
  ) as typeof CSSDOC_SCANNED_PSEUDO_SELECTOR;
  const CLASS_REF = new RegExp(
    CSSDOC_BASE_CLASS_REFERENCE,
    "gu",
  ) as typeof CSSDOC_BASE_CLASS_REFERENCE;
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  let pendingCanonical: string | undefined;
  let pendingDescription: string | undefined;

  for (const node of nodes) {
    if (node.type === "comment") {
      const legend = parseLegendFromInlineComment(node.text);
      for (const [ref, text] of legend.annotations) acc.annotations.set(ref, text);
      for (const ref of legend.refs) acc.refs.push(ref);
      const dep = DEPRECATED.exec(node.text);
      if (dep) {
        pendingCanonical = matcher.normalizeMember(dep[1]);
      } else if (TODO.test(node.text)) {
        // A `/* @todo … */` note — a record to-do, not a member description.
        const todo = stripCommentFraming(node.text).replace(TODO_PREFIX, "").trim();
        if (todo) acc.todos.push(todo);
      } else if (!CSSDOC_DIRECTIVE.test(node.text) && inlineMode !== "ignore") {
        // Any other comment is provisional prose for the next member-defining rule.
        const text = stripCommentFraming(node.text).replaceAll(WHITESPACE, " ").trim();
        if (text) pendingDescription = text;
      }
      continue;
    }
    if (node.type === "decl") {
      for (const m of node.value.matchAll(VAR)) acc.consumed.add(m[1]);
      continue;
    }
    if (node.type === "atrule") {
      if (node.name === "property") {
        const name = node.params.trim();
        const decl = (prop: string): string | undefined => {
          const d = node.nodes?.find((n) => n.type === "decl" && n.prop === prop);
          return d && "value" in d ? d.value : undefined;
        };
        const inherits = decl("inherits");
        const initial = decl("initial-value");
        const syntax = decl("syntax");
        acc.declared.set(name, {
          name,
          syntax: syntax === undefined ? undefined : unquote(syntax),
          inherits: inherits === undefined ? undefined : TRUE.test(inherits.trim()),
          defaultValue: initial === undefined ? undefined : initial.trim(),
        });
      } else if (node.name === "function") {
        collectFunction(node, acc);
      } else if (node.name === "keyframes") {
        const animName = node.params.trim();
        if (animName) acc.animations.set(animName, { name: animName });
      } else if (node.name === "layer") {
        for (const raw of node.params.split(",")) {
          const layerName = raw.trim();
          if (layerName) acc.layers.set(layerName, { name: layerName });
        }
      } else if (node.name === "container") {
        const params = node.params.trim();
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
      } else if (node.name === "supports") {
        addCondition(acc, { type: "supports", query: node.params.trim() });
      } else if (node.name === "media") {
        addCondition(acc, { type: "media", query: node.params.trim() });
      }
      if (node.nodes) {
        collect(
          node.nodes,
          acc,
          matcher,
          baseNoDot,
          prefixNoDot,
          inScope || node.name === "scope",
          inlineMode,
          node.name === "scope"
            ? ownScopeEligible && scopeMatchesBase(scopePreludeBase(node.params), baseNoDot)
              ? baseNoDot
              : undefined
            : ampBase,
          ownScopeEligible,
        );
      }
      continue;
    }
    if (node.type === "rule") {
      // Only let `&`/`:scope` stand in for the base here when the enclosing `@scope` actually IS this
      // record's own base — otherwise (a different component's scope, or a sibling part's own nested
      // scope) neutralize them so they can't be mistaken for it.
      const ampEnabled = ampBase === baseNoDot;
      for (const selector of node.selector.split(",")) {
        // States, before pseudos are stripped: custom `:state(x)`, native pseudo-classes, and
        // shadow `::part(x)` parts are all read off the raw selector.
        for (const s of selector.matchAll(CUSTOM_STATE)) {
          if (!acc.states.has(s[1])) acc.states.set(s[1], { name: s[1], kind: "custom" });
        }
        for (const ps of matcher.pseudoStatesIn(selector)) {
          if (!acc.states.has(ps.name)) {
            acc.states.set(ps.name, { name: ps.name, kind: "pseudo-class" });
          }
        }
        for (const as of selector.matchAll(ATTRIBUTE_STATE)) {
          const attrSelector = `${BRACKET_OPEN_CHAR}${as[1]}${EQUALS_CHAR}${as[2]}${BRACKET_CLOSE_CHAR}`;
          const name = `${as[1]}${EQUALS_CHAR}${unquote(as[2])}`;
          if (!acc.states.has(name)) {
            acc.states.set(name, { name, kind: "attribute", selector: attrSelector });
          }
        }
        for (const sp of selector.matchAll(SHADOW_PART)) {
          if (!acc.shadowParts.has(sp[1])) acc.shadowParts.set(sp[1], { name: sp[1] });
        }
        for (const pe of matcher.pseudoElementsIn(selector)) {
          if (!acc.pseudoElements.has(pe.name)) {
            acc.pseudoElements.set(pe.name, { name: pe.name, description: pendingDescription });
          }
        }
        const bare = selector.replaceAll(PSEUDO, ""); // drop pseudos
        const matchable = ampEnabled ? bare : neutralizeAmp(bare);
        const mods = matcher.modifiersIn(matchable, baseNoDot);
        const modNames = new Set(mods.map((mod) => mod.name));
        for (const mod of mods) {
          const existing = acc.modifiers.get(mod.name);
          const entry: CssModifier = existing ?? {
            name: mod.name,
            prop: mod.prop,
            value: mod.value,
            ...(mod.pattern ? { pattern: true } : {}),
          };
          if (pendingCanonical) entry.deprecated = { canonical: pendingCanonical };
          if (pendingDescription && !entry.description) entry.description = pendingDescription;
          acc.modifiers.set(mod.name, entry);
        }
        // BEM-style elements (`.base__x`) are parts; `.base__x--mod` gives the element a modifier.
        for (const el of matcher.elementsIn(bare, baseNoDot)) {
          const part = acc.parts.get(el.name) ?? { name: el.name };
          if (pendingDescription && !part.description) part.description = pendingDescription;
          for (const m of el.modifiers) {
            part.modifiers ??= [];
            if (!part.modifiers.some((x) => x.name === m.name)) {
              part.modifiers.push({ name: m.name, prop: m.prop, value: m.value });
            }
          }
          acc.parts.set(el.name, part);
        }
        for (const st of matcher.statesIn(matchable, baseNoDot)) {
          if (!acc.states.has(st.name)) acc.states.set(st.name, { name: st.name, kind: "class" });
        }
        if (inScope) {
          // Only derive parts from the final compound — ancestor segments are scoping context.
          const finalBare = FINAL_COMPOUND.exec(bare)?.[1] ?? bare;
          for (const m of finalBare.matchAll(CLASS_REF)) {
            const part = m[1];
            if (modNames.has(part)) continue; // a modifier, not a part
            if (part === baseNoDot) continue; // the record's own base class, not a part of itself
            if (prefixNoDot && part.startsWith(prefixNoDot)) continue; // a component ref, not a part
            if (!acc.parts.has(part)) {
              acc.parts.set(part, { name: part, description: pendingDescription });
            }
          }
        }
      }
      for (const child of node.nodes ?? []) {
        if (child.type === "decl") {
          for (const m of child.value.matchAll(VAR)) acc.consumed.add(m[1]);
        }
      }
      if (node.nodes !== undefined) {
        // `&`/`:scope` keep meaning this same scope root one level deeper only while every comma branch
        // of this rule's own selector is still just the root with no combinator (see ampStaysAtScope);
        // once a combinator introduces a new compound (`& > .part`), a nested rule's `&` refers to THAT
        // compound, not this one, so we stop attributing modifiers found there to this record's base.
        const childAmpBase =
          ampEnabled && node.selector.split(",").every((branch) => ampStaysAtScope(branch))
            ? ampBase
            : undefined;
        collect(
          node.nodes,
          acc,
          matcher,
          baseNoDot,
          prefixNoDot,
          inScope,
          inlineMode,
          childAmpBase,
          ownScopeEligible,
        );
      }
      pendingCanonical = undefined;
      pendingDescription = undefined;
    }
  }
}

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
  collect(
    nodes,
    acc,
    matcher,
    baseNoDot,
    prefixNoDot,
    false,
    inlineMode,
    undefined,
    ownScopeEligible,
  );
  mergeAuthoredModifiers(doc, acc, matcher, inlineMode);
  mergePartDescriptions(doc, acc, inlineMode);
  mergeDirectDescriptions(doc.cssParts, acc.shadowParts, namedDescription);
  mergePseudoDescriptions(doc, acc, inlineMode);
  mergeStateDescriptions(doc, acc);
  mergePropertyDescriptions(doc, acc);
  mergeDirectDescriptions(doc.functions, acc.functions, functionDescription);
  mergeDirectDescriptions(doc.animations, acc.animations, namedDescription);
  mergeDirectDescriptions(doc.layers, acc.layers, namedDescription);
  mergeConditionDescriptions(doc, acc);
  return assembleEntry(name, doc, acc, source);
}

function entryHeaderFields(doc: ParsedDoc) {
  return {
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

function entryDocumentationFields(doc: ParsedDoc) {
  return {
    examples: doc.examples,
    ...(doc.prose.length > 0 ? { prose: doc.prose } : {}),
    ...(doc.exampleLabels ? { exampleLabels: doc.exampleLabels } : {}),
    ...(doc.privateExamples ? { privateExamples: doc.privateExamples } : {}),
    structure: doc.structure,
    structureVariants: doc.structureVariants,
    structureDescription: doc.structureDescription,
    demo: doc.demo,
    deprecated: doc.deprecated,
    see: doc.see,
    usage: doc.usage,
  };
}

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
  const decorators = [
    ...(doc.decorators.isReadonly ? (["readonly"] as const) : []),
    ...(doc.decorators.preventExtensions ? (["preventExtensions"] as const) : []),
    ...(doc.decorators.sealed ? (["sealed"] as const) : []),
    ...(doc.decorators.frozen ? (["frozen"] as const) : []),
  ];
  const elements = resolveElementConstraints(doc.elements);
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
    ...entryDocumentationFields(doc),
    annotations: entryAnnotations(doc, acc),
    refs: [...doc.refs, ...acc.refs, ...(doc.namedRefs ?? [])],
    decorators,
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

function createCollected(className: string): Collected {
  return {
    className,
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
    todos: [],
    annotations: new Map(),
    refs: [],
  };
}

type ModifierDocumentation = Pick<CssModifier, "description" | "deprecated" | "alias">;

function modifierAnnotation(
  note: string | undefined,
  canonical: string | undefined,
  flag: boolean | undefined,
  inline: string | undefined,
  allowBareCanonical: boolean,
): CssModifier["deprecated"] {
  // Undefined authored keys mustn't erase AST replacements; a bare marker still yields {}.
  if (!note && !canonical && !flag && inline === undefined) return undefined;
  const parsed =
    inline === undefined ? undefined : parseCanonicalAndNote(inline, allowBareCanonical);
  return {
    ...(note ? { note } : {}),
    ...(canonical ? { canonical } : {}),
    ...(parsed?.note ? { note: parsed.note } : {}),
    ...(parsed?.canonical ? { canonical: parsed.canonical } : {}),
  };
}

function modifierDocumentation(mdoc: DocModifier): ModifierDocumentation {
  const { description } = mdoc;
  const depInline = description === undefined ? undefined : DEPRECATED_INLINE.exec(description);
  const aliasInline = description === undefined ? undefined : ALIAS_INLINE.exec(description);
  return {
    description: depInline || aliasInline ? undefined : description,
    deprecated: modifierAnnotation(
      mdoc.deprecated,
      mdoc.deprecatedCanonical,
      mdoc.deprecatedFlag,
      depInline ? requiredCapture(depInline.groups.note) : undefined,
      false,
    ),
    alias: modifierAnnotation(
      mdoc.alias,
      mdoc.aliasCanonical,
      false,
      aliasInline ? requiredCapture(aliasInline.groups.note) : undefined,
      true,
    ),
  };
}

function createAuthoredModifier(
  name: string,
  mdoc: DocModifier,
  doc: ParsedDoc,
  matcher: ModifierMatcher,
  documentation: ModifierDocumentation,
): CssModifier {
  const { prop, value } = matcher.analyze(name);
  const selector = doc.modifierSelectors.get(name);
  return {
    name,
    prop,
    value,
    ...(name.includes(ASTERISK_CHAR) ? { pattern: true } : {}),
    ...documentation,
    ...(selector ? { selector } : {}),
    ...(mdoc.interaction ? { interaction: true } : {}),
    ...(mdoc.global ? { global: true } : {}),
    ...(mdoc.affects ? { affects: mdoc.affects } : {}),
  };
}

function mergeExistingModifier(
  existing: CssModifier,
  mdoc: DocModifier,
  documentation: ModifierDocumentation,
  inlineMode: InlineCommentMode,
): void {
  existing.description = combineDescription(
    inlineMode,
    documentation.description,
    existing.description,
  );
  if (documentation.deprecated) {
    existing.deprecated = { ...existing.deprecated, ...documentation.deprecated };
  }
  if (documentation.alias) existing.alias = { ...existing.alias, ...documentation.alias };
  if (mdoc.interaction) existing.interaction = true;
  if (mdoc.global) existing.global = true;
  if (mdoc.affects) existing.affects = [...(existing.affects ?? []), ...mdoc.affects];
}

function mergeAuthoredModifiers(
  doc: ParsedDoc,
  acc: Collected,
  matcher: ModifierMatcher,
  inlineMode: InlineCommentMode,
): void {
  for (const [modName, mdoc] of doc.modifiers) {
    const existing = acc.modifiers.get(modName);

    const documentation = modifierDocumentation(mdoc);
    if (existing) {
      mergeExistingModifier(existing, mdoc, documentation, inlineMode);
    } else {
      acc.modifiers.set(
        modName,
        createAuthoredModifier(modName, mdoc, doc, matcher, documentation),
      );
    }
  }
}

function mergePartDescriptions(
  doc: ParsedDoc,
  acc: Collected,
  inlineMode: InlineCommentMode,
): void {
  for (const [part, description] of doc.parts) {
    const existing = acc.parts.get(part);
    const selector = doc.partSelectors.get(part);
    if (existing) {
      existing.description = combineDescription(
        inlineMode,
        description || undefined,
        existing.description,
      );
      if (selector && !existing.selector) existing.selector = selector;
    } else {
      acc.parts.set(part, { name: part, description, ...(selector ? { selector } : {}) });
    }
  }
}

function namedDescription(name: string, description: string | undefined) {
  return { name, description };
}

function functionDescription(name: string, description: string | undefined): CssFunction {
  return { name, parameters: [], description };
}

function mergeDirectDescriptions<T extends { name: string; description?: string }>(
  descriptions: ReadonlyMap<string, string>,
  collected: Map<string, T>,
  create: (name: string, description: string | undefined) => T,
): void {
  for (const [name, description] of descriptions) {
    const existing = collected.get(name);
    if (existing) existing.description = description || existing.description;
    else collected.set(name, create(name, description || undefined));
  }
}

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
    } else acc.pseudoElements.set(pseudo, { name: pseudo, description: description || undefined });
  }
}

function authoredStateIdentity(rawState: string): Pick<CssState, "name" | "kind" | "selector"> {
  // Attribute keys match AST-derived states; selectors retain the authored quoting.
  const attrMatch = ATTRIBUTE_STATE_TAG.exec(rawState);
  if (rawState.startsWith(COLON_CHAR)) {
    return { name: rawState.slice(1), kind: "pseudo-class" };
  }
  if (!attrMatch) return { name: rawState, kind: "custom" };
  const name = requiredCapture(attrMatch.groups.name);
  const value = requiredCapture(attrMatch.groups.value);
  return {
    name: `${name}${EQUALS_CHAR}${unquote(value)}`,
    kind: "attribute",
    selector: `${BRACKET_OPEN_CHAR}${name}${EQUALS_CHAR}${value}${BRACKET_CLOSE_CHAR}`,
  };
}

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

function mergePropertyDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const prop of doc.cssProperties) {
    const existing = acc.declared.get(prop.name);
    acc.declared.set(prop.name, {
      name: prop.name,
      syntax: prop.syntax ?? existing?.syntax,
      inherits: existing?.inherits,
      defaultValue: prop.defaultValue ?? existing?.defaultValue,
      description: prop.description ?? existing?.description,
    });
  }
}

function mergeConditionDescriptions(doc: ParsedDoc, acc: Collected): void {
  for (const cond of doc.conditions) {
    const existing = acc.conditions.find((c) => c.type === cond.type && c.query === cond.query);
    if (existing) existing.description = cond.description || existing.description;
    else acc.conditions.push({ type: cond.type, query: cond.query, description: cond.description });
  }
}

function entryConsumedTokens(doc: ParsedDoc, acc: Collected): Map<string, CssTokenConsumed> {
  const consumedTokens = new Map<string, CssTokenConsumed>();
  for (const tokenName of acc.consumed) consumedTokens.set(tokenName, { name: tokenName });
  mergeDirectDescriptions(doc.tokens, consumedTokens, namedDescription);
  return consumedTokens;
}

function wrapperDescription(doc: ParsedDoc, selector: string): string | undefined {
  const direct = doc.wrappers.get(deriveSelectorName(selector));
  if (direct !== undefined) return direct;
  for (const [key, candidate] of doc.wrapperSelectors) {
    if (candidate === selector) return doc.wrappers.get(key);
  }
  return undefined;
}

function applyWrappersToNodes(doc: ParsedDoc, nodes: StructureNode[]): void {
  for (const node of nodes) {
    const description = wrapperDescription(doc, node.selector);
    if (description) node.description = description;
    applyWrappersToNodes(doc, node.children);
    for (const variant of node.variants ?? []) applyWrappersToNodes(doc, variant.nodes);
  }
}

function applyWrapperDescriptions(doc: ParsedDoc): void {
  const { structure } = doc;
  if (doc.wrappers.size === 0 || !structure?.length) return;
  applyWrappersToNodes(doc, structure);
  for (const variant of doc.structureVariants ?? []) {
    if (variant.nodes !== structure) applyWrappersToNodes(doc, variant.nodes);
  }
}

function entryMemberDeclarations(doc: ParsedDoc): NonNullable<CssDocEntry["memberDeclarations"]> {
  const memberDeclsByName = new Map<string, { name: string; private: boolean }>();
  for (const memberName of doc.members ?? []) {
    if (!memberDeclsByName.has(memberName)) {
      memberDeclsByName.set(memberName, { name: memberName, private: false });
    }
  }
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
  const parse = options.parse ?? parsePostcss;
  const root = parse(css);
  type Record_ = { name: string; doc: ParsedDoc; nodes: ChildNode[]; source?: CssSource };
  const records: Record_[] = [];
  let current: Record_ | null = null;

  for (const node of root.nodes) {
    if (node.type === "comment" && isCssDocComment(node, css)) {
      const name = options.isRecordBoundary
        ? options.isRecordBoundary(node.text)
        : recordNameOf(node.toString(), configuration);
      if (name) {
        const start = node.source?.start;
        const source: CssSource | undefined =
          options.fileName || start
            ? { file: options.fileName, line: start?.line, column: start?.column }
            : undefined;
        current = {
          name,
          doc: parseDocComment(node.toString(), configuration, parse),
          nodes: [],
          source,
        };
        records.push(current);
        continue;
      }
    }
    if (current) current.nodes.push(node);
  }

  return records.map((r) =>
    buildEntry(r.name, r.doc, r.nodes, matcher, configuration.inlineComments, r.source),
  );
}
