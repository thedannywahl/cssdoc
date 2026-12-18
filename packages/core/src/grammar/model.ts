import type { DocCommentBlock } from "../blocks.ts";
import type { ParsedCustomBlock, ParsedCustomBlockOccurrence } from "../custom-block-occurrence.ts";
import type {
  CssElementDeclaration,
  CssRecordKind,
  CssRelated,
  CssReleaseStage,
  CssVisibility,
  StructureNode,
  StructureVariant,
} from "../model.ts";
import type { DocCommentProse } from "../prose/shared.ts";
import type { AffectsHeader } from "../reference.ts";

/** Record-level object-model decorators authored on the record doc comment. */
interface DocDecorators {
  preventExtensions: boolean;
  sealed: boolean;
  frozen: boolean;
  isReadonly: boolean;
}

/** A custom property documented by a `@property` tag. */
export interface DocCssProperty {
  /** Custom-property name, including its `--` prefix. */
  name: string;
  /** Authored syntax descriptor, when supplied. */
  syntax?: string;
  /** Authored inheritance descriptor, when supplied. */
  inherits?: boolean;
  /** Authored initial-value descriptor, when supplied. */
  initialValue?: string;
  /** Authored descriptive prose, when supplied. */
  description?: string;
}

/** The prose and scoped metadata contributed by a `@modifier` tag. */
export interface DocModifier {
  /** Authored descriptive prose, when supplied. */
  description?: string;
  /** Whether metadata came from a structured header. */
  headerMetadata?: boolean;
  /** Set when the modifier carries `{@deprecated}`. */
  deprecatedFlag?: boolean;
  /**
   * The canonical modifier from `{@replacement ...}`, without its leading selector punctuation.
   */
  deprecatedCanonical?: string;
  /** Original selector supplied in `{@replacement}`. */
  deprecatedTarget?: string;
  /** The canonical modifier from `{@alias ...}`, without its leading selector punctuation. */
  aliasCanonical?: string;
  /** Original selector supplied in alias metadata. */
  aliasTarget?: string;
  /** Set from `{@interaction}` metadata for a JS-toggled modifier. */
  interaction?: boolean;
  /** Set from `{@global}` metadata when the modifier applies to any record. */
  global?: boolean;
}

/** An authored selector annotation, retained even when documentation names repeat. */
export type DocSurfaceDeclaration =
  | { kind: "modifier"; name: string; selector: string; documentation: DocModifier }
  | {
      kind: "part" | "wrapper";
      name: string;
      selector: string;
      description: string;
      explicitName?: string;
    };

/** An authored conditional-support tag (`@container`/`@supports`/`@media`). */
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
  /** Whether the full parser found a top-level combinator in the authored selector. */
  selectorHasCombinator?: boolean;
  /** One-line intro from a record header. */
  summary?: string;
  /** `@remarks` — extended prose. */
  remarks?: string;
  /** `@since` — version introduced. */
  since?: string;
  /** `@group` — a documentation group. */
  group?: string;
  /** Release maturity from `@stage`. */
  releaseStage?: CssReleaseStage;
  /** Audience visibility from the record's privacy metadata. */
  visibility?: CssVisibility;
  /** `@modifier` prose, keyed by the derived modifier name (e.g. `-color-secondary`, `data-variant="ghost"`). */
  modifiers: Map<string, DocModifier>;
  /**
   * The original CSS selector for each `@modifier`, keyed by the derived name.
   * Set only for non-class modifiers (attribute, ID, `:host`). Class modifiers omit the entry.
   */
  modifierSelectors: Map<string, string>;
  /** Selector annotations in source order, including repeated documentation names. */
  surfaceDeclarations: DocSurfaceDeclaration[];
  /** Authored effects with their source selector, target references, and shared prose. */
  affects: Array<AffectsHeader & { description?: string }>;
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
  /** Part-qualified pseudo-element annotations in source order. */
  partPseudoElements?: Array<{
    /** Authored part selector or documentation name. */
    owner: string;
    /** Native pseudo-element name without its leading colons. */
    pseudo: string;
    /** Original qualified selector, before documentation metadata. */
    selector: string;
    /** Explicit documentation name, if supplied. */
    name?: string;
    /** Authored description, if supplied. */
    description?: string;
  }>;
  /** `@wrapper` descriptions, keyed by the derived selector name (e.g. `badge-wrapper`, `data-slot`). */
  wrappers: Map<string, string>;
  /**
   * The original CSS selector for each `@wrapper`, keyed by the derived name.
   * Set only for non-class wrappers (attribute, ID, `:host`). Class wrappers omit the entry.
   */
  wrapperSelectors: Map<string, string>;
  /** Internal development notes from inline CSS comments. */
  todos: string[];
  /** `@property` declarations. */
  cssProperties: DocCssProperty[];
  /** `@cssstate` descriptions, keyed by state name. */
  cssStates: Map<string, string>;
  /** Part-qualified state annotations in source order. */
  partStates?: Array<{
    /** Authored part selector or documentation name. */
    owner: string;
    /** CSS selector for the state on the owning compound. */
    state: string;
    /** Original qualified selector. */
    selector: string;
    /** Authored description, if supplied. */
    description?: string;
  }>;
  /** `@slot` descriptions, keyed by slot name (empty string for the default slot). */
  slots: Map<string, string>;
  /** Raw `@element` declarations keyed by profile (`""` for default), in author order. */
  elements: Map<string, string[]>;
  /** Element declarations in source order, including their rationales. */
  elementDeclarations: CssElementDeclaration[];
  /** `@function` descriptions, keyed by function name (e.g. `--negate`). */
  functions: Map<string, string>;
  /** `@keyframes` descriptions, keyed by animation name. */
  animations: Map<string, string>;
  /** `@layer` descriptions, keyed by layer name. */
  layers: Map<string, string>;
  /** `@container`/`@supports`/`@media` authored conditions. */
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
  /** Deprecation guidance, or the replacement when no guidance is authored. */
  deprecated?: string;
  /** The optional replacement argument from a `@deprecated` tag. */
  deprecatedReplacement?: string;
  /** Parsed numeric annotation definitions, keyed by reference index. */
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
  /** `@related` component cross-references. */
  related: CssRelated[];
  /** `@memberOf <component> {@restricted}`, when authored. */
  memberOf?: {
    /** Name of the containing record. */
    component: string;
    /** Whether the relationship is restricted to that parent. */
    private: boolean;
  };
  /** Source-ordered, valid child-side membership claims. */
  memberOfDeclarations: Array<{ component: string; private: boolean }>;
  /** Whether any child-side membership tag was authored, including malformed tags. */
  hasMemberOfTag: boolean;
  /** Whether a child-side membership header was malformed. */
  memberOfInvalid: boolean;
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
  /** Declared custom blocks in source order, including private and invalid occurrences. */
  customBlockOccurrences: ParsedCustomBlockOccurrence[];
  /** Explicitly typed custom blocks and their comment-relative source ranges. */
  typedCustomBlocks?: ParsedCustomBlock[];
}
