/**
 * The serializable CSS-documentation model — the output-agnostic IR produced by {@link parseCssDocs}.
 * Emitters (markdown, JSON, …) consume this; it carries no assumptions about any particular project,
 * class prefix, or output format.
 *
 * The model documents the modern CSSOM surface a stylesheet exposes: modifiers and parts, registered
 * custom properties (`@property`), custom functions (`@function`), animations (`@keyframes`), cascade
 * layers (`@layer`), conditional-support blocks (`@container`/`@supports`/`@media`), states, and slots.
 * Facts that can be derived from the CSS AST are derived (so they can't drift); doc-comment tags supply
 * the prose.
 *
 * @module
 */
import type { CSSDOC_CARDINALITY_KEYWORDS } from "@cssdoc/regex";
import type { Root } from "postcss";

import type { CssDocConfiguration } from "./configuration.ts";
import type { CssDocCustomBlocks } from "./custom-block-model.ts";
import type { ModifierConventionInput } from "./modifier.ts";
import type { DocCommentProse } from "./prose/shared.ts";

/** Provenance and effective privacy of an inherited surface description. */
export interface CssInheritedDescription {
  /** Original record that authored the description. */
  name: string;
  /** Original source file, when known. */
  file?: string;
  /** Provider containing the original record, when applicable. */
  providerId?: string;
  /** Whether the inherited description is private. */
  private?: boolean;
}

/** Resolved or inconclusive family membership for a record. */
export type CssMembership =
  | {
      /** One parent was selected. */
      status: "resolved";
      /** Selected parent identity and source provenance. */
      parent: {
        /** Parent record name. */
        name: string;
        /** Parent record kind. */
        kind: CssRecordKind;
        /** Portable source key, when available. */
        sourceKey?: string;
        /** Provider containing the parent, when applicable. */
        providerId?: string;
      };
      /** The selected pair is restricted. */
      restricted: boolean;
      /** The relationship was inferred from a dotted name. */
      implied: boolean;
      /** Both sides explicitly declare the pair. */
      reciprocal: boolean;
      /** The selected policy requires a missing reciprocal claim. */
      missingReciprocity: boolean;
      /** Explicit claims conflict. */
      conflict: boolean;
      /** Explicit sides disagree about restriction. */
      restrictionMismatch: boolean;
    }
  | {
      /** A parent could not be selected. */
      status: "unresolved";
      /** Why the relationship is inconclusive. */
      reason: "conflict" | "incomplete" | "invalid";
    };

/** Description provenance shared by CSS-derived surfaces. */
interface CssDescribedSurface {
  /** Origin and visibility of inherited description text. */
  inheritedDescription?: CssInheritedDescription;
}

/**
 * A modifier variation on a component's base class. How modifiers are spelled is configurable (see
 * {@link ParseOptions.modifierConvention}); the default is BEM (`.button--primary`).
 */
export interface CssModifier extends CssDescribedSurface {
  /**
   * The modifier as written, minus its outer punctuation — its exact spelling depends on the
   * convention: `button--primary` (BEM, the default), `-color-secondary` (rscss), `primary`
   * (bare/OOCSS), or `data-variant="ghost"` (CUBE attribute).
   */
  name: string;
  /** The property segment — a grouping key derived from the modifier (e.g. `color`, `variant`, `primary`). */
  prop: string;
  /** The value segment, e.g. `secondary` or `ghost`; absent for boolean/flag modifiers. */
  value?: string;
  /**
   * Set when this is a `*` family (e.g. `-icon-*`) rather than a single modifier — authored as
   * `@modifier -icon-*` and/or derived from a `[class*="-icon-"]` selector. Concrete usages
   * (`-icon-arrow`) are matched against it as instances.
   */
  pattern?: boolean;
  /** Prose from a `@modifier` doc tag, when authored. */
  description?: string;
  /**
   * The original CSS selector when the modifier was authored with a non-class form (attribute, ID,
   * `:host`) or an alias — parallel to {@link CssPart.selector}. Absent for class and bare-name
   * modifiers, which are the common AST-derived forms.
   */
  selector?: string;
  /**
   * Set when the modifier is deprecated. `canonical` (from an AST alias marker) is the modifier class
   * to use instead; `note` is optional free-text replacement guidance.
   */
  deprecated?: {
    /** Modifier to use instead, when known. */
    canonical?: string;
    /** Original selector for the effective replacement target. */
    target?: string;
    /** Source span of the CSS comment that supplied the effective target. */
    targetSpan?: CssSourceSpan;
    /** Origin of the effective canonical target. */
    canonicalSource?: "css" | "authored";
    /** Original authored replacement selector when CSS supplies the effective target. */
    authoredTarget?: string;
    /** Authored replacement guidance, when supplied. */
    note?: string;
  };
  /**
   * Set when the modifier is an alias of another modifier. `canonical` names the canonical modifier;
   * `note` carries optional authored guidance.
   */
  alias?: {
    /** Modifier this alias maps to, when known. */
    canonical?: string;
    /** Original selector for the authored alias target. */
    target?: string;
    /** Origin of the canonical alias relationship. */
    canonicalSource?: "css" | "authored";
    /** Authored alias guidance, when supplied. */
    note?: string;
  };
  /**
   * Set via an authored `@modifier -x {@interaction} — …` marker: a class toggled by script (a
   * JS interaction hook, e.g. `-should-animate`). The modifier still requires a matching CSS selector.
   */
  interaction?: boolean;
  /**
   * Set via an authored `@modifier -x {@global} — …` marker: this modifier applies to any
   * any record (not just its parent). When set, the modifier is matched
   * globally during validation and consumption checks.
   */
  global?: boolean;
  /** Effects authored in repeatable `@affects` blocks. */
  affects?: Array<{
    /** Authored shared record or typed-member reference. */
    target: string;
    /** Optional authored explanation of the effect. */
    description?: string;
  }>;
}

/** A sub-element ("part") of a component — a scoped child class like `.item` or `.tip`. */
export interface CssPart extends CssDescribedSurface {
  /** The part's derived name without leading punctuation, e.g. `item` or `data-layout`. */
  name: string;
  /** Set when the name represents a wildcard family derived from a dynamic class. */
  pattern?: boolean;
  /**
   * The CSS selector when the part isn't a plain class or its class name needs escaping, e.g.
   * `[data-layout="x"]`, `#foo`, `:host`, or `.item\\.label`. Otherwise the selector is `.${name}`.
   */
  selector?: string;
  /** Prose from a `@part` doc tag, when authored. */
  description?: string;
  /** The part's own modifiers, e.g. `.block__element--active` on a BEM element. Present when non-empty. */
  modifiers?: CssModifier[];
  /** Native pseudo-elements styled on this part. Present when non-empty. */
  pseudoElements?: CssPseudoElement[];
  /** States selected on this part. Present when non-empty. */
  states?: CssState[];
}

/**
 * How a component state is spelled — the CSSOM custom state `:state(x)`, a native pseudo-class
 * (`:disabled`), a state class from the convention's `statePrefixes` (`.is-open`), or a bracketed
 * attribute-reflected state (`[aria-sort="ascending"]`). Only `custom` maps to a Custom Elements
 * Manifest `cssStates` entry.
 */
type CssStateKind = "custom" | "pseudo-class" | "class" | "attribute";

/** A component state — from `:state()`, a native pseudo-class, a state class, or an attribute (`@cssstate`). */
export interface CssState extends CssDescribedSurface {
  /**
   * The state's derived name without its punctuation, e.g. `open`, `selected`, `disabled`, or
   * `aria-sort="ascending"` for an attribute state.
   */
  name: string;
  /** How the state is expressed in CSS. */
  kind: CssStateKind;
  /** Prose from a `@cssstate` doc tag, when authored. */
  description?: string;
  /** The CSS selector when needed to preserve attribute values or escaped identifiers. */
  selector?: string;
}

/**
 * A native pseudo-element a component styles (`::before`, `::marker`, `::selection`, …) — from a
 * `@pseudo` doc tag or derived from a `::name` selector. Shadow `::part()` parts are modeled separately
 * as {@link CssPart} (`shadowParts`), since only they map to a Custom Elements Manifest entry.
 */
export interface CssPseudoElement extends CssDescribedSurface {
  /** The pseudo-element name without the leading `::`, e.g. `before`. */
  name: string;
  /** The CSS pseudo-element selector when its documentation name differs, e.g. `::before`. */
  selector?: string;
  /** Prose from a `@pseudo` doc tag, when authored. */
  description?: string;
}

/** A named slot a component shell exposes (`@slot`, Custom Elements Manifest). */
export interface CssSlot extends CssDescribedSurface {
  /** The slot name (empty string for the default slot). */
  name: string;
  /** Prose from a `@slot` doc tag, when authored. */
  description?: string;
}

/** A custom property the component declares with an at-rule or documents with `@property`. */
export interface CssPropertyDeclared extends CssDescribedSurface {
  /** The custom-property name, e.g. `--value`. */
  name: string;
  /** Source-qualified composition chain through which this property was acquired. */
  composedFrom?: Array<CssSelectorContext["target"]>;
  /** The `@property` `syntax` descriptor, e.g. `<number>`, when known. */
  syntax?: string;
  /** Whether `syntax` came from the CSS registration or authored documentation. */
  syntaxSource?: "css" | "authored";
  /** The `@property` `inherits` flag, when declared. */
  inherits?: boolean;
  /** Whether `inherits` came from the CSS registration or authored documentation. */
  inheritsSource?: "css" | "authored";
  /** The registered CSS `initial-value` or authored `{@initial}` value, when known. */
  initialValue?: string;
  /** Whether `initialValue` came from the CSS registration or authored metadata. */
  initialValueSource?: "css" | "authored";
  /** Prose from a `@property` doc tag, when authored. */
  description?: string;
}

/** A CSS custom function (`@function --name`) the stylesheet defines. */
export interface CssFunction extends CssDescribedSurface {
  /** The function name, e.g. `--negate`. */
  name: string;
  /** The declared parameters, e.g. `["--value"]`, when derivable from the `@function` at-rule. */
  parameters: string[];
  /** The `result` descriptor/type, when declared. */
  result?: string;
  /** Prose from a `@function` doc tag, when authored. */
  description?: string;
}

/** An animation the component exposes (`@keyframes` at-rule / doc tag). */
export interface CssAnimation extends CssDescribedSurface {
  /** The animation (keyframes) name. */
  name: string;
  /** Prose from a `@keyframes` doc tag, when authored. */
  description?: string;
}

/** A cascade layer the stylesheet participates in (`@layer`). */
export interface CssLayer extends CssDescribedSurface {
  /** The layer name, possibly dotted (e.g. `theme.dark`). */
  name: string;
  /** Prose from a `@layer` doc tag, when authored. */
  description?: string;
}

/** A conditional-support block the component's rules sit under. */
export interface CssCondition extends CssDescribedSurface {
  /** Which at-rule expressed the condition. */
  type: "container" | "supports" | "media";
  /** The condition text, e.g. `(min-width: 40rem)` or `(display: grid)`. */
  query: string;
  /** A container name, for `@container` blocks that target a named container. */
  containerName?: string;
  /** Prose from a `@container`/`@supports`/`@media` doc tag, when authored. */
  description?: string;
}

/** A CSS `@scope` occurrence that encloses rules belonging to the component. */
export interface CssScope extends CssDescribedSurface {
  /** The authored root/limit prelude, or an empty string when omitted. */
  prelude: string;
  /** Prose from an `@scope` doc tag, when authored. */
  description?: string;
}

/**
 * What kind of CSS surface a record documents. `component` is a component or general selector-based
 * surface; `utility` is a single-purpose class family; `declaration`
 * describes custom-property or custom-function declarations. The record-opening tag chooses it;
 * `@name` is an alias for `@component`.
 */
export type CssRecordKind = "component" | "utility" | "declaration";

/**
 * The resolved element constraints for one `@element` declaration profile.
 *
 * - `any=true` means unrestricted elements.
 * - `allowed` is the effective allow-set after group expansion and negation.
 */
export interface CssElementProfile {
  /** Whether this profile allows any HTML element. */
  any: boolean;
  /** The normalized effective allow-set (sorted, de-duplicated). */
  allowed: string[];
  /** Positively authored element names after normalization (sorted, de-duplicated). */
  include: string[];
  /** Negated element names after normalization (sorted, de-duplicated). */
  exclude: string[];
  /** Positively authored MDN-style group aliases (sorted, de-duplicated). */
  groups: string[];
  /** Negated MDN-style group aliases (sorted, de-duplicated). */
  excludedGroups: string[];
}

/** One authored element selection and its rationale. */
export interface CssElementDeclaration {
  /** Element names, groups, and exclusions as authored. */
  selection: string;
  /** Named profile, or absent for the default profile. */
  profile?: string;
  /** Authored rationale, when supplied. */
  description?: string;
}

/** Resolved `@element` constraints: the default profile plus optional named profiles. */
export interface CssElementConstraints {
  /** The unnamed/default `@element` profile for this record. */
  default: CssElementProfile;
  /** Named `@element ... {@profile name}` profiles. */
  profiles: Record<string, CssElementProfile>;
  /** Authored declarations in source order. */
  declarations?: CssElementDeclaration[];
}

/** An authored release-stage name from `@stage`, validated by the active configuration. */
export type CssReleaseStage = string;

/** Whether a record is intended for public API output or internal author documentation. */
export type CssVisibility = "public" | "internal";

/**
 * A node in an authored structure tree (`@structure`), written as nested CSS: a compound selector for
 * the element and its children (the rules nested inside it). Emitters render the tree and, via
 * {@link toMermaid}, a diagram.
 */
export interface StructureNode {
  /** The node's compound selector, e.g. `.tabs`, `.tab.-selected`, or `.list:has(.tab)`. Empty string for `@scope`/`@variant`-group boundary nodes. */
  selector: string;
  /** Documentation name supplied by `{@as ...}`, when different from the selector's derived name. */
  name?: string;
  /**
   * How often the child may appear, from a trailing pseudo on the selector: `:optional`/`:opt` (0..1),
   * `:many` (0..n), `:one-or-more`/`:more` (1..n), a bare `:max-<n>` (0..n, capped), or a chained
   * `:one-or-more:max-<n>`/`:more:max-<n>` (1..n, capped). Absent means the child is required (present
   * when the component is used). A pseudo, not a `/* … *\/` comment, because `@structure` lives inside
   * a doc comment where comments can't nest; an unknown pseudo is valid selector syntax and is stripped
   * from the stored selector.
   */
  cardinality?:
    | (typeof CSSDOC_CARDINALITY_KEYWORDS)[string]
    | `max-${number}`
    | `one-or-more-max-${number}`;
  /**
   * When present, this node is a `@scope` boundary. The value is the `@scope` prelude,
   * e.g. `(.component)` from `@scope (.component) { … }`.
   */
  scope?: string;
  /**
   * When present, this node is a nested `@variant`-group boundary — this position is filled by exactly
   * one of these alternative subtrees (unlike {@link StructureVariant}'s top-level "the whole tree has
   * this shape instead", this is local to one child position). `selector` is empty and `children` unused.
   */
  variants?: StructureVariant[];
  /** The full single-selector argument from a `:is(…)` compound — means this element itself carries that selector (co-location, not containment). E.g. `.pfx-card`, `button`, `#id`, `[attr="val"]`. */
  colocated?: string;
  /** Prose from a `@wrapper` doc tag matching this node's class, when authored (annotates the node). */
  description?: string;
  /** Child nodes (rules nested one brace level deeper). */
  children: StructureNode[];
}

/**
 * One alternative DOM shape for a component, from a top-level `@variant <name>? { … }` block inside
 * `@structure` — only present when the author needs to say "pick one of these" (e.g. a `<label>`
 * wrapping a control vs. a `<label for>` + a sibling control), as opposed to {@link StructureNode}'s
 * default of "these roots all coexist".
 */
export interface StructureVariant {
  /** The author-supplied name from `@variant <name>`, when given (bare `@variant` omits it). */
  name?: string;
  /** This variant's root nodes, parsed the same way a plain `@structure` body is. */
  nodes: StructureNode[];
}

/**
 * A design token the component consumes via `var(--*)`. The set is derived from the CSS; an authored
 * `@token` tag can annotate a consumed token with prose but can't add one. Type and resolved value are
 * not modeled here — an emitter resolves them via its own token source (e.g. a `resolveToken` hook).
 */
export interface CssTokenConsumed extends CssDescribedSurface {
  /** The custom-property name, e.g. `--color-primary`. */
  name: string;
  /** Prose from an `@token` doc tag, when authored for a consumed token. */
  description?: string;
}

/** A related component cross-reference (`@related`). */
export interface CssRelated {
  /** The related record's name, e.g. `card`. */
  name: string;
  /** Prose from the `@related` tag, when authored. */
  description?: string;
  /** Whether this relation is private authoring content. */
  private?: boolean;
  /** Original source record when this relation was inherited. */
  inheritedFrom?: NonNullable<CssDocEntry["inheritedFrom"]>;
}

/**
 * A declared family membership (`@memberOf`) — distinct from `@structure` containment (a fixed position
 * inside one parent's tree) and from `@related` (a loose, undirected "see also"). Feeds the parent's
 * Subcomponents section even when this record isn't nested in the parent's own `@structure`.
 */
interface CssMemberOf {
  /** The parent record's name, e.g. `table`. */
  component: string;
  /** Whether `{@restricted}` limits this record to appearing inside `component`. */
  private: boolean;
}

/** One parent-side member declaration, possibly a name list marked `{@restricted}`. */
interface CssMemberDeclaration {
  /** The member record's name, e.g. `table-cell`. */
  name: string;
  /** Whether this declaration restricts the member to the parent. */
  private: boolean;
}

/** One named or numbered annotation definition. */
interface CssAnnotation {
  /** Reference ID, numeric or named, consumed by `@ref`. */
  ref: number | string;
  /** Free-form explanation for the reference. */
  text: string;
  /** Whether this definition is private authoring content. */
  private?: boolean;
}

/** One citation of an annotation, including optional attachment metadata. */
interface CssAnnotationReference {
  /** Authored reference ID. */
  ref: number | string;
  /** Optional prose from a prose-bearing `@ref`. */
  text?: string;
  /** Whether this reference is private authoring content. */
  private?: boolean;
  /** Where the reference attaches: the record or an ordinary-comment CSS location. */
  attachment?: "record" | "css";
}

/** Record-level object-model decorators. */
type CssDecorator = "readonly" | "preventExtensions" | "sealed" | "frozen";

/** Where a record was authored, for source links. Positions are 1-based, matching PostCSS. */
export interface CssSource {
  /** The file the record was parsed from, when {@link ParseOptions.fileName} was supplied. */
  file?: string;
  /** The 1-based line of the record's opening doc comment. */
  line?: number;
  /** The 1-based column of the record's opening doc comment. */
  column?: number;
  /** Named host binding containing or directly documented by this record. */
  binding?: {
    /** Local binding name. */
    name: string;
    /** Whether the binding denotes a component or reusable composition. */
    kind: "component" | "composition";
    /** Names under which the host module exports this binding. */
    exportedNames: readonly string[];
  };
}

/** A 1-based source range for a CSS-authored modifier relationship. */
export interface CssSourceSpan {
  /** Inclusive start position. */
  start: { line: number; column: number };
  /** End position reported by the CSS parser. */
  end: { line: number; column: number };
}

/** An authored example and the metadata that travels with it during inheritance. */
export interface CssDocExample {
  /** Verbatim example body. */
  text: string;
  /** Labels used to select this example for an output. */
  labels?: readonly string[];
  /** Whether the example is private authoring content. */
  private?: boolean;
  /** Original source record when this example was inherited. */
  inheritedFrom?: NonNullable<CssDocEntry["inheritedFrom"]>;
  /** Source-preserving prose and its original author. */
  prose?: Omit<DocCommentProse, "exampleIndex">;
}

/** A repeatable prose item with privacy and original-source metadata. */
export interface CssDocText {
  /** Authored prose. */
  text: string;
  /** Whether the text is private authoring content. */
  private?: boolean;
  /** Original source record when this text was inherited. */
  inheritedFrom?: NonNullable<CssDocEntry["inheritedFrom"]>;
}

/** A CSS selector context derived from a resolved host interpolation. */
export interface CssSelectorContext {
  /** Source-qualified identity of the referenced record. */
  target: {
    /** Canonical record name. */
    name: string;
    /** Record kind. */
    kind: CssRecordKind;
    /** Portable key of the source containing the target. */
    sourceKey: string;
    /** Provider containing the target, when applicable. */
    providerId?: string;
  };
  /** Inclusive UTF-16 interpolation offset in this record's source. */
  start: number;
  /** Exclusive UTF-16 interpolation offset in this record's source. */
  end: number;
}

/** One documented CSS record: its base class plus everything derived from the CSS + doc comments. */
export interface CssDocEntry {
  /** The canonical record name from a record-opening tag, e.g. `button`. */
  name: string;
  /** Record name whose documentation this record extends. */
  extends?: string;
  /** Outcome of project-wide documentation inheritance resolution. */
  inheritance?: {
    /** Resolution outcome, including incomplete and cyclic chains. */
    status: "resolved" | "missing" | "ambiguous" | "cycle" | "unavailable";
  };
  /** Original record when this entry's documentation was inherited. */
  inheritedFrom?: {
    /** Canonical name of the source record. */
    name: string;
    /** Optional source file of the source record. */
    file?: string;
    /** Provider containing the source record, when it isn't in the workspace. */
    providerId?: string;
  };
  /** Original source of each inherited single-value prose field. */
  inheritedFields?: Partial<
    Record<
      "summary" | "remarks" | "deprecated" | "structureDescription",
      NonNullable<CssDocEntry["inheritedFrom"]>
    >
  >;
  /** Single-value prose fields that contain private authoring content. */
  privateFields?: Array<"summary" | "remarks" | "deprecated" | "structureDescription">;
  /** Source-preserving prose and its effective full-core interpretation. */
  prose?: ReadonlyArray<Omit<DocCommentProse, "exampleIndex">>;
  /** Which kind of CSS surface this documents (defaults to `component`). */
  kind: CssRecordKind;
  /** The base CSS selector, inferred or authored with `@selector`. Absent for generated roots. */
  className?: string;
  /** Summary from record-header prose. */
  summary?: string;
  /** Extended prose from `@remarks`. */
  remarks?: string;
  /** Release maturity from `@stage` or a legacy maturity flag tag. */
  releaseStage?: CssReleaseStage;
  /** Audience visibility; absent means public. */
  visibility?: CssVisibility;
  /** Version introduced, from `@since`. */
  since?: string;
  /** A documentation group from `@group`. */
  group?: string;
  /**
   * Set when this record carries a `@global` tag — its modifiers (and per-modifier `@global` flags)
   * apply to any record, not just this record's base class. Used during
   * validation and consumption checks to resolve modifier matches globally.
   */
  global?: boolean;
  /** AST-extracted modifiers, annotated with `@modifier` prose where authored. */
  modifiers: CssModifier[];
  /** AST-extracted sub-element parts (class-based), annotated with `@part` prose where authored. */
  parts: CssPart[];
  /** Shadow-DOM exposed parts (`::part(name)`), from `@csspart` or a `::part()` selector. */
  shadowParts: CssPart[];
  /** Native pseudo-elements the component styles (`::before`, `::marker`, …), from `@pseudo` or a selector. */
  pseudoElements: CssPseudoElement[];
  /** States the component reacts to, from `@cssstate`, `:state()`, pseudo-classes, or state classes. */
  states: CssState[];
  /** Named slots the component shell exposes, from `@slot`. */
  slots: CssSlot[];
  /** Allowed HTML elements from `@element` (default + optional named profiles). */
  elements?: CssElementConstraints;
  /**
   * Internal to-do notes from `/* @todo … *\/` inline comments. Development notes,
   * not public API — emitters may omit them.
   */
  todos: string[];
  /** General prose from unqualified `@token` tags, separate from named consumed tokens. */
  tokenProse: CssDocText[];
  /**
   * Design tokens this component consumes: every `--*` custom property referenced via `var(...)` inside
   * its rules, each annotated with `@token` prose where authored. Authored tags don't add consumed
   * tokens that aren't present in the CSS.
   */
  cssPropertiesConsumed: CssTokenConsumed[];
  /** Custom properties declared by an at-rule or documented with `@property`. */
  cssPropertiesDeclared: CssPropertyDeclared[];
  /** CSS custom functions (`@function`) this component defines. */
  functions: CssFunction[];
  /** Animations (`@keyframes`) this component exposes. */
  animations: CssAnimation[];
  /** Cascade layers (`@layer`) this component participates in. */
  layers: CssLayer[];
  /** Conditional-support blocks (`@container`/`@supports`/`@media`) the rules sit under. */
  conditions: CssCondition[];
  /** CSS `@scope` occurrences that enclose this record's rules. */
  scopes: CssScope[];
  /** `@example` blocks and their own labels and privacy. */
  examples: CssDocExample[];
  /**
   * The authored `@structure` element tree (top-level nodes), when present. When the `@structure` body
   * uses `@variant` blocks (see {@link structureVariants}), this holds the first variant's nodes only,
   * for back-compat with any code that hasn't been updated to read `structureVariants`.
   */
  structure?: StructureNode[];
  /**
   * Alternative DOM shapes for this component, when the authored `@structure` body contains one or
   * more top-level `@variant` blocks — absent for the common case of a single, non-variant structure.
   */
  structureVariants?: StructureVariant[];
  /** An optional prose description leading the `@structure` body, when authored. */
  structureDescription?: string;
  /** Component-level deprecation guidance, or the replacement when no guidance is authored. */
  deprecated?: string;
  /** Replacement reference authored before a `@deprecated` prose divider. */
  deprecatedReplacement?: string;
  /** Local annotation definitions, in author order. */
  annotations: CssAnnotation[];
  /** Local annotation references from `@ref`, in author order. */
  refs: Array<number | string | CssAnnotationReference>;
  /** Record-level object-model decorators. */
  decorators: CssDecorator[];
  /** Related components from `@related`. */
  related: CssRelated[];
  /** CSS-derived selector contexts, independent of authored `@related` declarations. */
  selectorContexts?: CssSelectorContext[];
  /**
   * Declared family membership from `@memberOf` — this record is a member of another named record,
   * optionally `private` (must only ever appear inside that parent). Absent when not authored.
   */
  memberOf?: CssMemberOf;
  /** Valid child-side membership declarations in source order, including conflicting claims. */
  memberOfDeclarations?: CssMemberOf[];
  /** At least one authored child-side membership header was malformed. */
  memberOfInvalid?: boolean;
  /** Resolved membership, when a project or snapshot has been reconciled. */
  membership?: CssMembership;
  /** Names from the parent's `@member` declarations. */
  members?: string[];
  /** Structured parent-side member declarations from `@member` tags. */
  memberDeclarations?: CssMemberDeclaration[];
  /** Where the record was authored, when position info is available (for source links). */
  source?: CssSource;
  /**
   * Content of registered custom (block) tags, keyed by tag name without its `@`. Populated only for
   * tags added via configuration; unregistered unknown tags are ignored. Absent when none were found.
   */
  customBlocks?: Record<string, string[]>;
  /** Source-ordered custom occurrences and their portable declarations. */
  customBlockData?: CssDocCustomBlocks;
}

/** A PostCSS parse function — turns a source string into a Root. Inject one to read a non-CSS dialect. */
export type CssParse = (css: string) => Root;

/** A host interpolation in the input, using UTF-16 offsets. */
export type CssInterpolationRange = {
  /** Inclusive source offset. */
  start: number;
  /** Exclusive source offset. */
  end: number;
} & (
  | {
      /** An unresolved expression or a standalone interpolation. */
      kind: "dynamic" | "statement";
    }
  | {
      /** A host expression resolved to a string literal. */
      kind: "literal";
      /** The actual runtime string, not the masked projection. */
      value: string;
    }
  | {
      /** A host expression resolved to a nonempty finite set of string literals. */
      kind: "literals";
      /** Possible runtime strings, not the masked projection. */
      values: readonly string[];
    }
);

/** Options for {@link parseCssDocs}. */
export interface ParseOptions {
  /**
   * How records are delimited. By default a new record begins at any doc comment (`/** … *\/`) that
   * carries a configured record tag (`@component`/`@name`, `@utility`, or `@declaration`).
   * Supply a custom test to split on something else (e.g. a per-component header comment).
   */
  isRecordBoundary?: (commentText: string) => string | undefined;
  /**
   * The tag configuration (standard + custom tags, and which are supported). Defaults to a fresh
   * {@link CssDocConfiguration} with every standard tag enabled — i.e. the full built-in vocabulary.
   * Supply one (e.g. from `@cssdoc/config`) to register custom tags or disable standard ones.
   */
  configuration?: CssDocConfiguration;
  /**
   * The modifier convention — how modifier classes are spelled (BEM `.button--primary` by default;
   * `rscss`, `bare`, or a custom `ModifierConvention` for SUIT/CUBE/etc.). Overrides the
   * `configuration`'s convention when both are given.
   */
  modifierConvention?: ModifierConventionInput;
  /**
   * The PostCSS parser to read `css` with. Defaults to `postcss.parse` (plain CSS). Inject a dialect
   * parser (e.g. `postcss-scss`/`postcss-less` via `@cssdoc/dialects`) to document `.scss`/`.less`.
   */
  parse?: CssParse;
  /**
   * The source filename or portable identity recorded on each entry's {@link CssSource}. The parser
   * always records line/column; supply this to also record the file.
   */
  fileName?: string;
  /** Nonempty, non-overlapping interpolation ranges in source order within the input projection. */
  interpolations?: readonly CssInterpolationRange[];
  /** Source-ordered exclusive offsets that stop records at embedded stylesheet boundaries. */
  recordEndOffsets?: readonly number[];
  /** Doc-comment offsets whose uniquely owned template generates its root selector. */
  generatedRootOffsets?: readonly number[];
  /** Leave inherited documentation unresolved for a later project-wide resolution pass. */
  deferInheritance?: boolean;
}
