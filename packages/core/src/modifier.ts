/// <reference path="./css-tree-tokenizer.d.ts" />
/**
 * The modifier convention — how a component's modifier variations are spelled in CSS, and the one
 * place that spelling is turned into (and back out of) selectors. cssdoc is framework-agnostic, so it
 * doesn't assume any single scheme: BEM (`.button--primary`, the default), rscss (`.button.-color-x`),
 * bare/OOCSS chained classes (`.button.primary`), CUBE data-attribute exceptions
 * (`.card[data-variant="ghost"]`), and anything expressible as the three structural forms below.
 *
 * {@link ModifierMatcher} is the single owner of modifier matching, prop/value analysis, and
 * selector rendering — both `parse.ts` and `index.ts` route through it, so their notions of "what is a
 * modifier" can't drift.
 *
 * @module
 */
import {
  type NamedRegExp,
  CSS_CLASS_ATTRIBUTE_SELECTOR,
  LEADING_BRACKET,
  LEADING_DOT as REGEX_LEADING_DOT,
  TRAILING_BRACKET,
  ALPHANUMERIC_EXTENDED,
  ASTERISK_CHAR,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  CARET_CHAR,
  COLON,
  CSSDOC_ATTRIBUTE_SELECTOR,
  DASH,
  DOUBLE_DASH,
  DOLLAR_CHAR,
  DOT_CHAR,
  DOT,
  EQUALS_CHAR,
  QUOTE_DOUBLE_CHAR,
  TILDE_CHAR,
  UNDERSCORE_CHAR,
} from "@cssdoc/regex";
import type { CssNode } from "css-tree";
import parse from "css-tree/selector-parser";
import { ident } from "css-tree/utils";

import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { matchesModifierPattern } from "./modifier-pattern.ts";
import { selectorClassNames } from "./selector-classes.ts";

/** A neutral universal alternative doesn't constrain standalone utility ownership. */
function isUniversalWhere(node: CssNode): boolean {
  if (node.type !== "PseudoClassSelector" || ident.decode(node.name) !== "where") return false;
  const list = node.children?.first;
  if (list?.type !== "SelectorList" || list.children.size !== 1) return false;
  const alternative = list.children.first;
  if (alternative?.type !== "Selector" || alternative.children.size !== 1) return false;
  const universal = alternative.children.first;
  return universal?.type === "TypeSelector" && universal.name === "*";
}

/** Parses standalone utility selectors without loading the full CSS parser. */
function standaloneCompound(selector: string): readonly CssNode[] | undefined {
  try {
    const ast = parse(selector, { context: "selector" });
    return ast.type === "Selector" ? ast.children.toArray() : undefined;
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/** Collects allowed pseudo-state names once each from a selector. */
function selectedPseudoNames(
  selector: string,
  pattern: NamedRegExp<LocalCaptureNames["modifier.PSEUDO_STATE"]>,
  allowed: ReadonlySet<string>,
): Array<{ name: string }> {
  const seen = new Set<string>();
  const out: Array<{ name: string }> = [];
  let match;
  while ((match = pattern.exec(selector)) !== null) {
    const { name } = match.groups;
    if (name !== undefined && allowed.has(name) && !seen.has(name)) {
      seen.add(name);
      out.push({ name });
    }
  }
  return out;
}
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures the quote and contents of a quoted attribute value. */
const QUOTED = /^(?<quote>["'])(?<value>[\s\S]*)\1$/u as NamedRegExp<
  LocalCaptureNames["modifier.QUOTED"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches trailing hyphens stripped from a modifier's canonical name. */
const TRAILING_DASHES: RegExp = /(?<!-)-+$/u;
/** Matches a leading bracket in an attribute selector. */
const OPEN_BRACKET: RegExp = LEADING_BRACKET;
/** Matches a trailing bracket in an attribute selector. */
const CLOSE_BRACKET: RegExp = TRAILING_BRACKET;
/** Matches a leading dot before a class selector. */
const LEADING_DOT: RegExp = REGEX_LEADING_DOT;
/** Matches the final operator character in an attribute selector. */
const ATTRIBUTE_OPERATOR: RegExp = /[~|^$*]$/u;

/**
 * How a modifier attaches to a component's base class.
 *
 * - `chained` — a separate class on the base element: `.base.primary` (bare/OOCSS), `.base.-mod`
 *   (rscss), `.base.is-open` (state). `separator` is the required class prefix (`""` = any chained
 *   class, `-`, `is-`).
 * - `suffix` — appended into the base class name itself: `.button--primary` (BEM/SUIT). `separator` is
 *   the delimiter between the base and the modifier body (`--`).
 * - `attribute` — an attribute selector on the base element: `.card[data-variant="ghost"]` (CUBE).
 *   `separator` is the required attribute-name prefix (`data-`; `""` = any attribute).
 */
export interface ModifierConvention {
  /** The structural form. An open union — further forms may be added without a breaking change. */
  structure: "chained" | "suffix" | "attribute";
  /**
   * The prefix/delimiter, interpreted per {@link ModifierConvention.structure}. May be a single
   * string or several — any one of which marks a modifier. Separators are matched literally.
   */
  separator: string | string[];
  /**
   * The delimiter that marks a **BEM-style element** inside the base class name (e.g. `"__"` in
   * `.block__element`). When set (`suffix` structure only), a matching class is recorded as a
   * {@link https://cssdoc.dev | part} rather than a modifier. Its own modifiers
   * (`.block__element--mod`) are captured as part of the element name for now.
   */
  elementSeparator?: string | string[];
  /**
   * Class prefixes that mark a **state** rather than a modifier (e.g. `["is-", "has-"]`). A class
   * chained to the base whose name starts with one of these is recorded as a state, and is never
   * treated as a modifier. Opt-in; no preset sets it by default.
   */
  statePrefixes?: string[];
  /**
   * Native pseudo-classes (without the `:`) to recognize as states when they appear on the base,
   * e.g. `["disabled", "checked"]`. Defaults to {@link DEFAULT_STATE_PSEUDO_CLASSES} — a curated set
   * of form/UI states, deliberately excluding ubiquitous interaction pseudos (`:hover`, `:focus`).
   */
  statePseudoClasses?: string[];
  /**
   * Native pseudo-elements (without the `::`) to document when they appear on a component's selectors,
   * e.g. `["before", "after"]`. Defaults to {@link DEFAULT_PSEUDO_ELEMENTS} — a curated set of standard
   * pseudo-elements, excluding vendor/experimental ones. Shadow `::part()` is handled separately.
   */
  pseudoElements?: string[];
  /**
   * Split the modifier body into `prop`/`value` on {@link ModifierConvention.propValueSeparator}?
   * Defaults to `false`. Ignored for `attribute` (which always derives `prop` from the attribute name
   * and `value` from the attribute value).
   */
  propValue?: boolean;
  /** The separator for the `prop`/`value` split. Defaults to `-`. */
  propValueSeparator?: string;
}

/**
 * The pseudo-classes cssdoc treats as component states by default — form and UI states a component
 * meaningfully declares. Ubiquitous interaction pseudos (`:hover`, `:focus`, `:active`) are omitted so
 * incidental rules don't become documented states; add them via `statePseudoClasses` if you want them.
 */
export const DEFAULT_STATE_PSEUDO_CLASSES: readonly string[] = [
  "checked",
  "disabled",
  "enabled",
  "indeterminate",
  "default",
  "open",
  "placeholder-shown",
  "read-only",
  "read-write",
  "required",
  "optional",
  "valid",
  "invalid",
  "in-range",
  "out-of-range",
];

/**
 * The native pseudo-elements cssdoc documents by default when a component styles them. A curated set of
 * the standard ones — vendor/experimental pseudo-elements (`::-webkit-*`) are left out so incidental
 * rules don't become documented API. `::part()`/`::slotted()` are handled separately (shadow parts).
 */
export const DEFAULT_PSEUDO_ELEMENTS: readonly string[] = [
  "before",
  "after",
  "marker",
  "placeholder",
  "selection",
  "backdrop",
  "first-line",
  "first-letter",
  "file-selector-button",
  "details-content",
];

/** The built-in convention presets. Other schemes use the custom object (see the docs). */
export const MODIFIER_PRESETS: Record<string, ModifierConvention> = {
  /** BEM / SUIT — `.button--primary`, with `.button__element` sub-elements. The default. */
  bem: {
    structure: "suffix",
    separator: DOUBLE_DASH.source,
    elementSeparator: `${UNDERSCORE_CHAR}${UNDERSCORE_CHAR}`,
    propValue: false,
  },
  /** rscss — `.button.-color-secondary`, split into `prop`/`value`. */
  rscss: {
    structure: "chained",
    separator: DASH.source,
    propValue: true,
    propValueSeparator: DASH.source,
  },
  /** OOCSS / bare chained classes — `.button.primary` (any class chained to the base). */
  bare: { structure: "chained", separator: "", propValue: false },
};

/** A preset name, or a full custom {@link ModifierConvention}. */
export type ModifierConventionInput = keyof typeof MODIFIER_PRESETS | ModifierConvention;

/** The default convention: BEM. */
export const DEFAULT_MODIFIER_CONVENTION: ModifierConvention = MODIFIER_PRESETS.bem;

/**
 * Resolve a preset name or custom object into a fully-populated {@link ModifierConvention} (defaults
 * filled in). No argument resolves to the {@link DEFAULT_MODIFIER_CONVENTION} (BEM).
 *
 * @param input - A preset name or custom convention; omit to use BEM.
 * @returns A new convention object with default state and pseudo-element lists and other defaults.
 * @throws If given an unknown preset name.
 */
export function resolveModifierConvention(input?: ModifierConventionInput): ModifierConvention {
  let base: ModifierConvention | undefined;
  if (input === undefined) base = DEFAULT_MODIFIER_CONVENTION;
  else if (typeof input === "string") base = MODIFIER_PRESETS[input];
  else base = input;
  if (base === undefined) {
    throw new Error(`Unknown modifier convention preset: ${JSON.stringify(input)}`);
  }
  return {
    structure: base.structure,
    separator: base.separator,
    ...(base.elementSeparator === undefined ? {} : { elementSeparator: base.elementSeparator }),
    ...(base.statePrefixes === undefined ? {} : { statePrefixes: base.statePrefixes }),
    statePseudoClasses: base.statePseudoClasses ?? [...DEFAULT_STATE_PSEUDO_CLASSES],
    pseudoElements: base.pseudoElements ?? [...DEFAULT_PSEUDO_ELEMENTS],
    propValue: base.propValue ?? false,
    propValueSeparator: base.propValueSeparator ?? DASH.source,
  };
}

/** One modifier found on a selector: its canonical name plus the derived `prop`/`value`. */
export interface ModifierHit {
  /** The modifier as written, minus outer punctuation — `button--primary`, `-color-secondary`,
   *  `primary`, or `data-variant="ghost"`. Render it back with {@link ModifierMatcher.selectorFor}. */
  name: string;
  /** The property segment (a grouping key). */
  prop: string;
  /** The value segment; absent for boolean modifiers. */
  value?: string;
  /** Set when the name is a `*` family (e.g. `-icon-*`, derived from a `[class*="-icon-"]` selector). */
  pattern?: boolean;
}

/** Strip one layer of matching quotes from an attribute value. */
const unquote = (v: string): string => v.trim().replace(QUOTED, "$2");

/** Matches supported attribute selectors used to derive modifier families. */
const ATTRIBUTE: RegExp = new RegExp(CSSDOC_ATTRIBUTE_SELECTOR, "gu");

/** Builds a matcher for attribute selectors following a component base selector. */
function attributeChain(baseEsc: string): RegExp {
  return new RegExp(
    `(?:${DOT.source}${baseEsc}|${COLON.source}scope|&)((?:${ATTRIBUTE.source})+)`,
    "gu",
  );
}

/** Normalizes separator inputs and orders them longest-first for matching. */
const longestFirst = (value: string | string[]): string[] =>
  (Array.isArray(value) ? value : [value]).toSorted((a: string, b: string) => b.length - a.length);

/**
 * The single owner of modifier recognition for one convention: finds modifiers on selectors, derives
 * `prop`/`value`, renders a modifier name back to a selector fragment, and answers "does this host-doc
 * token look like a modifier usage?". Constructed once per parse from the resolved convention.
 */
export class ModifierMatcher {
  /** Convention used to recognize and render modifiers. */
  readonly convention: ModifierConvention;
  /** The separator(s), longest-first so overlapping prefixes (e.g. `--` before `-`) match greedily. */
  private readonly separators: string[];
  /** The separators as a non-capturing regex alternation, e.g. `(?:is-|has-)` (or `(?:)` when empty). */
  private readonly sepAlt: string;
  /** BEM-style element separators (longest-first), or empty when the convention has none. */
  private readonly elementSeparators: string[];
  /** The element separators as a non-capturing alternation, or `""` when there are none. */
  private readonly elementSepAlt: string;
  /** State-class prefixes (longest-first), or empty when the convention has none. */
  private readonly statePrefixes: string[];
  /** Native pseudo-classes (no `:`) recognized as states. */
  private readonly statePseudoClasses: Set<string>;
  /** Native pseudo-elements (no `::`) recognized as documented pseudo-elements. */
  private readonly pseudoElements: Set<string>;

  /** Compile recognition for an already resolved convention; this does not parse or rewrite CSS. */
  constructor(convention: ModifierConvention) {
    this.convention = convention;
    this.separators = longestFirst(convention.separator);
    this.sepAlt = `(?:${this.separators.map((separator) => RegExp.escape(separator)).join("|")})`;
    this.elementSeparators =
      convention.elementSeparator === undefined
        ? []
        : longestFirst(convention.elementSeparator).filter((s) => s !== "");
    this.elementSepAlt =
      this.elementSeparators.length > 0
        ? `(?:${this.elementSeparators.map((separator) => RegExp.escape(separator)).join("|")})`
        : "";
    this.statePrefixes = (convention.statePrefixes ?? []).toSorted(
      (a: string, b: string) => b.length - a.length,
    );
    this.statePseudoClasses = new Set(convention.statePseudoClasses);
    this.pseudoElements = new Set(convention.pseudoElements);
  }

  /** Does a class name (no leading dot) start with one of the convention's state prefixes? */
  private isStateClass(name: string): boolean {
    return this.statePrefixes.some((p) => name.startsWith(p));
  }

  private suffixModifiers(selector: string, baseNoDot: string, push: (name: string) => void): void {
    const baseEsc = RegExp.escape(baseNoDot);
    const MODIFIER: RegExp = new RegExp(
      `${DOT.source}(${baseEsc}${this.sepAlt}${ALPHANUMERIC_EXTENDED.source}+)`,
      "gu",
    );
    for (const match of selector.matchAll(MODIFIER)) push(match[1]);
    this.escapedSuffixModifiers(selector, baseNoDot, push);
    for (const name of this.classAttrFamilies(selector, baseEsc)) push(name);
  }

  private escapedSuffixModifiers(
    selector: string,
    baseNoDot: string,
    push: (name: string) => void,
  ): void {
    if (!selector.includes("\\")) return;
    for (const name of selectorClassNames(selector)) {
      if (ident.encode(name) !== name) continue;
      if (
        this.separators.some((separator) => {
          const prefix = `${baseNoDot}${separator}`;
          return name.startsWith(prefix) && name.length > prefix.length;
        })
      ) {
        push(name);
      }
    }
  }

  private chainedModifiers(selector: string, baseEsc: string, push: (name: string) => void): void {
    const CLASS: RegExp = new RegExp(
      `${DOT.source}(${this.sepAlt}${ALPHANUMERIC_EXTENDED.source}+)`,
      "gu",
    );
    const CHAIN: RegExp = new RegExp(
      `(?:${DOT.source}${baseEsc}|${COLON.source}scope|&)((?:${CLASS.source})+)`,
      "gu",
    );
    for (const match of selector.matchAll(CHAIN)) {
      for (const capture of match[1].matchAll(CLASS)) {
        if (!this.isStateClass(capture[1])) push(capture[1]);
      }
    }
    for (const name of this.classAttrFamilies(selector, baseEsc)) push(name);
  }

  /** Strip a leading chained-class separator from `name` (the longest that matches), else return it. */
  private stripPrefix(name: string): string {
    for (const s of this.separators) if (name.startsWith(s)) return name.slice(s.length);
    return name;
  }

  /** Return the suffix body — the part after the first (longest) non-empty separator occurrence. */
  private stripToBody(name: string): string {
    for (const s of this.separators) {
      if (s === "") continue;
      const at = name.indexOf(s);
      if (at !== -1) return name.slice(at + s.length);
    }
    return name;
  }

  /**
   * Every modifier attached to `baseNoDot` within one selector. `selector` should have its pseudos
   * already dropped (as `parse.ts`/`index.ts` do); the base is given without its leading dot.
   */
  modifiersIn(selector: string, baseNoDot: string): ModifierHit[] {
    const baseEsc = RegExp.escape(baseNoDot);
    const hits: ModifierHit[] = [];
    const seen = new Set<string>();
    const push = (name: string): void => {
      if (seen.has(name)) return;
      seen.add(name);
      const pattern = this.convention.structure !== "attribute" && name.includes("*");
      hits.push({ name, ...this.analyze(name), ...(pattern ? { pattern: true } : {}) });
    };

    if (this.convention.structure === "suffix") {
      this.suffixModifiers(selector, baseNoDot, push);
    } else if (this.convention.structure === "attribute") {
      this.attributeModifiers(selector, baseEsc, push);
    } else {
      this.chainedModifiers(selector, baseEsc, push);
    }
    return hits;
  }

  /** Classifies a decoded class name under a suffix convention. */
  suffixModifierForClass(name: string, baseNoDot: string): ModifierHit | undefined {
    if (this.convention.structure !== "suffix") return undefined;
    const matches = this.separators.some((separator) => {
      const prefix = baseNoDot + separator;
      return name.startsWith(prefix) && name.length > prefix.length;
    });
    return matches ? { name, ...this.analyze(name) } : undefined;
  }

  /** Classifies a decoded class chained to the component's base. */
  chainedModifierForClass(name: string, includeStates = false): ModifierHit | undefined {
    if (this.convention.structure !== "chained" || (!includeStates && this.isStateClass(name))) {
      return undefined;
    }
    const matches = this.separators.some(
      (separator) => name.startsWith(separator) && name.length > separator.length,
    );
    return matches ? { name, ...this.analyze(name) } : undefined;
  }

  /** Classifies a class-attribute selector's operator and decoded value. */
  modifierForClassAttribute(operator: string, value: string): ModifierHit | undefined {
    const name = this.classAttrFamily(operator, value.trim());
    return name
      ? { name, ...this.analyze(name), ...(name.includes("*") ? { pattern: true } : {}) }
      : undefined;
  }

  /** Standalone class compounds owned by an explicitly global utility with a prefixed convention. */
  standaloneModifiersIn(selector: string): ModifierHit[] {
    if (this.convention.structure !== "chained" || this.separators.includes("")) return [];
    const nodes = standaloneCompound(selector);
    if (!nodes) return [];
    const names = new Set<string>();
    for (const node of nodes) {
      if (isUniversalWhere(node)) continue;
      const name = this.standaloneModifierName(node);
      if (!name) return [];
      names.add(name);
    }
    return [...names].map((name) => ({ name, ...this.analyze(name) }));
  }

  private standaloneModifierName(node: CssNode): string | undefined {
    if (node.type !== "ClassSelector") return undefined;
    const name = ident.decode(node.name);
    return !this.isStateClass(name) &&
      this.separators.some(
        (separator) => name.startsWith(separator) && name.length > separator.length,
      )
      ? name
      : undefined;
  }

  private attributeModifiers(
    selector: string,
    baseEsc: string,
    push: (name: string) => void,
  ): void {
    const CHAIN = attributeChain(baseEsc);
    for (const m of selector.matchAll(CHAIN)) {
      for (const a of m[1].matchAll(ATTRIBUTE)) {
        const name = this.normalizeAttribute(a[0].slice(1, -1));
        if (name && this.attributeMatches(name)) push(name);
      }
    }
  }

  /**
   * Family modifiers declared by a `class` attribute selector on the base — `.base[class*="-icon-"]`
   * yields the `*` family `-icon-*`. The operator maps to the wildcard position: `*=`/`|=` and (rare)
   * exact `~=`/`=` derive a prefix family or a concrete name, `$=` a suffix family; `^=` is skipped
   * (it anchors to the start of the whole class attribute — the base class — not a chained modifier).
   * The value must begin with a convention separator to count (so `[class*="-icon-"]` does, `[dir]` and
   * `[class*="grid"]` don't), and carry a literal core beyond the separator.
   */
  private classAttrFamilies(selector: string, baseEsc: string): string[] {
    const out: string[] = [];
    const CHAIN = attributeChain(baseEsc);
    /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
    const CLASS_ATTRIBUTE = new RegExp(
      CSS_CLASS_ATTRIBUTE_SELECTOR,
      "gu",
    ) as typeof CSS_CLASS_ATTRIBUTE_SELECTOR;
    /* oxlint-enable typescript/no-unsafe-type-assertion */
    for (const m of selector.matchAll(CHAIN)) {
      for (const a of m[1].matchAll(CLASS_ATTRIBUTE)) {
        const value = (a[2] ?? a[3] ?? a[4] ?? "").trim();
        const name = this.classAttrFamily(a[1], value);
        if (name) out.push(name);
      }
    }
    return out;
  }

  /** Derive a modifier name from a `[class OP value]` selector, or `undefined` when it isn't one. */
  private classAttrFamily(op: string, value: string): string | undefined {
    const sep = this.separators.find((s) => s !== "" && value.startsWith(s));
    if (sep === undefined && this.separators.every((s) => s !== "")) return undefined; // not a modifier value
    if (value.length <= (sep?.length ?? 0)) return undefined; // no literal core beyond the separator
    if (op === CARET_CHAR) return undefined; // anchors to the attribute start (base class), not a chained modifier
    if (op === DOLLAR_CHAR) return `${ASTERISK_CHAR}${value}`;
    if (op === "" || op === TILDE_CHAR) return value; // exact class → a concrete modifier
    return `${value}${ASTERISK_CHAR}`; // *=, |= → prefix family
  }

  /**
   * Every BEM-style element attached to `baseNoDot` within one selector (`.base<elementSep><name>`),
   * as parts, each with any element-scoped modifiers (`.base__element--mod` → element `base__element`
   * with modifier `mod`). Only meaningful for `suffix` conventions with an `elementSeparator`.
   */
  elementsIn(
    selector: string,
    baseNoDot: string,
  ): Array<{
    /** Element class without its leading dot. */
    name: string;
    /** Modifiers found on the element class. */
    modifiers: ModifierHit[];
  }> {
    if (this.convention.structure !== "suffix" || this.elementSepAlt === "") return [];
    const baseEsc = RegExp.escape(baseNoDot);
    const ELEMENT: RegExp = new RegExp(
      `${DOT.source}(${baseEsc}${this.elementSepAlt}${ALPHANUMERIC_EXTENDED.source}+)`,
      "gu",
    );
    const byName = new Map<string, ModifierHit[]>();
    for (const m of selector.matchAll(ELEMENT)) {
      const { element, modifier } = this.splitElementModifier(m[1], baseNoDot);
      const mods = byName.get(element) ?? [];
      if (modifier && !mods.some((x) => x.name === modifier.name)) mods.push(modifier);
      byName.set(element, mods);
    }
    return [...byName].map(([name, modifiers]) => ({ name, modifiers }));
  }

  /** Classifies one decoded selector class as a BEM element and optional element modifier. */
  elementForClass(
    name: string,
    baseNoDot: string,
  ): { name: string; modifiers: ModifierHit[] } | undefined {
    if (
      this.convention.structure !== "suffix" ||
      !this.elementSeparators.some((separator) => {
        const prefix = baseNoDot + separator;
        return name.startsWith(prefix) && name.length > prefix.length;
      })
    ) {
      return undefined;
    }
    const { element, modifier } = this.splitElementModifier(name, baseNoDot);
    return { name: element, modifiers: modifier ? [modifier] : [] };
  }

  /**
   * Split `.base__element--mod`-style tokens into the element class (`base__element`) and, if a
   * modifier separator follows the element name, the element-scoped modifier.
   */
  private splitElementModifier(
    token: string,
    baseNoDot: string,
  ): { element: string; modifier?: ModifierHit } {
    const elsep = this.elementSeparators.find((s) => token.startsWith(baseNoDot + s));
    if (!elsep) return { element: token };
    const afterElement = baseNoDot.length + elsep.length;
    let at = -1;
    for (const sep of this.separators) {
      if (sep === "") continue;
      const i = token.indexOf(sep, afterElement);
      if (i !== -1 && (at === -1 || i < at)) at = i;
    }
    if (at === -1) return { element: token };
    return { element: token.slice(0, at), modifier: { name: token, ...this.analyze(token) } };
  }

  /**
   * Every state class chained to `baseNoDot` within one selector — a class whose name starts with one
   * of the convention's {@link ModifierConvention.statePrefixes} (e.g. `.tabs.is-open` → `is-open`).
   * Empty when the convention sets no state prefixes.
   */
  statesIn(
    selector: string,
    baseNoDot: string,
  ): Array<{
    /** State class without its leading dot. */
    name: string;
  }> {
    if (this.statePrefixes.length === 0) return [];
    const baseEsc = RegExp.escape(baseNoDot);
    const prefixAlt = `(?:${this.statePrefixes.map((prefix) => RegExp.escape(prefix)).join("|")})`;
    const CHAIN: RegExp = new RegExp(
      `(?:${DOT.source}${baseEsc}|${COLON.source}scope|&)((?:${DOT.source}${ALPHANUMERIC_EXTENDED.source}+)+)`,
      "gu",
    );
    const STATE: RegExp = new RegExp(
      `${DOT.source}(${prefixAlt}${ALPHANUMERIC_EXTENDED.source}+)`,
      "gu",
    );
    const seen = new Set<string>();
    const out: Array<{ name: string }> = [];
    for (const m of selector.matchAll(CHAIN)) {
      for (const c of m[1].matchAll(STATE)) {
        if (!seen.has(c[1])) {
          seen.add(c[1]);
          out.push({ name: c[1] });
        }
      }
    }
    return out;
  }

  /**
   * Every native pseudo-class on the selector recognized as a state — a `:name` whose `name` is in the
   * convention's {@link ModifierConvention.statePseudoClasses} (e.g. `.tab:disabled` → `disabled`).
   * Pseudo-elements (`::part`) and pseudos not in the set are ignored.
   */
  pseudoStatesIn(selector: string): Array<{
    /** Pseudo-class name without its leading colon. */
    name: string;
  }> {
    if (this.statePseudoClasses.size === 0) return [];
    /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
    const PSEUDO_STATE = /(?<!:):(?<name>[\w-]+)/gu as NamedRegExp<
      LocalCaptureNames["modifier.PSEUDO_STATE"]
    >;
    /* oxlint-enable typescript/no-unsafe-type-assertion */
    return selectedPseudoNames(selector, PSEUDO_STATE, this.statePseudoClasses);
  }

  /**
   * Every native pseudo-element on the selector recognized for documentation — a `::name` whose `name`
   * is in the convention's {@link ModifierConvention.pseudoElements} (e.g. `.alert::before` → `before`).
   * `::part()`/`::slotted()` and pseudo-elements not in the set are ignored.
   */
  pseudoElementsIn(selector: string): Array<{
    /** Pseudo-element name without its leading colons. */
    name: string;
  }> {
    if (this.pseudoElements.size === 0) return [];
    /* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
    const PSEUDO_ELEMENT = /::(?<name>[\w-]+)/gu as NamedRegExp<
      LocalCaptureNames["modifier.PSEUDO_ELEMENT"]
    >;
    /* oxlint-enable typescript/no-unsafe-type-assertion */
    return selectedPseudoNames(selector, PSEUDO_ELEMENT, this.pseudoElements);
  }

  private modifierBody(name: string): string {
    return this.convention.structure === "suffix" ? this.stripToBody(name) : this.stripPrefix(name);
  }

  // Wildcard families group by their literal core; they don't have a clean value.
  private analyzeWildcard(name: string): { prop: string; value?: string } {
    const WILDCARD: RegExp = /\*/gu;
    const body = this.modifierBody(name);
    const prop = body.replaceAll(WILDCARD, "").replace(TRAILING_DASHES, "");
    return { prop: prop || body };
  }

  private analyzeAttribute(name: string): { prop: string; value?: string } {
    const canonical = this.normalizeAttribute(name);
    const eq = canonical.indexOf("=");
    const attr = eq === -1 ? canonical : canonical.slice(0, eq);
    const prop = this.stripPrefix(attr);
    const value = eq === -1 ? undefined : unquote(canonical.slice(eq + 1));
    return { prop, value };
  }

  private analyzePropValue(name: string): { prop: string; value?: string } {
    const body = this.modifierBody(name);
    if (!this.convention.propValue) return { prop: body };
    const sep = this.convention.propValueSeparator ?? DASH.source;
    const at = body.indexOf(sep);
    if (at === -1) return { prop: body };
    return { prop: body.slice(0, at), value: body.slice(at + sep.length) };
  }

  /** Derive `prop`/`value` for a modifier `name` (as returned by {@link modifiersIn} or authored). */
  analyze(name: string): {
    /** Grouping key derived from the modifier. */
    prop: string;
    /** Value segment, when the convention splits the name into property and value. */
    value?: string;
  } {
    if (this.convention.structure === "attribute") return this.analyzeAttribute(name);
    if (name.includes(ASTERISK_CHAR)) return this.analyzeWildcard(name);
    return this.analyzePropValue(name);
  }

  /** Render a modifier `name` as the selector fragment it denotes (`.name` or `[name]`). */
  selectorFor(name: string): string {
    return this.convention.structure === "attribute"
      ? `${BRACKET_OPEN_CHAR}${name}${BRACKET_CLOSE_CHAR}`
      : `${DOT_CHAR}${name}`;
  }

  /**
   * Whether a used class `used` is an instance of the documented modifier `name` — an exact match, or,
   * when `name` is a `*` family (e.g. `-icon-*`), a glob match (`*` → any `[\w-]` run). Used consumer-side
   * so `-icon-arrow` resolves to the documented `-icon-*` family.
   */
  matchesModifier(name: string, used: string): boolean {
    if (name === used) return true;
    if (
      this.convention.structure === "attribute" &&
      !this.analyzeAttribute(name).value?.includes(ASTERISK_CHAR)
    ) {
      return false;
    }
    return matchesModifierPattern(name, used);
  }

  /** Normalize a member token/expression to its canonical `name` key (the inverse of authoring noise). */
  normalizeMember(token: string): string {
    if (this.convention.structure === "attribute") {
      const inner = token.replace(OPEN_BRACKET, "").replace(CLOSE_BRACKET, "");
      return this.normalizeAttribute(inner);
    }

    return token.replace(LEADING_DOT, "");
  }

  /**
   * Does a token/expression seen in a host document (an HTML class token, or an attribute expression)
   * look like a modifier usage of `baseNoDot`? Replaces the old `startsWith("-")` gate.
   */
  looksLikeUsage(token: string, baseNoDot?: string): boolean {
    if (this.convention.structure === "attribute") {
      return this.attributeMatches(this.normalizeMember(token));
    }
    const name = this.normalizeMember(token);
    // A state class is a state, not a modifier usage.
    if (this.isStateClass(name)) return false;
    if (this.convention.structure === "suffix") {
      if (baseNoDot) return this.separators.some((s) => name.startsWith(`${baseNoDot}${s}`));
      return this.separators.some((s) => s !== "" && name.includes(s));
    }
    // chained
    if (baseNoDot && name === baseNoDot) return false;
    return this.separators.some((s) => name.startsWith(s));
  }

  /**
   * Classify a host-document class token relative to `baseNoDot`: a `modifier` usage, a `state` class
   * (a `statePrefixes` prefix), a BEM `element` class (`base<elementSep>…`), or `undefined` if it's
   * none of those. Consumer-side linting routes each kind to the right "unknown-…" check.
   */
  usageKind(token: string, baseNoDot?: string): "modifier" | "state" | "element" | undefined {
    if (this.convention.structure === "attribute") {
      return this.looksLikeUsage(token, baseNoDot) ? "modifier" : undefined;
    }
    const name = this.normalizeMember(token);
    if (this.isStateClass(name)) return "state";
    if (
      baseNoDot &&
      this.convention.structure === "suffix" &&
      this.elementSeparators.some((s) => name.startsWith(`${baseNoDot}${s}`))
    ) {
      return "element";
    }
    return this.looksLikeUsage(token, baseNoDot) ? "modifier" : undefined;
  }

  /** Canonicalize an attribute expression (bracket-inner): normalize comparison spacing and quotes. */
  private normalizeAttribute(inner: string): string {
    const trimmed = inner.trim();
    const eq = trimmed.indexOf(EQUALS_CHAR);
    if (eq === -1) return trimmed;
    // Keep any comparison operator char (`~`, `|`, `^`, `$`, `*`) that precedes `=`.
    const attr = trimmed.slice(0, eq).trimEnd();
    const value = unquote(trimmed.slice(eq + 1));
    return `${attr}${EQUALS_CHAR}${QUOTE_DOUBLE_CHAR}${value}${QUOTE_DOUBLE_CHAR}`;
  }

  /** Does an attribute-expression's name carry one of the convention's required prefixes? */
  private attributeMatches(name: string): boolean {
    const eq = name.indexOf(EQUALS_CHAR);
    const attr = (eq === -1 ? name : name.slice(0, eq)).replace(ATTRIBUTE_OPERATOR, "");
    return attr.length > 0 && this.separators.some((s) => attr.startsWith(s));
  }
}
