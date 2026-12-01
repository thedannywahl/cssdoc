/**
 * The CSS doc-comment grammar — an expansive, TSDoc-shaped tag vocabulary parsed out of `/** … *\/`
 * block comments. The tags describe a CSS surface (a component's base class, modifiers, parts, custom
 * properties, functions, animations, layers, conditions, states, slots) and adopt the Custom Elements
 * Manifest names (`@cssproperty`, `@csspart`, `@cssstate`) where they exist, so the vocabulary is
 * standards-aligned.
 *
 * The grammar is specified formally in `@cssdoc/spec`'s `grammar/CssDoc.grammarkdown` (RFC-style,
 * modeling TSDoc's `DeclarationReference.grammarkdown`); the functions here are hand-written to conform
 * to those productions, and a test in `@cssdoc/spec` keeps the spec valid. Which tags are active — and which
 * custom tags to capture — is governed by a {@link CssDocConfiguration}.
 *
 * Notable tags:
 * - `@selector` — explicitly declares the component's base CSS selector when it isn't a plain class
 *   (attribute, ID, compound, `:host`).
 * - `@part` — accepts class, attribute, ID, and `:host`/`:host-context()` selectors, with an optional
 *   alias between the selector and the ` — ` description separator.
 * - `@modifier` — accepts the same selector forms as `@part`; the stored key matches the AST-extracted
 *   modifier name (attribute inner content for attribute selectors), with an optional alias.
 * - `@wrapper` — accepts the same selector forms as `@part`; the stored key is derived the same way
 *   and matched against `@structure` nodes by {@link deriveSelectorName}.
 * - `@structure` — CSS at-rules (`@scope`, `@media`, etc.) inside the body are never treated as new
 *   tag openers; they're accumulated as CSS content.
 *
 * A block looks like:
 * ```css
 * /**
 *  * @component x-banner
 *  * @summary A dismissible announcement banner.
 *  * @selector :host
 *  * @modifier [data-size="compact"] — Compressed layout.
 *  * @part [data-slot="action"] cta — Optional call-to-action area.
 *  * @part #dismiss — The dismiss button.
 *  * @cssproperty --banner-bg <color> — Background colour.
 *  *\/
 * ```
 *
 * @module
 */
import {
  CSSDOC_ATTRIBUTE_SELECTOR,
  CSS_IDENTIFIER,
  CSSDOC_SELECTOR_TOKEN,
  type NamedRegExp,
  CSSDOC_ALIAS_ANNOTATION,
  CSSDOC_ANNOTATION_MARKER,
  CSSDOC_CANONICAL_AND_NOTE,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  CSSDOC_DEPRECATED_ANNOTATION,
  CSSDOC_INLINE_LINK_CONTENT,
  CSSDOC_LEGACY_INLINE_LINK,
  CSSDOC_PRIVATE_INLINE,
  LEADING_BRACKET as REGEX_LEADING_BRACKET,
  LEADING_DOT as REGEX_LEADING_DOT,
  LINE_ENDING as REGEX_LINE_ENDING,
  TRAILING_BRACKET as REGEX_TRAILING_BRACKET,
  DOT_CHAR,
  POUND_CHAR,
  BRACKET_OPEN_CHAR,
  BRACKET_CLOSE_CHAR,
  BACKTICK_CHAR,
  AT,
  AT_CHAR,
  BRACE_OPEN_CHAR,
  CARRIAGE_RETURN_CHAR,
  LINE_FEED_CHAR,
} from "@cssdoc/regex";
import type { AtRule, ChildNode, Rule } from "postcss";

import { blockSourceRange, collectDocCommentBlocks, type DocCommentBlock } from "./blocks.ts";
import {
  cardinalityFromMatch,
  splitTrailingCardinality,
  STRUCTURE_CARDINALITY,
} from "./cardinality.ts";
import { CssDocConfiguration, type CssDocTagDefinition } from "./configuration.ts";
import { frameCommentLines } from "./framing.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { scanInlineMetadata, scanInlineTags } from "./inline.ts";
import type {
  CssParse,
  CssRelated,
  CssRecordKind,
  CssReleaseStage,
  CssVisibility,
  StructureNode,
  StructureVariant,
} from "./model.ts";
import { parseCssDocPropertyName } from "./property-name.ts";
import { collectProse, type DocCommentProse } from "./prose-shared.ts";
import {
  analyzeDocCommentHeader,
  docProseStart,
  finalSelectorCompound,
} from "./structure-boundaries.ts";
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures an attribute selector name before its value operator. */
const SELECTOR_ATTR_KEY = /^\[(?<name>[^=\s~^$*|[\]]+)/u as NamedRegExp<
  LocalCaptureNames["grammar.SELECTOR_ATTR_KEY"]
>;
/** Matches leading non-word characters before an identifier. */
const LEADING_NON_WORD: RegExp = /^\W+/u;
/** Splits a leading name from its prose description. */
const DESCRIPTION = /^(?<name>\S+)\s+(?:—|-)\s(?<description>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar.DESCRIPTION"]
>;
/** Matches standalone carriage returns and line feeds. */
const LINE_ENDING: RegExp = /\r(?!\n)|\n/u;
/** Reuses the shared leading-dot pattern. */
const LEADING_DOT: RegExp = REGEX_LEADING_DOT;
/** Reuses the shared leading-bracket pattern. */
const LEADING_BRACKET: RegExp = REGEX_LEADING_BRACKET;
/** Reuses the shared trailing-bracket pattern. */
const TRAILING_BRACKET: RegExp = REGEX_TRAILING_BRACKET;
/** Reuses the legacy inline-link grammar. */
const LINK: typeof CSSDOC_LEGACY_INLINE_LINK = CSSDOC_LEGACY_INLINE_LINK;
/** Matches inline-link syntax within surrounding prose. */
const LINK_TEXT: RegExp = CSSDOC_INLINE_LINK_CONTENT;
/** Reuses the bare canonical-reference grammar. */
const BARE: typeof CSSDOC_CANONICAL_AND_NOTE = CSSDOC_CANONICAL_AND_NOTE;
/** Reuses the deprecated-modifier annotation grammar. */
const DEPRECATED: typeof CSSDOC_DEPRECATED_ANNOTATION = CSSDOC_DEPRECATED_ANNOTATION;
/** Reuses the modifier-alias annotation grammar. */
const ALIAS: typeof CSSDOC_ALIAS_ANNOTATION = CSSDOC_ALIAS_ANNOTATION;
/** Captures the note following an interaction marker. */
const INTERACTION = /^@interaction\b(?<note>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar.INTERACTION"]
>;
/** Captures the note following a global marker. */
const GLOBAL = /^@global\b(?<note>[\s\S]*)$/u as NamedRegExp<LocalCaptureNames["grammar.GLOBAL"]>;
/** Captures the note following an affects marker. */
const AFFECTS_TAG = /^@affects\b(?<note>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar.AFFECTS_TAG"]
>;
/** Parses a descendant component and modifier reference. */
const AFFECTS =
  /^(?<component>[\w-]+)\.(?<modifier>[\w-]+)(?![\w-])\s*(?:(?:—|-)(?<description>[\s\S]*))?$/u as NamedRegExp<
    LocalCaptureNames["grammar.AFFECTS"]
  >;
/** Parses a block tag name and its remaining text. */
const BLOCK_HEADER = /^@(?<tag>[A-Za-z][\w-]*)(?![\w-])(?<text>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar.BLOCK_HEADER"]
>;
/** Reuses the private inline-tag grammar. */
const PRIVATE: RegExp = CSSDOC_PRIVATE_INLINE;
/** Matches a whitespace character. */
const WHITESPACE: RegExp = /\s/u;
/** Reuses the shared line-ending pattern. */
const FIRST_LINE_END: RegExp = REGEX_LINE_ENDING;
/** Unescapes Markdown fences authored inside a JS `css` template. */
const ESCAPED_BACKTICK: RegExp = /\\`/gu;
/** Parses an example header with labels and privacy metadata. */
const HEADER =
  /^[ \t]*(?:(?:(?<labels>[a-z0-9]+(?:-[a-z0-9]+)*(?:[ \t]*,[ \t]*[a-z0-9]+(?:-[a-z0-9]+)*)*)(?:[ \t]+(?<private>\{@private\}))?|(?<privateOnly>\{@private\}))[ \t]*)?$/u as NamedRegExp<
    LocalCaptureNames["grammar.HEADER"]
  >;
/** Matches a complete selector token at an argument start. */
const SELECTOR: RegExp = new RegExp(`^(?:${CSSDOC_SELECTOR_TOKEN.source})`, "u");
/** Detects punctuation that begins a selector token. */
const SELECTOR_PREFIX: RegExp = /^[.#[:/]/u;
/** Matches the leading double colon of a pseudo-element. */
const LEADING_PSEUDO: RegExp = /^:{2}/u;
/** Parses syntax and description after a custom-property subject. */
const PROPERTY_TAIL = /^(?:\s*(?<syntax><[^>]+>))?(?<description>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar.PROPERTY_TAIL"]
>;
/** Captures the content of a quoted property syntax descriptor. */
const QUOTED_PROPERTY_SYNTAX: RegExp = /^(['"])(?<value>[\s\S]*)\1$/u;
/** Matches a prose separator at the start of a description. */
const DESCRIPTION_MARKER: RegExp = /^(?:—|-)(?=\s|$)\s*/u;
/** Matches a CSS attribute selector at an argument start. */
const ATTRIBUTE: RegExp = new RegExp(`^(?:${CSSDOC_ATTRIBUTE_SELECTOR.source})`, "u");
/** Parses a description after a block-tag separator. */
const APPLY_BLOCK_TAG_DESCRIPTION = /^(?:—|-)\s(?<description>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar.APPLY_BLOCK_TAG_DESCRIPTION"]
>;
/** Parses a named element profile and its required value. */
const ELEMENT = /^(?<name>[\w-]+)\s*:(?<value>[\s\S]+)$/u as NamedRegExp<
  LocalCaptureNames["grammar.ELEMENT"]
>;
/** Reuses the custom-function prefix grammar. */
const FUNCTION_NAME: typeof CSSDOC_CUSTOM_FUNCTION_PREFIX = CSSDOC_CUSTOM_FUNCTION_PREFIX;
/** Parses one or more member names and their restriction marker. */
const MEMBER =
  /^(?<name>[\w-]+(?:\s*,\s*[\w-]+)*)(?:\s+(?<restricted>\{@restricted\}))?\s*$/u as NamedRegExp<
    LocalCaptureNames["grammar.MEMBER"]
  >;
/** Recognizes Markdown structures that require preserved line breaks. */
const MARKDOWN_STRUCTURE: RegExp = /^[>\-*+]\s|(?<!\d)\d+\.\s|^#{1,6}\s/;
/** Splits a part selector from a possible trailing alias. */
const SPLIT_PART_ARG_ALIAS = /^(?<selector>[\s\S]*\S)\s+(?<alias>[\w-]+)$/u as NamedRegExp<
  LocalCaptureNames["grammar.SPLIT_PART_ARG_ALIAS"]
>;
/** Detects a selector ending in a combinator. */
const TRAILING_COMBINATOR: RegExp = /[>~+]\s*$/u;
/** Parses a modifier alias followed by its description. */
const SPLIT_MODIFIER_ARG_ALIAS =
  /^(?<alias>[\w-]+)\s+(?:—|-)\s(?<description>[\s\S]*)$/u as NamedRegExp<
    LocalCaptureNames["grammar.SPLIT_MODIFIER_ARG_ALIAS"]
  >;
/** Detects selector punctuation before structure CSS. */
const SELECTOR_START: RegExp = /^\s*[.#:[*&>+~]/u;
/** Reuses the annotation-row marker grammar. */
const MARKER: typeof CSSDOC_ANNOTATION_MARKER = CSSDOC_ANNOTATION_MARKER;
/** Validates a bare structure reference. */
const STRUCTURE_REF: RegExp = /^[A-Za-z][\w\-]*(?:\.[\w-]+)*$/u;
/** Parses a profile introduced by a colon. */
const STRUCTURE_REF_PROFILE = /^:\s*(?<profile>[\w-]+)$/u as NamedRegExp<
  LocalCaptureNames["grammar.STRUCTURE_REF_PROFILE"]
>;
/** Parses a typed structure reference and optional profile. */
const STRUCTURE_REF_TYPED =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::(?<profile>[\w-]+))?$/u as NamedRegExp<
    LocalCaptureNames["grammar.STRUCTURE_REF_TYPED"]
  >;
/** Parses a custom-media structure profile. */
const STRUCTURE_REF_CUSTOM_MEDIA = /^\(\s*(?<profile>--[\w-]+)\s*\)$/u as NamedRegExp<
  LocalCaptureNames["grammar.STRUCTURE_REF_CUSTOM_MEDIA"]
>;
/** Parses a typed structure reference with a custom-media profile. */
const STRUCTURE_REF_TYPED_CUSTOM_MEDIA =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)$/u as NamedRegExp<
    LocalCaptureNames["grammar.STRUCTURE_REF_TYPED_CUSTOM_MEDIA"]
  >;
/** Parses a structure member name and optional metadata. */
const STRUCTURE_MEMBER =
  /^(?<name>[\w-]+)(?::(?<profile>[\w-]+))?(?:\s+(?<restricted>restricted))?$/u as NamedRegExp<
    LocalCaptureNames["grammar.STRUCTURE_MEMBER"]
  >;
/** Parses the typed form of a structure record reference. */
const TYPED =
  /^(?:component|name|utility|declaration)\s+(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::[\w-]+)?(?:\s+restricted)?$/u as NamedRegExp<
    LocalCaptureNames["grammar.TYPED"]
  >;
/** Parses the shorthand form of a structure record reference. */
const SHORTHAND =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::[\w-]+)?(?:\s+restricted)?$/u as NamedRegExp<
    LocalCaptureNames["grammar.SHORTHAND"]
  >;
/** Matches the co-location selector marker. */
const COLOC = /:is\((?<selector>[^,)]+)\)/u as NamedRegExp<LocalCaptureNames["grammar.COLOC"]>;

/** Parses a named annotation row and its description. */
const ANNOTATION_ROW =
  /^(?<name>[\w.-]+)(?![\w.-])(?:\s*[-—])?(?<description>[\s\S]*)$/u as NamedRegExp<
    LocalCaptureNames["grammar.ANNOTATION_ROW"]
  >;
/** Parses a numbered reference row and its description. */
const NUMERIC_REF_ROW = /^(?<number>\d+)(?:\.|\s|$)(?<description>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar.NUMERIC_REF_ROW"]
>;
/** Parses a named reference row and its description. */
const NAMED_REF_ROW =
  /^(?<name>[A-Za-z][\w.-]*)(?![\w.-])(?:\s*[-—])?(?<description>[\s\S]*)$/u as NamedRegExp<
    LocalCaptureNames["grammar.NAMED_REF_ROW"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches separators before a numbered reference description. */
const NUMERIC_REF_PREFIX: RegExp = /^[.\s\-—]+/u;
/** Matches separators before a named reference description. */
const NAMED_REF_PREFIX: RegExp = /^[\s\-—]+/u;
/** Recognizes an all-numeric reference identifier. */
const NUMERIC_REF_ID: RegExp = /^\d+$/u;

/** One parsed annotation legend row from an `@annotations` block. */
interface DocAnnotation {
  ref: number;
  text: string;
}

/** Record-level object-model decorators authored on the record doc comment. */
interface DocDecorators {
  preventExtensions: boolean;
  sealed: boolean;
  frozen: boolean;
  isReadonly: boolean;
}

/**
 * The record-opening tags and the {@link CssRecordKind} each selects, as the default boundary map.
 * `@name` is an alias for `@component`. A {@link CssDocConfiguration} may add more record tags.
 */
export const RECORD_TAGS: Record<string, CssRecordKind> = {
  component: "component",
  name: "component",
  utility: "utility",
  declaration: "declaration",
};

/** A custom property documented by a `@cssproperty` tag. */
export interface DocCssProperty {
  /** Custom-property name, including its `--` prefix. */
  name: string;
  /** Authored syntax descriptor, when supplied. */
  syntax?: string;
  /** Authored inheritance descriptor, when supplied. */
  inherits?: boolean;
  /** Authored initial-value descriptor, when supplied. */
  initialValue?: string;
  /** Legacy authored documentation default, when supplied. */
  defaultValue?: string;
  /** Authored descriptive prose, when supplied. */
  description?: string;
}

/** The prose a `@modifier` tag contributes: a description and/or an inline deprecation replacement note. */
export interface DocModifier {
  /** Authored descriptive prose, when supplied. */
  description?: string;
  /** Whether relationship metadata came from a structured header. */
  headerMetadata?: boolean;
  /** Set when the modifier carries a bare `@deprecated` (no note and no canonical link). */
  deprecatedFlag?: boolean;
  /** Free-text replacement guidance from an inline `deprecated` tag on the modifier line. */
  deprecated?: string;
  /**
   * The canonical modifier this one deprecates, from a `{@link -canonical}` in the deprecation note
   * (e.g. `@deprecated {@link -color-danger}`). Stored without its leading dot, matching the AST-derived
   * `deprecated.canonical`, so an authored alias and a generated one resolve to the same reference.
   */
  deprecatedCanonical?: string;
  /** Free-text alias guidance from an inline `@alias` tag on the modifier line. */
  alias?: string;
  /** The canonical modifier this alias maps to, from `@alias {@link -canonical}` or `@alias -canonical`. */
  aliasCanonical?: string;
  /** Set from an inline `@interaction` marker — a JS-toggled class with no CSS of its own. */
  interaction?: boolean;
  /** Set from an inline `@global` marker — this modifier applies to any record (not just its parent). */
  global?: boolean;
  /** Set from an inline `@affects <component>.<target>` marker — a descendant record this modifier changes the rendering of. */
  affects?: Array<{
    /** Name of the affected record. */
    component: string;
    /** Name of the affected part, pseudo-element, or state. */
    target: string;
    /** Optional authored explanation of the effect. */
    description?: string;
  }>;
}

/** An authored conditional-support tag (`@container`/`@supports`/`@media`/`@responsive`). */
export interface DocCondition {
  /** Condition kind; responsive tags are represented as media conditions. */
  type: "container" | "supports" | "media";
  /** The authored condition query. */
  query: string;
  /** Authored descriptive prose, when supplied. */
  description?: string;
}

/** An authored description of one CSS scope surface. */
export interface DocScope {
  /** The authored CSS scope prelude, or an empty string to resolve a unique occurrence. */
  prelude: string;
  /** Authored descriptive prose, when supplied. */
  description?: string;
}

/** The structured content extracted from one doc-comment block. */
export interface ParsedDoc {
  /** Authored tag blocks and their UTF-16 ranges, including unknown and disabled tags. */
  blocks: readonly DocCommentBlock[];
  /** Record name supplied by `@extends`, when authored. */
  extends?: string;
  /** Framing-free prose and source ranges; lite always uses plain interpretation. */
  prose: readonly DocCommentProse[];
  /** A record-opening tag's canonical name. Marks a record boundary. */
  component?: string;
  /** The record kind chosen by the opening tag. */
  kind?: CssRecordKind;
  /** `@selector` — an explicit base CSS selector (any valid simple selector; otherwise inferred from the CSS). */
  className?: string;
  /**
   * The full, untruncated `@selector` text as authored, before {@link className} truncates it to its
   * leading token (e.g. `.pfx-list > li` stays whole here even though `className` becomes `.pfx-list`).
   * Lets callers detect when an authored `@selector` names a descendant compound rather than a plain
   * base selector, without changing what `className` resolves to elsewhere.
   */
  fullSelector?: string;
  /** `@summary` — one-line intro. */
  summary?: string;
  /** `@remarks` — extended prose. */
  remarks?: string;
  /** `@privateRemarks` — internal-only prose. */
  privateRemarks?: string;
  /** `@since` — version introduced. */
  since?: string;
  /** `@group`/`@category` — a documentation group. */
  group?: string;
  /** `@a11y`/`@accessibility` — accessibility guidance. */
  accessibility?: string;
  /** Release maturity from `@stage`. */
  releaseStage?: CssReleaseStage;
  /** Audience visibility from `@visibility`. */
  visibility?: CssVisibility;
  /** `@modifier` prose, keyed by the derived modifier name (e.g. `-color-secondary`, `data-variant="ghost"`). */
  modifiers: Map<string, DocModifier>;
  /**
   * The original CSS selector for each `@modifier`, keyed by the derived name.
   * Set only for non-class modifiers (attribute, ID, `:host`). Class modifiers omit the entry.
   */
  modifierSelectors: Map<string, string>;
  /** `@part` descriptions, keyed by the derived part name (e.g. `item`, `data-layout`). */
  parts: Map<string, string>;
  /**
   * The original CSS selector for each `@part`, keyed by the derived name.
   * Set only for non-class parts (attribute, ID, `:host`). Class parts omit the entry;
   * callers reconstruct the selector as `.${name}` when absent.
   */
  partSelectors: Map<string, string>;
  /** Named `@token` descriptions, keyed by custom-property name (e.g. `--color-primary`). */
  tokens: Map<string, string>;
  /** General prose from unqualified `@token` tags, in author order. */
  tokenProse: string[];
  /** `@csspart` descriptions (shadow-DOM `::part()`), keyed by the bare part name (e.g. `header`). */
  cssParts: Map<string, string>;
  /** `@pseudo` descriptions (native pseudo-elements), keyed by the bare name (e.g. `before`). */
  pseudoElements: Map<string, string>;
  /** `@wrapper` descriptions, keyed by the derived selector name (e.g. `badge-wrapper`, `data-slot`). */
  wrappers: Map<string, string>;
  /**
   * The original CSS selector for each `@wrapper`, keyed by the derived name.
   * Set only for non-class wrappers (attribute, ID, `:host`). Class wrappers omit the entry.
   */
  wrapperSelectors: Map<string, string>;
  /** `@todo` notes (internal development notes). */
  todos: string[];
  /** `@cssproperty` declarations. */
  cssProperties: DocCssProperty[];
  /** `@cssstate` descriptions, keyed by state name. */
  cssStates: Map<string, string>;
  /** `@slot` descriptions, keyed by slot name (empty string for the default slot). */
  slots: Map<string, string>;
  /** Raw `@element` declarations keyed by profile (`""` for default), in author order. */
  elements: Map<string, string[]>;
  /** `@function` descriptions, keyed by function name (e.g. `--negate`). */
  functions: Map<string, string>;
  /** `@keyframes`/`@animation` descriptions, keyed by animation name. */
  animations: Map<string, string>;
  /** `@layer` descriptions, keyed by layer name. */
  layers: Map<string, string>;
  /** `@container`/`@supports`/`@media`/`@responsive` authored conditions. */
  conditions: DocCondition[];
  /** `@scope` descriptions, matched against AST-derived CSS scopes during model assembly. */
  scopes: DocScope[];
  /** `@example` blocks. */
  examples: string[];
  /** Example labels keyed by zero-based index into {@link examples}. */
  exampleLabels?: Record<number, readonly string[]>;
  /** Private examples, keyed by zero-based index into {@link examples}. */
  privateExamples?: number[];
  /** Source ranges of 1.0 example bodies, keyed by example index and relative to the input comment. */
  exampleSpans?: Record<
    number,
    {
      /** Inclusive UTF-16 offset of the example body in the input comment. */
      start: number;
      /** Exclusive UTF-16 offset of the example body in the input comment. */
      end: number;
    }
  >;
  /** `@structure` — the nested-CSS body, parsed into a selector tree by {@link parseStructure}. */
  structure?: StructureNode[];
  /** Alternative DOM shapes from top-level `@variant` blocks in `@structure`, when authored. */
  structureVariants?: StructureVariant[];
  /** An optional prose description leading the `@structure` body. */
  structureDescription?: string;
  /** The `<replacement>` argument from a `@deprecated` tag. */
  deprecated?: string;
  /** `@see <ref>` entries. */
  see: string[];
  /** `@usage` prose — how to include the stylesheet / use the component. */
  usage?: string;
  /** Parsed `@annotations` legend rows, keyed by numeric reference index. */
  annotations: Map<number, string>;
  /** Parsed `@ref` values in author order. */
  refs: number[];
  /** Named annotation definitions from `@annotation`. */
  namedAnnotations: Map<
    string,
    {
      /** Authored annotation prose. */
      text: string;
      /** Whether the annotation carries a private marker. */
      private?: boolean;
    }
  >;
  /** Named or structured annotation references from `@ref`. */
  namedRefs: Array<{
    /** Numeric or named annotation identifier. */
    ref: number | string;
    /** Authored annotation prose, when supplied with the reference. */
    text?: string;
    /** Whether the reference carries a private marker. */
    private?: boolean;
    /** Record-level attachment of the annotation reference. */
    attachment: "record";
  }>;
  /** Identifiers of annotations or references marked private in the doc comment. */
  privateAnnotationIds: Set<string | number>;
  /** Record-level object-model decorators. */
  decorators: DocDecorators;
  /** `@compat` browser-support / feature-compatibility notes. */
  compat: string[];
  /** `@related` component cross-references. */
  related: CssRelated[];
  /** `@memberOf <component> {@restricted}`, when authored. */
  memberOf?: {
    /** Name of the containing record. */
    component: string;
    /** Whether the relationship is restricted to that parent. */
    private: boolean;
  };
  /** Repeatable `@member` declarations on the parent record. */
  memberEntries: Array<{
    /** Name of the member record. */
    name: string;
    /** Whether the member is private. */
    private: boolean;
  }>;
  /** Set by a record-level `@global` tag — modifiers of this record apply to other records. */
  global?: boolean;
  /** Content of registered custom (block) tags, keyed by tag name without its `@`. */
  customBlocks: Map<string, string[]>;
}

/** Normalize the selector prefixes common to part and modifier keys. */
function simpleSelectorName(sel: string): string | undefined {
  if (sel.startsWith(DOT_CHAR)) return sel.slice(1);
  if (sel.startsWith(POUND_CHAR)) return sel.slice(1);
  if (sel.startsWith(":host")) return "host";
  return undefined;
}

/**
 * Derive a short human-readable name from any CSS simple selector — the key used to store and look up
 * `@part`, `@wrapper`, and similar tags keyed by element identity rather than full modifier expression.
 */
export function deriveSelectorName(sel: string): string {
  const simple = simpleSelectorName(sel);
  if (simple !== undefined) return simple;

  const attrKey = SELECTOR_ATTR_KEY.exec(sel)?.groups.name;
  if (attrKey) return attrKey;

  return sel.replace(LEADING_NON_WORD, "") || sel;
}

/**
 * Derive the modifier key from a CSS selector token — the form that matches AST-extracted modifier names.
 * Class and bare names strip the leading dot; attribute selectors strip outer brackets (inner content
 * is the convention-normalized form); IDs and `:host` strip their prefix.
 */
function deriveModifierKey(sel: string): string {
  const simple = simpleSelectorName(sel);
  if (simple !== undefined) return simple;
  if (sel.startsWith(BRACKET_OPEN_CHAR) && sel.endsWith(BRACKET_CLOSE_CHAR)) {
    return sel.slice(1, -1);
  }
  return sel;
}

/** Returns a required capture or fails when it is absent. */
function requiredCapture(value: string | undefined): string {
  if (value === undefined) throw new Error("Required doc-grammar capture did not participate");
  return value;
}

/** Split a tag's argument into `head` (a selector/name/token) and `description` on ` — ` or ` - `. */
function splitDesc(rest: string): { head: string; description?: string } {
  const m = DESCRIPTION.exec(rest);
  if (m) {
    return {
      head: requiredCapture(m.groups.name),
      description: normalizeMultilineDescription(requiredCapture(m.groups.description)),
    };
  }
  return { head: rest.trim() || rest };
}

/** Split a CSS subject from prose using the shared top-level tag-line divider. */
function splitQuery(rest: string): { query: string; description?: string } {
  const lineEnd = rest.search(FIRST_LINE_END);
  const header = analyzeDocCommentHeader(rest.slice(0, lineEnd < 0 ? undefined : lineEnd), 0);
  if (header) {
    return {
      query: rest.slice(0, header.dividerStart).trim(),
      description: normalizeMultilineDescription(rest.slice(header.proseStart)),
    };
  }
  return { query: rest.trim() };
}

/** Strip the comment framing (`/**`, `*\/`, and leading ` * `) from a raw block-comment body. */
export function stripCommentFraming(raw: string): string {
  return frameCommentLines(raw, "framed")
    .map((line) => line.text + line.ending)
    .join("")
    .trim();
}

/** Splits comment text on supported line endings. */
function splitCommentLines(raw: string): string[] {
  return raw.split(LINE_ENDING);
}

/** Removes selector framing from a canonical reference. */
function normalizeCanonical(value: string): string {
  return value.replace(LEADING_DOT, "").replace(LEADING_BRACKET, "").replace(TRAILING_BRACKET, "");
}

/**
 * Parse a modifier replacement reference and its accompanying prose.
 *
 * @param raw - The annotation body.
 * @param allowBareCanonical - Whether a bare reference can stand in for an inline link.
 * @returns The normalized reference and optional note.
 */
export function parseCanonicalAndNote(
  raw: string,
  allowBareCanonical: boolean,
): {
  /** Reference without its class or attribute selector framing. */
  canonical?: string;
  /** Prose remaining after the reference. */
  note?: string;
} {
  const trimmed = raw.trim();

  const link = LINK.exec(trimmed);
  if (link) {
    const canonical = normalizeCanonical(requiredCapture(link.groups.reference));

    const note = trimmed.replace(LINK_TEXT, "").trim() || undefined;
    return { canonical, note };
  }
  if (allowBareCanonical) {
    const bare = BARE.exec(trimmed);
    if (bare) {
      const canonical = normalizeCanonical(requiredCapture(bare.groups.reference));
      const note = requiredCapture(bare.groups.note).trim() || undefined;
      return { canonical, note };
    }
  }
  return { note: trimmed || undefined };
}

/** A deprecated modifier may link to the modifier that replaces it. */
function parseDeprecatedModifier(description: string): DocModifier | undefined {
  const dep = DEPRECATED.exec(description);
  if (!dep) return undefined;
  const parsed = parseCanonicalAndNote(requiredCapture(dep.groups.note), false);
  if (!parsed.note && !parsed.canonical) return { deprecatedFlag: true };
  return { deprecated: parsed.note, deprecatedCanonical: parsed.canonical };
}

/** An alias keeps both the authored and canonical modifier names valid. */
function parseAliasModifier(description: string): DocModifier | undefined {
  const alias = ALIAS.exec(description);
  if (!alias) return undefined;
  const parsed = parseCanonicalAndNote(requiredCapture(alias.groups.note), true);
  return { alias: parsed.note, aliasCanonical: parsed.canonical };
}

/** Parse a flag marker while preserving its note and marker-specific behavior. */
function parseFlagModifier(
  description: string,
  pattern: { exec: (input: string) => { groups: { note: string | undefined } } | null },
  flag: "interaction" | "global",
): DocModifier | undefined {
  const match = pattern.exec(description);
  if (!match) return undefined;
  const details = { description: requiredCapture(match.groups.note).trim() || undefined };
  return flag === "interaction" ? { ...details, interaction: true } : { ...details, global: true };
}

/** An affects marker can point readers to the descendant record changed by a modifier. */
function parseAffectsModifier(description: string): DocModifier | undefined {
  const aff = AFFECTS_TAG.exec(description);
  if (!aff) return undefined;
  const rest = requiredCapture(aff.groups.note).trim();
  const target = AFFECTS.exec(rest);
  if (!target) return { description: rest || undefined };
  return {
    affects: [
      {
        component: requiredCapture(target.groups.component),
        target: requiredCapture(target.groups.modifier),
        description: target.groups.description?.trim() || undefined,
      },
    ],
  };
}

/** Parse the inner body of a `@modifier` line's argument into a {@link DocModifier}. */
function parseModifierBody(description: string | undefined): DocModifier {
  if (description === undefined) return { description: "" };
  return (
    parseDeprecatedModifier(description) ??
    parseAliasModifier(description) ??
    parseFlagModifier(description, INTERACTION, "interaction") ??
    parseFlagModifier(description, GLOBAL, "global") ??
    parseAffectsModifier(description) ?? { description }
  );
}

/** Recognizes standalone modifier metadata after a selector. */
function isModifierMetadata(
  tag: ReturnType<typeof scanInlineMetadata>[number],
  tail: string,
): boolean {
  return (
    tag.closed &&
    ["interaction", "global", "deprecated", "replacement", "alias"].includes(tag.tag) &&
    (tag.start === 0 || WHITESPACE.test(tail[tag.start - 1])) &&
    (tag.end === tail.length || WHITESPACE.test(tail[tag.end]))
  );
}

/** Converts validated modifier header values to model fields. */
function modifierMetadata(values: ReadonlyMap<string, string>): DocModifier {
  const deprecated = values.get("deprecated") === "";
  const replacement = values.get("replacement");
  const alias = values.get("alias");
  return {
    ...(values.get("interaction") === "" ? { interaction: true } : {}),
    ...(values.get("global") === "" ? { global: true } : {}),
    ...(deprecated ? { deprecatedFlag: true } : {}),
    ...(deprecated && replacement ? { deprecatedCanonical: normalizeCanonical(replacement) } : {}),
    ...(alias ? { aliasCanonical: normalizeCanonical(alias) } : {}),
  };
}

/** Reads modifier metadata only after the CSS subject and before the prose divider. */
function modifierHeader(
  rest: string,
  configuration: CssDocConfiguration,
): { text: string; metadata: DocModifier; hasMetadata: boolean } {
  const selector = SELECTOR.exec(rest)?.[0];
  if (!selector) return { text: rest, metadata: {}, hasMetadata: false };
  const firstLineEnd = rest.search(FIRST_LINE_END);
  const firstLine = rest.slice(0, firstLineEnd < 0 ? undefined : firstLineEnd);
  const headerEnd = analyzeDocCommentHeader(firstLine, 0)?.dividerStart ?? firstLine.length;
  const tail = firstLine.slice(selector.length, headerEnd);
  const tags = scanInlineMetadata(tail, configuration).filter((tag) =>
    isModifierMetadata(tag, tail),
  );
  const values = new Map<string, string>();
  for (const tag of tags) {
    if (!values.has(tag.tag)) values.set(tag.tag, tail.slice(tag.nameEnd, tag.end - 1).trim());
  }
  let text = rest;
  for (const tag of tags.toReversed()) {
    text = `${text.slice(0, selector.length + tag.start)}${text.slice(selector.length + tag.end)}`;
  }
  return { text, metadata: modifierMetadata(values), hasMetadata: tags.length > 0 };
}

/**
 * Parse a doc-comment's inner text or a complete block into a {@link ParsedDoc}. The `configuration`
 * decides which tags are active and which custom tags to capture. Unknown and unsupported tags
 * remain in {@link ParsedDoc.blocks} but don't populate the interpreted fields.
 *
 * @param raw - A complete doc comment or unframed text without leading comment markers.
 * @param configuration - The active tag configuration (defaults to the full standard vocabulary).
 * @param parse - An optional CSS parser used to build structure trees.
 * @returns The structured tags.
 */
export function parsePlainDocComment(
  raw: string,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
  parse?: CssParse,
): ParsedDoc {
  const blocks = collectDocCommentBlocks(raw, configuration);
  const doc = createParsedDoc(raw, blocks, configuration);
  const ownership: ProseOwnership = {};
  const context: DocBlockContext = { raw, blocks, doc, ownership, configuration, parse };
  let privateRecord = false;
  for (const [blockIndex, block] of blocks.entries()) {
    const tag = supportedBlockTag(block, configuration);
    if (!tag) continue;
    privateRecord = applySupportedDocBlock(context, blockIndex, block, tag) || privateRecord;
  }
  if (ownership.summary) ownership.summary.field = "summary";
  if (ownership.remarks) ownership.remarks.field = "remarks";
  if (ownership.usage) ownership.usage.field = "usage";
  if (privateRecord) doc.visibility = "internal";
  inferParentMembership(doc);
  return doc;
}

/** Infers immediate parent membership from a dotted component name. */
function inferParentMembership(doc: ParsedDoc): void {
  // A dotted component name (`menu.item`) implies membership in its immediate parent (`menu`), unless
  // an explicit @memberOf already said otherwise.
  if (!doc.memberOf && doc.component?.includes(".")) {
    const dot = doc.component.lastIndexOf(".");
    doc.memberOf = { component: doc.component.slice(0, dot), private: false };
  }
}

/** Stores a recognized tag header and its configuration definition. */
interface SupportedBlockTag {
  tagName: string;
  text: string;
  rest: string;
  definition: CssDocTagDefinition;
}

/** Tracks the source occurrence that owns each effective prose field. */
interface ProseOwnership {
  summary?: DocCommentProse | undefined;
  remarks?: DocCommentProse | undefined;
  usage?: DocCommentProse | undefined;
}

/** Carries the state needed to apply one parsed doc block. */
interface DocBlockContext {
  raw: string;
  blocks: DocCommentBlock[];
  doc: ParsedDoc;
  ownership: ProseOwnership;
  configuration: CssDocConfiguration;
  parse?: CssParse;
}

/** Applies a supported tag and reports whether it marks a private record. */
function applySupportedDocBlock(
  context: DocBlockContext,
  blockIndex: number,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
): boolean {
  const { doc, raw, blocks, ownership, configuration, parse } = context;
  const { definition, rest } = tag;
  const next = blocks[blockIndex + 1]?.start ?? raw.length;
  const body = doc.prose.find(
    (prose) => prose.span.start >= block.start && prose.span.start < next,
  );
  if (definition.syntaxKind === "record") {
    doc.component = rest.split(WHITESPACE)[0];
    doc.kind = definition.recordKind;
    if (body) {
      doc.summary = body.text;
      ownership.summary = body;
    }
    return isPrivateRecordBlock(block);
  }
  if (definition.syntaxKind === "inline") return false;
  if (definition.canonicalName === "summary" && ownership.summary) return false;
  if (definition.canonicalName === "example") {
    applyExampleBlock(doc, block, tag, raw);
    return false;
  }
  applyProseBlock(doc, block, tag, body, ownership, parse, configuration);
  return false;
}

/** Initializes the parsed-document model and its collections. */
function createParsedDoc(
  raw: string,
  blocks: DocCommentBlock[],
  configuration: CssDocConfiguration,
): ParsedDoc {
  return {
    blocks,
    prose: collectProse(raw, blocks, configuration),
    modifiers: new Map(),
    modifierSelectors: new Map(),
    parts: new Map(),
    partSelectors: new Map(),
    tokens: new Map(),
    tokenProse: [],
    cssParts: new Map(),
    pseudoElements: new Map(),
    wrappers: new Map(),
    wrapperSelectors: new Map(),
    todos: [],
    cssProperties: [],
    cssStates: new Map(),
    slots: new Map(),
    elements: new Map(),
    functions: new Map(),
    animations: new Map(),
    layers: new Map(),
    conditions: [],
    scopes: [],
    examples: [],
    see: [],
    annotations: new Map(),
    refs: [],
    namedAnnotations: new Map(),
    namedRefs: [],
    privateAnnotationIds: new Set(),
    decorators: {
      preventExtensions: false,
      sealed: false,
      frozen: false,
      isReadonly: false,
    },
    compat: [],
    related: [],
    extends: undefined,
    memberEntries: [],
    customBlocks: new Map(),
  };
}

/** Parses a block header and checks whether its tag is enabled. */
function supportedBlockTag(
  block: DocCommentBlock,
  configuration: CssDocConfiguration,
): SupportedBlockTag | undefined {
  const match = BLOCK_HEADER.exec(block.text);
  if (!match) return undefined;
  const { tag: tagName, text } = match.groups;
  if (tagName === undefined || text === undefined) {
    throw new Error("Doc block header is missing its tag or text capture");
  }
  const definition = configuration.tryGetTagDefinition(tagName);
  if (!definition || !configuration.isTagSupported(definition)) return undefined;
  return { tagName, text, rest: text.trim(), definition };
}

/** One descriptor value and source range from a property header. */
interface ParsedPropertyMetadata {
  tag: "syntax" | "inherits" | "initial";
  value: string;
  start: number;
  end: number;
}

/** Extracts a property descriptor value from a scanned inline metadata tag. */
function parsedPropertyMetadata(
  tag: ReturnType<typeof scanInlineMetadata>[number],
  header: string,
): ParsedPropertyMetadata | undefined {
  if (tag.tag !== "syntax" && tag.tag !== "inherits" && tag.tag !== "initial") return undefined;
  const end = tag.end - (tag.closed ? 1 : 0);
  return {
    tag: tag.tag,
    value: header.slice(tag.nameEnd, end).trim(),
    start: tag.start,
    end: tag.end,
  };
}

/** Applies one parsed metadata value to the property descriptor accumulator. */
function applyPropertyMetadata(
  metadata: ParsedPropertyMetadata,
  values: { syntax?: string; inherits?: boolean; initialValue?: string },
): void {
  if (metadata.tag === "syntax" && metadata.value) {
    const quoted = QUOTED_PROPERTY_SYNTAX.exec(metadata.value);
    values.syntax = quoted?.groups?.value ?? metadata.value;
    return;
  }
  if (metadata.tag === "initial" && metadata.value) {
    values.initialValue = metadata.value;
    return;
  }
  if (metadata.tag !== "inherits") return;
  const value = metadata.value.toLowerCase();
  if (!value || value === "true") values.inherits = true;
  else if (value === "false") values.inherits = false;
}

/** Reads property descriptor metadata from a `@cssproperty` header. */
function cssPropertyMetadata(
  rest: string,
  configuration: CssDocConfiguration,
): { header: string; syntax?: string; inherits?: boolean; initialValue?: string } {
  const firstLineEnd = rest.search(FIRST_LINE_END);
  const header = rest.slice(0, firstLineEnd < 0 ? undefined : firstLineEnd);
  const values: { syntax?: string; inherits?: boolean; initialValue?: string } = {};
  const ranges: Array<{ start: number; end: number }> = [];
  for (const tag of scanInlineMetadata(header, configuration)) {
    const metadata = parsedPropertyMetadata(tag, header);
    if (!metadata) continue;
    ranges.push({ start: metadata.start, end: metadata.end });
    applyPropertyMetadata(metadata, values);
  }
  let cleanHeader = header;
  for (const { start, end } of ranges.toReversed()) {
    cleanHeader = `${cleanHeader.slice(0, start)} ${cleanHeader.slice(end)}`;
  }
  const bodyStart = firstLineEnd < 0 ? rest.length : firstLineEnd;
  return { header: `${cleanHeader}${rest.slice(bodyStart)}`, ...values };
}

/** Detects a private marker in a record-tag header. */
function isPrivateRecordBlock(block: DocCommentBlock): boolean {
  const firstLineEnd = block.text.search(FIRST_LINE_END);
  const firstLine = block.text.slice(0, firstLineEnd < 0 ? undefined : firstLineEnd);
  const proseStart = block.header?.proseStart ?? docProseStart(firstLine);
  const header = firstLine.slice(0, proseStart);
  return scanInlineTags(header).some(
    (tag) =>
      tag.tag === "private" &&
      tag.closed &&
      tag.nameEnd === tag.end - 1 &&
      (header[tag.start - 1] === " " || header[tag.start - 1] === "\t") &&
      (tag.end === header.length || header[tag.end] === " " || header[tag.end] === "\t"),
  );
}

/** Associates parsed labels with the next example entry. */
function storeExampleLabels(doc: ParsedDoc, labels: string): void {
  (doc.exampleLabels ??= {})[doc.examples.length] = [
    ...new Set(labels.split(",").map((label) => label.trim())),
  ];
}

/** Stores an example body and its source span. */
function appendStructuredExample(
  doc: ParsedDoc,
  block: DocCommentBlock,
  raw: string,
  proseStart: number,
  firstLineLength: number,
  firstLineEnd: number,
): void {
  let bodyEnd = block.text.length;
  if (block.text.endsWith(CARRIAGE_RETURN_CHAR)) {
    const last = blockSourceRange(block, bodyEnd - 1, bodyEnd);
    if (raw[last.end] === LINE_FEED_CHAR) bodyEnd--;
  }
  let bodyStart = proseStart;
  if (bodyStart === firstLineLength && firstLineEnd >= 0 && bodyStart < bodyEnd) {
    const ending = FIRST_LINE_END.exec(block.text.slice(bodyStart));
    if (ending?.index === 0) bodyStart += Math.min(ending[0].length, bodyEnd - bodyStart);
  }
  (doc.exampleSpans ??= {})[doc.examples.length] = blockSourceRange(block, bodyStart, bodyEnd);
  doc.examples.push(
    block.text.slice(bodyStart, bodyEnd).replaceAll(ESCAPED_BACKTICK, BACKTICK_CHAR),
  );
}

/** Parses labels and privacy metadata from an example header. */
function parseExampleHeader(
  block: DocCommentBlock,
  tag: SupportedBlockTag,
): {
  firstLine: string;
  firstLineEnd: number;
  proseStart: number | undefined;
  header: string;
  hasStructuredHeader: boolean;
  labels?: string;
} {
  const firstLineEnd = block.text.search(FIRST_LINE_END);
  let firstLine = block.text.slice(0, firstLineEnd < 0 ? undefined : firstLineEnd);
  if (firstLineEnd >= 0 && firstLine.endsWith(CARRIAGE_RETURN_CHAR)) {
    firstLine = firstLine.slice(0, -1);
  }
  const proseStart = block.header?.proseStart ?? docProseStart(firstLine);
  const dividerEnd =
    proseStart === undefined ? undefined : proseStart - (firstLine[proseStart - 1] === " " ? 1 : 0);
  const header = firstLine.slice(
    tag.tagName.length + 1,
    dividerEnd === undefined ? undefined : dividerEnd - 1,
  );
  const parsedHeader = HEADER.exec(header);
  return {
    firstLine,
    firstLineEnd,
    proseStart,
    header,
    hasStructuredHeader: parsedHeader !== null,
    ...(parsedHeader?.groups?.labels ? { labels: parsedHeader.groups.labels } : {}),
  };
}

/** Parses and stores an example block and its metadata. */
function applyExampleBlock(
  doc: ParsedDoc,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
  raw: string,
): void {
  const parsed = parseExampleHeader(block, tag);
  if (PRIVATE.test(parsed.header)) (doc.privateExamples ??= []).push(doc.examples.length);
  if (parsed.proseStart !== undefined && parsed.hasStructuredHeader) {
    if (parsed.labels) storeExampleLabels(doc, parsed.labels);
    appendStructuredExample(
      doc,
      block,
      raw,
      parsed.proseStart,
      parsed.firstLine.length,
      parsed.firstLineEnd,
    );
    return;
  }
  appendLegacyExample(doc, tag);
}

/** Preserves an example that doesn't have a structured 1.0 header. */
function appendLegacyExample(doc: ParsedDoc, tag: SupportedBlockTag): void {
  doc.examples.push(tag.rest.replaceAll(ESCAPED_BACKTICK, BACKTICK_CHAR));
}

/** Applies a private prose block without exposing private fields. */
function applyPrivateProseBlock(
  doc: ParsedDoc,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
  body: DocCommentProse,
  ownership: ProseOwnership,
  parse: CssParse | undefined,
  configuration: CssDocConfiguration,
): void {
  const { canonicalName, tagNameWithoutAt } = tag.definition;
  if (canonicalName === "remarks" || canonicalName === "privateRemarks") return;
  if (canonicalName === "usage") ownership.usage = undefined;
  let safeRest = body.header
    .slice(tag.tagName.length + 1)
    .replace(PRIVATE, "")
    .trim();
  if (canonicalName === "annotation" || canonicalName === "ref") {
    const headerRest = body.header.slice(tag.tagName.length + 1).trim();
    safeRest = body.text ? `${headerRest} - ${body.text}` : headerRest;
  }
  if (canonicalName === "structure") {
    const lineEnd = block.text.search(FIRST_LINE_END);
    if (lineEnd >= 0) safeRest += block.text.slice(lineEnd);
  }
  applyBlockTag(doc, canonicalName, tagNameWithoutAt, safeRest, parse, configuration);
}

/** Routes prose blocks to ownership handling or tag parsing. */
function applyProseBlock(
  doc: ParsedDoc,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
  body: DocCommentProse | undefined,
  ownership: ProseOwnership,
  parse: CssParse | undefined,
  configuration: CssDocConfiguration,
): void {
  const { canonicalName, tagNameWithoutAt } = tag.definition;
  if (
    canonicalName === "remarks" &&
    body?.remarkKind !== undefined &&
    !configuration.isRemarkKindEnabled(body.remarkKind)
  ) {
    return;
  }
  if (body?.private && canonicalName !== "todo") {
    applyPrivateProseBlock(doc, block, tag, body, ownership, parse, configuration);
    return;
  }
  if (canonicalName === "remarks" || canonicalName === "usage") {
    ownership[canonicalName] = body;
    if (body) {
      doc[canonicalName] = body.text;
      return;
    }
  }
  applyBlockTag(doc, canonicalName, tagNameWithoutAt, tag.rest, parse, configuration);
}

/** Defines the handler signature for recognized block tags. */
type BlockTagHandler = (
  doc: ParsedDoc,
  rest: string,
  parse: CssParse | undefined,
  canonical: string,
  configuration: CssDocConfiguration,
) => void;

/** Handles member and memberOf block tags. */
const MEMBERSHIP_TAG: BlockTagHandler = (doc, rest, _parse, canonical) => {
  const m = MEMBER.exec(rest);
  if (!m) return;
  const names = requiredCapture(m.groups.name)
    .split(",")
    .map((name) => name.trim());
  const privateMarker = Boolean(m.groups.restricted);
  if (canonical === "memberOf") {
    applyMemberOf(doc, names, privateMarker);
  } else {
    for (const name of names) doc.memberEntries.push({ name, private: privateMarker });
  }
};

/** Stores a single parent relationship when the membership header is unambiguous. */
function applyMemberOf(doc: ParsedDoc, names: string[], privateMarker: boolean): void {
  const [component] = names;
  if (names.length !== 1 || component === undefined) return;
  doc.memberOf = { component, private: privateMarker };
}

/** Stores an authored custom-property description and its descriptors. */
function applyCssProperty(doc: ParsedDoc, rest: string, configuration: CssDocConfiguration): void {
  const propertyName = parseCssDocPropertyName(rest);
  if (!propertyName) return;
  const metadata = cssPropertyMetadata(rest, configuration);
  const propMatch = PROPERTY_TAIL.exec(metadata.header.slice(propertyName.authoredName.length));
  if (!propMatch) return;
  const authoredDescription = requiredCapture(propMatch.groups.description).trim();
  const description = DESCRIPTION_MARKER.test(authoredDescription)
    ? authoredDescription.replace(DESCRIPTION_MARKER, "").trim()
    : "";
  doc.cssProperties.push({
    name: propertyName.canonicalName,
    syntax: metadata.syntax ?? propMatch.groups.syntax,
    ...(metadata.inherits === undefined ? {} : { inherits: metadata.inherits }),
    ...(metadata.initialValue === undefined ? {} : { initialValue: metadata.initialValue }),
    description: description ? normalizeMultilineDescription(description) : undefined,
  });
}

/** Stores reference prose while preserving privacy and precedence. */
function storeReferenceDescription(
  doc: ParsedDoc,
  ref: string | number,
  text: string,
  privateMarker: boolean,
): void {
  if (typeof ref === "number") {
    if (!doc.annotations.has(ref)) doc.annotations.set(ref, text);
    return;
  }
  const existing = doc.namedAnnotations.get(ref);
  doc.namedAnnotations.set(ref, {
    text,
    ...(privateMarker || existing?.private ? { private: true } : {}),
  });
}

/** Parses and stores a named reference row. */
function applyNamedReference(doc: ParsedDoc, cleaned: string, privateMarker: boolean): void {
  const named = NAMED_REF_ROW.exec(cleaned);
  if (!named) return;
  const id = requiredCapture(named.groups.name);
  const ref = NUMERIC_REF_ID.test(id) ? Number(id) : id;
  const text =
    requiredCapture(named.groups.description).replace(NAMED_REF_PREFIX, "").trim() || undefined;
  doc.namedRefs.push({
    ref,
    ...(text ? { text } : {}),
    ...(privateMarker ? { private: true } : {}),
    attachment: "record",
  });
  if (privateMarker) doc.privateAnnotationIds.add(ref);
  if (text) storeReferenceDescription(doc, ref, text, privateMarker);
}

/** Parses and stores a numeric reference row. */
function applyNumericReference(doc: ParsedDoc, cleaned: string, privateMarker: boolean): boolean {
  const numeric = NUMERIC_REF_ROW.exec(cleaned);
  if (!numeric) return false;
  const ref = Number(requiredCapture(numeric.groups.number));
  if (privateMarker) doc.privateAnnotationIds.add(ref);
  doc.refs.push(ref);
  const text = requiredCapture(numeric.groups.description).replace(NUMERIC_REF_PREFIX, "").trim();
  if (text) {
    if (!doc.annotations.has(ref)) doc.annotations.set(ref, text);
    if (privateMarker) doc.privateAnnotationIds.add(ref);
  }
  return true;
}

/** Stores a part description and any non-default selector. */
function applyPartDescription(
  descriptions: Map<string, string>,
  selectors: Map<string, string>,
  rest: string,
): void {
  const { name, selector, description } = splitPartArg(rest);
  descriptions.set(name, description ?? "");
  if (selector !== `${DOT_CHAR}${name}`) selectors.set(name, selector);
}

/** Stores a description under a normalized CSS part, pseudo-element, or slot name. */
function applyNamedDescription(
  descriptions: Map<string, string>,
  rest: string,
  prefix: RegExp,
): void {
  const { head, description } = splitDesc(rest);
  descriptions.set(head.replace(prefix, ""), description ?? "");
}

/** Reads the first profile value, distinguishing an invalid value from an absent profile. */
function elementProfile(
  query: string,
  metadata: ReturnType<typeof scanInlineMetadata>[number] | undefined,
): string | undefined | null {
  if (!metadata) return undefined;
  if (!metadata.closed) return null;
  const value = query.slice(metadata.nameEnd, metadata.end - 1).trim();
  return value && CSS_IDENTIFIER.exec(value)?.[0] === value ? value : null;
}

/** Parses the element selection and optional profile from its header. */
function elementHeader(
  rest: string,
  configuration: CssDocConfiguration,
): { profile: string; body: string } | undefined {
  const { query } = splitQuery(` ${rest}`);
  const tags = scanInlineMetadata(query, configuration).filter((tag) => tag.tag === "profile");
  const profile = elementProfile(query, tags.at(0));
  if (profile === null) return undefined;
  let clean = query;
  for (const tag of tags.toReversed()) {
    clean = `${clean.slice(0, tag.start)}${clean.slice(tag.end)}`;
  }
  const m = ELEMENT.exec(clean.trim());
  return {
    profile: profile ?? (m ? requiredCapture(m.groups.name) : ""),
    body: (m ? requiredCapture(m.groups.value) : clean).trim(),
  };
}

/** Maps supported block-tag names to model updates. */
const BLOCK_TAG_HANDLERS: Readonly<Record<string, BlockTagHandler>> = {
  selector: (doc, rest) => {
    // Match a full selector token: consecutive bracket groups, :host(-context(…)), or a plain \S+ token.

    doc.className = SELECTOR.exec(rest)?.[0] ?? "";
    doc.fullSelector = rest.trim();
  },
  summary: (doc, rest) => {
    doc.summary = rest.replaceAll(/\s+/gu, " ").trim();
  },
  stage: (doc, rest) => {
    doc.releaseStage = rest.trim();
  },
  visibility: (doc, rest) => {
    if (rest === "internal" || rest === "public") doc.visibility = rest;
  },
  remarks: (doc, rest) => {
    doc.remarks = normalizeMultilineDescription(rest);
  },
  privateRemarks: (doc, rest) => {
    doc.privateRemarks = normalizeMultilineDescription(rest);
  },
  todo: (doc, rest) => {
    const todo = rest.trim();
    if (todo) doc.todos.push(todo);
  },
  since: (doc, rest) => {
    doc.since = rest.trim();
  },
  group: (doc, rest) => {
    doc.group = rest.trim();
  },
  a11y: (doc, rest) => {
    doc.accessibility = rest.trim();
  },
  structure: (doc, rest, parse) => {
    const { description, css } = splitStructureBody(rest);
    const variants = parseStructureVariants(css, parse, doc.component);
    doc.structure = variants
      ? (variants[0]?.nodes ?? [])
      : parseStructure(css, parse, doc.component);
    if (variants) doc.structureVariants = variants;
    if (description) doc.structureDescription = description;
  },
  modifier: (doc, rest, _parse, _canonical, configuration) => {
    const header = modifierHeader(rest, configuration);
    const { name: mName, selector: mSel, description: mDesc } = splitModifierArg(header.text);
    const body = header.hasMetadata
      ? { description: mDesc, headerMetadata: true }
      : parseModifierBody(mDesc);
    doc.modifiers.set(mName, { ...body, ...header.metadata });
    // Store only when the selector is a genuine CSS token (not a bare modifier name) and non-trivially different from `.${name}`.

    if (mSel !== `${DOT_CHAR}${mName}` && SELECTOR_PREFIX.test(mSel)) {
      doc.modifierSelectors.set(mName, mSel);
    }
  },
  part: (doc, rest) => {
    applyPartDescription(doc.parts, doc.partSelectors, rest);
  },
  token: (doc, rest) => {
    // Keep a boundary before a leading divider after the block header has been trimmed.
    const { query: head, description } = splitQuery(` ${rest}`);
    if (!head.trim()) {
      if (description?.trim()) doc.tokenProse.push(description);
      return;
    }
    for (const authoredName of head.split(",").map((name) => name.trim())) {
      const existing = doc.tokens.get(authoredName);
      if (existing === undefined || !existing.trim()) {
        doc.tokens.set(authoredName, description ?? "");
      }
    }
  },
  csspart: (doc, rest) => {
    // A shadow-DOM `::part()` name — a bare identifier (tolerate a stray leading dot).
    applyNamedDescription(doc.cssParts, rest, LEADING_DOT);
  },
  pseudo: (doc, rest) => {
    // A native pseudo-element, named as `::before` or `before` (tolerate the leading `::`).
    applyNamedDescription(doc.pseudoElements, rest, LEADING_PSEUDO);
  },
  wrapper: (doc, rest) => {
    applyPartDescription(doc.wrappers, doc.wrapperSelectors, rest);
  },
  cssproperty: (doc, rest, _parse, _canonical, configuration) => {
    applyCssProperty(doc, rest, configuration);
  },
  defaultValue: (doc, rest) => {
    // Attaches to the most recent @cssproperty in the same comment.
    const last = doc.cssProperties.at(-1);
    if (last) last.defaultValue = rest.trim();
  },
  cssstate: (doc, rest) => {
    // A bracketed attribute expression (`[aria-sort="ascending"]`) needs bracket-aware splitting,
    // since its value may contain spaces; other forms (`:disabled`, a bare custom-state name) don't.
    if (rest.startsWith(BRACKET_OPEN_CHAR)) {
      const selMatch = ATTRIBUTE.exec(rest);
      const head = selMatch?.[0] ?? rest;

      const descMatch = APPLY_BLOCK_TAG_DESCRIPTION.exec(rest.slice(head.length).trim());
      doc.cssStates.set(
        head,
        descMatch
          ? normalizeMultilineDescription(requiredCapture(descMatch.groups.description))
          : "",
      );
      return;
    }
    const { head, description } = splitDesc(rest);
    doc.cssStates.set(head, description ?? "");
  },
  slot: (doc, rest) => {
    applyNamedDescription(doc.slots, rest, LEADING_DOT);
  },
  element: (doc, rest, _parse, _canonical, configuration) => {
    const header = elementHeader(rest, configuration);
    if (!header?.body) return;
    const { profile, body } = header;
    const existing = doc.elements.get(profile) ?? [];
    existing.push(body);
    doc.elements.set(profile, existing);
  },
  function: (doc, rest) => {
    const nameMatch = FUNCTION_NAME.exec(rest);
    const { description } = splitDesc(rest);
    if (nameMatch) doc.functions.set(requiredCapture(nameMatch.groups.name), description ?? "");
  },
  keyframes: (doc, rest) => {
    const { head, description } = splitDesc(rest);
    doc.animations.set(head, description ?? "");
  },
  layer: (doc, rest) => {
    const { head, description } = splitDesc(rest);
    doc.layers.set(head, description ?? "");
  },
  deprecated: (doc, rest) => {
    doc.deprecated = rest;
  },
  see: (doc, rest) => {
    doc.see.push(rest);
  },
  usage: (doc, rest) => {
    doc.usage = rest.trim();
  },
  annotations: (doc, rest) => {
    for (const row of parseAnnotationsBody(rest)) doc.annotations.set(row.ref, row.text);
  },
  annotation: (doc, rest) => {
    const privateMarker = rest.includes("{@private}");
    const cleaned = rest.replace("{@private}", "").trim();
    const match = ANNOTATION_ROW.exec(cleaned);
    if (match) {
      const id = requiredCapture(match.groups.name);
      const text = requiredCapture(match.groups.description).trim();
      doc.namedAnnotations.set(id, { text, ...(privateMarker ? { private: true } : {}) });
      if (privateMarker) doc.privateAnnotationIds.add(id);
    }
  },
  ref: (doc, rest) => {
    const privateMarker = rest.includes("{@private}");
    const cleaned = rest.replace("{@private}", "").trim();
    if (!applyNumericReference(doc, cleaned, privateMarker)) {
      applyNamedReference(doc, cleaned, privateMarker);
    }
  },
  readonly: (doc) => {
    doc.decorators.isReadonly = true;
  },
  global: (doc) => {
    doc.global = true;
  },
  preventExtensions: (doc) => {
    doc.decorators.preventExtensions = true;
  },
  sealed: (doc) => {
    doc.decorators.sealed = true;
  },
  frozen: (doc) => {
    doc.decorators.frozen = true;
  },
  compat: (doc, rest) => {
    doc.compat.push(rest.trim());
  },
  related: (doc, rest) => {
    const { head, description } = splitDesc(rest);

    doc.related.push({ name: head.replace(LEADING_DOT, ""), description });
  },
  extends: (doc, rest) => {
    const source = rest.trim();
    if (source) doc.extends = source;
  },
  memberOf: MEMBERSHIP_TAG,
  member: MEMBERSHIP_TAG,
};

/** Dispatches condition tags, standard handlers, and custom tags. */
function applyBlockTag(
  doc: ParsedDoc,
  canonical: string,
  tagName: string,
  rest: string,
  parse: CssParse | undefined,
  configuration: CssDocConfiguration,
): void {
  if (canonical === "scope") {
    const { query, description } = splitQuery(` ${rest}`);
    doc.scopes.push({ prelude: query, description });
    return;
  }
  if (canonical === "container" || canonical === "supports" || canonical === "media") {
    const { query, description } = splitQuery(rest);
    doc.conditions.push({ type: canonical, query, description });
    return;
  }
  if (Object.hasOwn(BLOCK_TAG_HANDLERS, canonical)) {
    BLOCK_TAG_HANDLERS[canonical](doc, rest, parse, canonical, configuration);
    return;
  }
  // A supported custom block tag: capture its content, keyed by tag name.
  const list = doc.customBlocks.get(tagName) ?? [];
  list.push(rest);
  doc.customBlocks.set(tagName, list);
}

/**
 * Whether a comment's text opens a record — i.e. carries a record tag. Uses the `configuration`'s
 * record tags when given, else the default {@link RECORD_TAGS}.
 *
 * @param commentText - A complete doc comment or unframed comment body.
 * @param configuration - The active configuration (optional).
 * @returns The record name, or `undefined`.
 */
export function recordNameOf(
  commentText: string,
  configuration?: CssDocConfiguration,
): string | undefined {
  const tagNames = configuration
    ? configuration.supportedTagDefinitions
        .filter((d) => d.syntaxKind === "record")
        .map((d) => d.tagNameWithoutAt)
    : Object.keys(RECORD_TAGS);
  if (tagNames.length === 0) return undefined;
  const RECORD_TAG: RegExp = new RegExp(
    String.raw`^${AT.source}(?:${tagNames.map((tag) => RegExp.escape(tag)).join("|")})\s+(\S+)`,
    "u",
  );
  for (const block of collectDocCommentBlocks(
    commentText,
    configuration ?? new CssDocConfiguration(),
  )) {
    const match = block.text.match(RECORD_TAG);
    if (match) return match[1];
  }
  return undefined;
}

/** Joins prose while preserving Markdown structure. */
function appendMarkdownDescriptionLine(
  result: string[],
  currentParagraph: string,
  line: string,
): string {
  if (line !== "" && !MARKDOWN_STRUCTURE.test(line)) {
    return currentParagraph ? `${currentParagraph} ${line}` : line;
  }
  if (currentParagraph) result.push(currentParagraph);
  result.push(line);
  return "";
}

/**
 * Peel an optional leading prose description off a `@structure` body. The nested CSS begins at the
 * first line that opens a rule (contains `{`); any prose before it is the description. If the body
 * begins with a selector — including a multi-line selector like `.a,\n.b {` — there is no description
 * and the whole body is CSS.
 *
 * @param raw - The `@structure` body (description and/or nested CSS).
 * @returns The split `description` (when present) and the `css` to parse.
 */
/**
 * Normalize multi-line tag descriptions by collapsing continuation-line whitespace into single spaces
 * when appropriate, while preserving intentional Markdown structure (like lists and paragraphs).
 *
 * When an author wraps a long description across multiple lines, indenting continuation lines for readability:
 * ```
 * @modifier -should-animate — @interaction Toggled by JS
 *   while the ring's growth animation runs.
 * ```
 * The leading/trailing whitespace from comment formatting is removed, leaving the words joined on one line.
 *
 * But when the description is structured (a list, a paragraph with intentional breaks), the author may
 * include multi-line content after the tag:
 * ```
 * @remarks
 * ✅ Use when:
 * - Building a full page
 * - Using the nav
 * ```
 * Those blank lines and line breaks should be preserved as Markdown structure.
 *
 * The heuristic: if a line *begins* with punctuation that starts a Markdown structure (like `-` for a list,
 * or `*` for bold/list), or if there's a blank line, preserve the line break. Otherwise, collapse into a space.
 *
 * @param text - The raw tag description (may contain newlines and variable indentation).
 * @returns The normalized description with collapsed continuation-line spacing but preserved Markdown structure.
 */
function normalizeMultilineDescription(text: string): string {
  const lines = splitCommentLines(text).map((l) => l.trim());

  // Look ahead: does this description contain Markdown structure?
  const hasMarkdownStructure = lines.some((line) => MARKDOWN_STRUCTURE.test(line));

  if (!hasMarkdownStructure) {
    // No Markdown structure — just join all lines with spaces, skipping blank lines.
    return lines.filter((l) => l !== "").join(" ");
  }

  // Markdown structure detected — preserve line breaks for lists, headers, etc.
  const result: string[] = [];
  let currentParagraph = "";

  for (const line of lines) {
    currentParagraph = appendMarkdownDescriptionLine(result, currentParagraph, line);
  }

  // Flush any remaining paragraph.
  if (currentParagraph) {
    result.push(currentParagraph);
  }

  return result.join("\n").trim();
}

/**
 * Parse a `@part` argument into its selector, derived name, and optional description.
 * Handles class (`.foo`), attribute (`[foo="bar"]`), ID (`#foo`), `:host`, `:host-context(…)`,
 * descendant chains (`A > B > C`), and an optional author alias. For chained selectors the
 * derived name comes from the final compound.
 *
 * @example `@part [data-layout="x"] container — Desc` → `{ selector: "[data-layout=\"x\"]", name: "container", description: "Desc" }`
 * @example `@part [data-layout="x"] — Desc`            → `{ selector: "[data-layout=\"x\"]", name: "data-layout", description: "Desc" }`
 * @example `@part .item — Desc`                         → `{ selector: ".item", name: "item", description: "Desc" }`
 * @example `@part A > B > C alias — Desc`               → `{ selector: "A > B > C", name: "alias", description: "Desc" }`
 * @example `@part A > B > C — Desc`                     → `{ selector: "A > B > C", name: "<derived from C>", description: "Desc" }`
 */
export function splitPartArg(rest: string): {
  /** Original selector, excluding an optional alias and description. */
  selector: string;
  /** Explicit alias or a name derived from the selector. */
  name: string;
  /** Description after the separator, when supplied. */
  description?: string;
} {
  // Split on the description separator to isolate selector+alias from description.

  const { query: selectorPlusAlias, description: parsedDescription } = splitQuery(rest);
  const description = parsedDescription || undefined;

  // Greedy-match the last bare [\w-]+ token as a potential alias. A CSS selector segment always
  // starts with . # [ : — if the candidate selector ends with a combinator (>, ~, +) the last
  // token is the next selector segment, not an alias.

  const aliasM = SPLIT_PART_ARG_ALIAS.exec(selectorPlusAlias);
  if (aliasM && TRAILING_COMBINATOR.exec(requiredCapture(aliasM.groups.selector)) === null) {
    return {
      selector: requiredCapture(aliasM.groups.selector).trim(),
      name: requiredCapture(aliasM.groups.alias),
      description,
    };
  }

  // No alias — derive the name from the final compound of the (possibly chained) selector.

  const finalSeg = finalSelectorCompound(selectorPlusAlias) || selectorPlusAlias;
  return { selector: selectorPlusAlias, name: deriveSelectorName(finalSeg), description };
}

/** Split a modifier tag argument into its selector, alias or derived name, and optional description. */
export function splitModifierArg(rest: string): {
  /** The selector portion of the modifier argument. */
  selector: string;
  /** Explicit alias or a name derived from the selector. */
  name: string;
  /** Description after the separator, when supplied. */
  description?: string;
} {
  // Grab the selector with the same bracket-aware regex as splitPartArg.

  const selMatch = SELECTOR.exec(rest);
  const selector = selMatch?.[0] ?? "";
  const after = rest.slice(selector.length).trim();

  // If `after` starts with a word (the alias) before the `—` separator, use it as the name.

  const aliasMatch = SPLIT_MODIFIER_ARG_ALIAS.exec(after);
  if (aliasMatch) {
    return {
      selector,
      name: requiredCapture(aliasMatch.groups.alias),
      description: normalizeMultilineDescription(requiredCapture(aliasMatch.groups.description)),
    };
  }

  const descMatch = APPLY_BLOCK_TAG_DESCRIPTION.exec(after);
  return {
    selector,
    name: deriveModifierKey(selector),
    description: descMatch
      ? normalizeMultilineDescription(requiredCapture(descMatch.groups.description))
      : undefined,
  };
}

/** Separates leading prose from nested CSS in a structure body. */
function splitStructureBody(raw: string): { description?: string; css: string } {
  const lines = splitCommentLines(raw);
  const braceLine = lines.findIndex((l) => l.includes(BRACE_OPEN_CHAR));
  if (braceLine <= 0) return { css: raw }; // no rule, or the first line already opens one
  const lead = lines.slice(0, braceLine);
  // A lead that itself begins a selector is part of a multi-line selector, not a description.

  if (SELECTOR_START.test(lead[0])) return { css: raw };
  const description = lead.join("\n").trim();
  return description ? { description, css: lines.slice(braceLine).join("\n") } : { css: raw };
}

/** Parse an `@annotations` body into numbered legend rows. */
function parseAnnotationsBody(raw: string): DocAnnotation[] {
  const rows: DocAnnotation[] = [];
  let current: DocAnnotation | undefined;
  for (const line of splitCommentLines(raw)) {
    current = appendAnnotationLine(rows, current, line);
  }
  if (current) rows.push(current);
  return rows;
}

/** Appends annotation continuation text or starts a numbered legend row. */
function appendAnnotationLine(
  rows: DocAnnotation[],
  current: DocAnnotation | undefined,
  line: string,
): DocAnnotation | undefined {
  const trimmed = line.trim();
  if (!trimmed) return current;
  const marker = MARKER.exec(trimmed);
  if (!marker) {
    if (current) current.text = current.text ? `${current.text}\n${trimmed}` : trimmed;
    return current;
  }
  if (current) rows.push(current);
  return {
    ref: Number(requiredCapture(marker.groups.number)),
    text: requiredCapture(marker.groups.text).trim(),
  };
}

/**
 * Parse a `@structure` body — nested CSS (brace-delimited rules) — into a {@link StructureNode} tree.
 * Each rule's selector becomes a node; nested rules become its children. Because a node is a real
 * compound selector, `:has()` (contains), `:is()` / selector-lists (one-of), and `:not()` (not) express
 * relationships natively. Leaf nodes are written as empty rules (`.tab {}`). A malformed body parses to
 * an empty tree rather than throwing.
 *
 * @example
 * ```
 * .tabs {
 *   .list { .tab {} }
 *   .panel {}
 * }
 * ```
 *
 * @param raw - The nested-CSS structure body.
 * @param parse - The CSS parser to build the tree with (the same one `parseCssDocs` uses, or a dialect
 *   parser). Injected so this module carries no runtime CSS-parser dependency; without it the tree is empty.
 */
// A trailing pseudo marks a child's cardinality: `:optional`/`:opt` (0..1), `:many` (0..n),
// `:one-or-more`/`:more` (1..n), a bare `:max-<n>` (0..n, capped), or a chained
// `:one-or-more:max-<n>`/`:more:max-<n>` (1..n, capped). No marker means the child is present
// (required) when the component is used. A pseudo, not a `/* … *\/` comment, because `@structure`
// lives inside a doc comment where a nested comment would close it early — an unknown pseudo-class is
// valid selector syntax, and it's stripped from the stored selector here.
/** Lists typed record kinds accepted in structure references. */
const STRUCTURE_REF_KINDS = new Set(["component", "name", "utility", "rule", "declaration"]);

/** Stores a normalized at-rule selector and optional cardinality. */
type StructureAtRuleReference = {
  selector: string;
  cardinality?: NonNullable<StructureNode["cardinality"]>;
};

/** Creates a normalized structure at-rule reference. */
function structureAtRuleReference(
  selector: string,
  cardinality: StructureAtRuleReference["cardinality"],
): StructureAtRuleReference {
  return { selector, cardinality };
}

/** Parses a typed at-rule reference from its parameters. */
function typedStructureReferenceSelector(name: string, params: string): string | undefined {
  const typedMedia = STRUCTURE_REF_TYPED_CUSTOM_MEDIA.exec(params);
  if (typedMedia) {
    return `@${name} ${requiredCapture(typedMedia.groups.identifier)} (${requiredCapture(typedMedia.groups.profile)})`;
  }
  const typed = STRUCTURE_REF_TYPED.exec(params);
  if (!typed) return undefined;
  return `@${name} ${requiredCapture(typed.groups.identifier)}${typed.groups.profile ? `:${typed.groups.profile}` : ""}`;
}

/** Normalizes a qualified structure at-rule reference. */
function qualifiedStructureAtRuleRef(
  name: string,
  params: string,
  cardinality: StructureAtRuleReference["cardinality"],
): StructureAtRuleReference | undefined {
  if (params.trim()) return undefined;
  const [record, profile] = name.split(":", 2);
  if (!STRUCTURE_REF.test(record) || !profile || !STRUCTURE_REF.test(profile)) return undefined;
  return structureAtRuleReference(`@${record}:${profile}`, cardinality);
}

/** Normalizes an unqualified structure at-rule reference. */
function unqualifiedStructureAtRuleRef(
  name: string,
  params: string,
  cardinality: StructureAtRuleReference["cardinality"],
): StructureAtRuleReference | undefined {
  if (!STRUCTURE_REF.test(name)) return undefined;
  if (STRUCTURE_REF_KINDS.has(name)) {
    const selector = typedStructureReferenceSelector(name, params);
    return selector === undefined ? undefined : structureAtRuleReference(selector, cardinality);
  }
  if (!params) return structureAtRuleReference(`@${name}`, cardinality);
  const customMedia = STRUCTURE_REF_CUSTOM_MEDIA.exec(params);
  if (customMedia) {
    return structureAtRuleReference(
      `@${name} (${requiredCapture(customMedia.groups.profile)})`,
      cardinality,
    );
  }
  const profile = STRUCTURE_REF_PROFILE.exec(params);
  if (!profile) return undefined;
  return structureAtRuleReference(
    `@${name}:${requiredCapture(profile.groups.profile)}`,
    cardinality,
  );
}

/** Parses and normalizes a structure at-rule reference and cardinality. */
function normalizeStructureAtRuleRef(
  name: string,
  params: string,
): StructureAtRuleReference | undefined {
  if (name === "member") return undefined;
  const cardSplit = splitTrailingCardinality(params);
  return name.includes(":")
    ? qualifiedStructureAtRuleRef(name, cardSplit.params, cardSplit.cardinality)
    : unqualifiedStructureAtRuleRef(name, cardSplit.params, cardSplit.cardinality);
}

/** Resolves a member reference relative to its parent component. */
function resolveStructureMemberRef(
  params: string,
  currentParent: string | undefined,
): { selector: string; cardinality?: NonNullable<StructureNode["cardinality"]> } | undefined {
  if (!currentParent) return undefined;

  const cardSplit = splitTrailingCardinality(params);
  const m = STRUCTURE_MEMBER.exec(cardSplit.params.trim());
  if (!m) return undefined;
  const name = requiredCapture(m.groups.name);
  const { profile } = m.groups;
  const restricted = Boolean(m.groups.restricted);
  return {
    selector: `@component ${currentParent}.${name}${profile ? `:${profile}` : ""}${restricted ? " restricted" : ""}`,
    cardinality: cardSplit.cardinality,
  };
}

/** Extracts a component name from a typed structure selector. */
function structureReferenceComponentName(selector: string): string | undefined {
  if (!selector.startsWith(AT_CHAR)) return undefined;

  const raw = selector.slice(1).trim();
  const typed = TYPED.exec(raw);
  if (typed) return requiredCapture(typed.groups.identifier);
  const shorthand = SHORTHAND.exec(raw);
  if (!shorthand || STRUCTURE_REF_KINDS.has(requiredCapture(shorthand.groups.identifier))) {
    return undefined;
  }
  return requiredCapture(shorthand.groups.identifier);
}

/** Build a {@link StructureNode} tree from one already-parsed level of a `@structure` body. */
function buildStructureNodes(nodes: readonly ChildNode[], currentParent?: string): StructureNode[] {
  const out: StructureNode[] = [];
  for (let index = 0; index < nodes.length;) {
    const step = buildStructureNodeAt(nodes, index, currentParent);
    if (step.node) out.push(step.node);
    index = step.nextIndex;
  }
  return out;
}

/** Builds the structure node at an index and returns the next index. */
function buildStructureNodeAt(
  nodes: readonly ChildNode[],
  index: number,
  currentParent: string | undefined,
): { node: StructureNode | undefined; nextIndex: number } {
  const rule = nodes[index];
  if (rule.type === "atrule" && rule.name === "variant") {
    const run = collectStructureVariantRun(nodes, index, currentParent);
    return { node: run.node, nextIndex: run.nextIndex };
  }
  if (rule.type === "atrule") {
    return { node: buildStructureAtRuleNode(rule, currentParent), nextIndex: index + 1 };
  }
  if (rule.type === "rule") {
    return { node: buildStructureRuleNode(rule, currentParent), nextIndex: index + 1 };
  }
  return { node: undefined, nextIndex: index + 1 };
}

/** Collects adjacent variants into one structure child. */
function collectStructureVariantRun(
  nodes: readonly ChildNode[],
  start: number,
  currentParent: string | undefined,
): { node: StructureNode; nextIndex: number } {
  // Adjacent variants fill one child position; the first nonvariant remains unconsumed.
  const variants: StructureVariant[] = [];
  let nextIndex = start;
  for (; nextIndex < nodes.length; nextIndex++) {
    const next = nodes[nextIndex];
    if (next.type !== "atrule" || next.name !== "variant") break;
    variants.push({
      name: next.params.trim() || undefined,
      nodes: buildStructureNodes(next.nodes ?? [], currentParent),
    });
  }
  return { node: { selector: "", variants, children: [] }, nextIndex };
}

/** Builds a structure node from an at-rule and its children. */
function buildStructureAtRuleNode(
  rule: AtRule,
  currentParent: string | undefined,
): StructureNode | undefined {
  if (rule.name === "scope") {
    return {
      selector: "",
      scope: rule.params.trim(),
      children: buildStructureNodes(rule.nodes ?? [], currentParent),
    };
  }
  const resolved =
    rule.name === "member"
      ? resolveStructureMemberRef(rule.params, currentParent)
      : normalizeStructureAtRuleRef(rule.name, rule.params);
  if (!resolved) return undefined;
  const nextParent = structureReferenceComponentName(resolved.selector) ?? currentParent;
  return {
    selector: resolved.selector,
    cardinality: resolved.cardinality,
    children: buildStructureNodes(rule.nodes ?? [], nextParent),
  };
}

/** Builds a structure node from a CSS rule selector. */
function buildStructureRuleNode(rule: Rule, currentParent: string | undefined): StructureNode {
  // A single-class :is() marks co-location rather than another structural child.
  const rawSel = rule.selector.trim();
  const coloc = COLOC.exec(rawSel);
  const withoutColoc = coloc ? rawSel.replace(COLOC, "").trim() : rawSel;
  const card = STRUCTURE_CARDINALITY.exec(withoutColoc);
  const node: StructureNode = {
    selector: card ? withoutColoc.slice(0, card.index).trim() : withoutColoc,
    children: buildStructureNodes(rule.nodes ?? [], currentParent),
  };
  if (card?.groups) node.cardinality = cardinalityFromMatch(card.groups);
  if (coloc) node.colocated = requiredCapture(coloc.groups.selector).trim();
  return node;
}

/** Parse a structure body into nodes; return an empty array without a parser or for malformed input. */
export function parseStructure(
  raw: string,
  parse?: CssParse,
  ownerRecordName?: string,
): StructureNode[] {
  if (!parse) return []; // no parser injected → no tree (the grammar module stays parser-free)
  try {
    return buildStructureNodes(parse(raw).nodes, ownerRecordName);
  } catch {
    return []; // malformed structure → empty, never throws
  }
}

/**
 * Split a `@structure` body into alternative {@link StructureVariant}s when it has one or more
 * top-level `@variant <name>? { … }` blocks — an author saying "pick one of these DOM shapes" (e.g. a
 * `<label>` wrapping a control vs. a `<label for>` + a sibling control), as opposed to `parseStructure`'s
 * default of "these roots all coexist". A bare (non-`@variant`) run of top-level nodes becomes an
 * unnamed variant in place. This only handles the top level (the whole tree alternates); a `@variant`
 * nested deeper is a local choice at one child position, handled during tree construction and stored
 * on that node's {@link StructureNode.variants}.
 *
 * @returns `undefined` when the body has no top-level `@variant` block (the common case).
 */
export function parseStructureVariants(
  raw: string,
  parse?: CssParse,
  ownerRecordName?: string,
): StructureVariant[] | undefined {
  if (!parse) return undefined;
  let topNodes: readonly ChildNode[];
  try {
    topNodes = parse(raw).nodes;
  } catch {
    return undefined; // malformed structure → no variants, parseStructure will also empty out
  }
  if (!topNodes.some((n) => n.type === "atrule" && n.name === "variant")) return undefined;

  const variants: StructureVariant[] = [];
  let bareRun: ChildNode[] = [];
  const flushBareRun = (): void => {
    if (bareRun.length > 0) variants.push({ nodes: buildStructureNodes(bareRun, ownerRecordName) });
    bareRun = [];
  };
  for (const node of topNodes) {
    if (node.type === "atrule" && node.name === "variant") {
      flushBareRun();
      variants.push({
        name: node.params.trim() || undefined,
        nodes: buildStructureNodes(node.nodes ?? [], ownerRecordName),
      });
      continue;
    }
    bareRun.push(node);
  }
  flushBareRun();
  return variants;
}
