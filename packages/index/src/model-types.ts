import type { CssDocEntry, InlineTag } from "@cssdoc/core";

/** A 1-based line/column position (matching PostCSS). */
export interface Position {
  /** 1-based line number. */
  line: number;
  /** 1-based column number. */
  column: number;
}

/** A source range. */
export interface SourceSpan {
  /** Start position. */
  start: Position;
  /** End position. */
  end: Position;
}

/** A source-preserving block tag and its effective support state at parse time. */
export interface AuthoredDocTag {
  /** Authored tag name without `@`. */
  name: string;
  /** Canonical name after resolving a configured alias. */
  canonicalName?: string;
  /** Full framing-free block content. */
  text: string;
  /** First-line header text through the subject and metadata, excluding a prose divider. */
  headerText: string;
  /** Recognized scoped metadata in the header, with canonical names and relative ranges. */
  headerMetadata: readonly InlineTag[];
  /** Canonical metadata names permitted by an explicitly typed custom block. */
  customBlockMetadata?: readonly string[];
  /** Header argument before the prose divider, or the complete first-line argument if absent. */
  argument: string;
  /** Prose after the divider, or continuation lines when no divider is present. */
  proseText: string;
  /** Effective source-mapped prose body, when the block has one. */
  prose?: {
    /** Authored prose, excluding example code. */
    text: string;
    /** Effective interpretation selected by the active configuration. */
    mode: "plain" | "markdown";
    /** Source range of the effective prose body, when source positions are available. */
    span?: SourceSpan;
  };
  /** Whether the first line contains a top-level prose divider. */
  hasDivider: boolean;
  /** Whether the tag is registered in the active configuration. */
  known: boolean;
  /** Whether the registered tag is enabled. */
  enabled: boolean;
  /** Whether the configured definition allows repeated occurrences. */
  allowMultiple?: boolean;
  /** Inline-tag-shaped tokens and whether their names were registered at parse time. */
  inlineTagCandidates: ReadonlyArray<{
    name: string;
    start: number;
    end: number;
    known: boolean;
  }>;
  /** Parsed kind for an `@remarks` block, when present. */
  remarkKind?: string;
  /** Parsed labels for an `@example` block, when present. */
  exampleLabels?: readonly string[];
  /** Whether the remark kind is built in or explicitly configured. */
  remarkKindKnown?: boolean;
  /** Whether the parsed remark kind is enabled. */
  remarkKindEnabled?: boolean;
  /** Exact source span of the block, when source positions are available. */
  span?: SourceSpan;
}

/** A location: a source range, optionally in a named file. */
export interface Location {
  /** Source filename, when known. */
  file?: string;
  /** Range within the source. */
  span: SourceSpan;
}

/** A CSS `@scope` enclosing rules owned by one record. */
export interface ScopeOccurrence {
  /** Authored scope prelude, or an empty string when omitted. */
  prelude: string;
  /** Range of the CSS at-rule, when available. */
  span?: SourceSpan;
}

/** A CSS `@media` occurrence enclosing rules owned by one record. */
export interface MediaOccurrence {
  /** Authored media prelude. */
  prelude: string;
  /** Range of the CSS at-rule, when available. */
  span?: SourceSpan;
}

/** A CSS `@container` occurrence enclosing rules owned by one record. */
export interface ContainerOccurrence {
  /** Authored container prelude. */
  prelude: string;
  /** Range of the CSS at-rule, when available. */
  span?: SourceSpan;
}

/** A CSS `@supports` occurrence enclosing rules owned by one record. */
export interface SupportsOccurrence {
  /** Authored supports prelude. */
  prelude: string;
  /** Range of the CSS at-rule, when available. */
  span?: SourceSpan;
}

/**
 * A member usage on one element: the classes on the element, the specific `token` under inspection,
 * and the resolved `base` component class (when one of the tokens names a documented component).
 * `token` is normally a class token, but for attribute conventions (CUBE) it may be an attribute
 * expression like `data-variant="ghost"`. Producers for HTML, JSX, and CSS selectors all emit this
 * shape.
 */
export interface ClassUsage {
  /** The base component class among the tokens, if any (e.g. `.button` → `button`). */
  base?: string;
  /** Every class token on the element. */
  tokens: string[];
  /** The specific token/expression this usage is about (a modifier candidate). */
  token: string;
  /** The host element tag name for this usage site (lowercase), when known. */
  elementName?: string;
  /** Where the token sits in the host document. */
  loc?: SourceSpan;
}

/** A `var(--name)` custom-property reference. */
export interface PropertyUsage {
  /** Referenced custom-property name, including `--`. */
  name: string;
  /** The fallback in `var(--name, fallback)`, when present. */
  fallback?: string;
  /** Source range of the reference, when known. */
  loc?: SourceSpan;
}

/** A custom-property assignment: `--name: value`. */
export interface PropertyAssignment {
  /** Assigned custom-property name, including `--`. */
  name: string;
  /** Authored declaration value. */
  value: string;
  /** Source range of the declaration, when known. */
  loc?: SourceSpan;
}

/** A custom-property assignment whose value contains unresolved host interpolation. */
export interface DynamicPropertyAssignment {
  /** Assigned custom-property name, including `--`. */
  name: string;
  /** Source range of the declaration, when known. */
  loc?: SourceSpan;
}

/** A declaration with a known property name and an unresolved interpolated value. */
export interface DynamicDeclaration {
  /** Authored property name. */
  name: string;
  /** Source range of the declaration, when known. */
  loc?: SourceSpan;
}

/** The value sites a stylesheet contains: custom-property assignments and `var(--…)` references. */
export interface CssValueSites {
  /** Custom-property declarations found in the source. */
  assignments: PropertyAssignment[];
  /** Unresolved assignments, omitted when none are found; their masked values aren't exposed. */
  dynamicAssignments?: DynamicPropertyAssignment[];
  /** Declarations with unresolved values, omitted when none are found. */
  dynamicDeclarations?: DynamicDeclaration[];
  /** Custom-property references found in declaration values. */
  usages: PropertyUsage[];
}

/** The kinds of record member a span can be keyed to. */
export type MemberKind =
  | "record"
  | "modifier"
  | "part"
  | "shadow-part"
  | "pseudo-element"
  | "property"
  | "function"
  | "animation"
  | "layer"
  | "state"
  | "condition";

/** One record in the index: its model entry plus source spans and the facts drift checks need. */
export interface RecordInfo {
  /** Parsed model record. */
  entry: CssDocEntry;
  /** The record's definition span (its base-class rule, else its doc comment). */
  span?: SourceSpan;
  /** The doc comment span (for diagnostics and directives). */
  docCommentSpan?: SourceSpan;
  /** First nonempty authored text before the comment's first tag, when present. */
  docPreludeSpan?: SourceSpan;
  /** Source-preserving doc-comment blocks, including unknown and disabled tags. */
  authoredDocTags?: readonly AuthoredDocTag[];
  /** The rule span (for definitions). */
  ruleSpan?: SourceSpan;
  /** Spans keyed by {@link memberKey}, e.g. `modifier:-color-secondary`, `property:--value`. */
  memberSpans: Map<string, SourceSpan>;
  /** Raw descriptors from CSS `@property` registrations, before authored documentation is merged. */
  cssPropertyRegistrations?: Map<
    string,
    { syntax?: string; syntaxSpan?: SourceSpan; inherits?: string; initialValue?: string }
  >;
  /** Descriptors registered anywhere in the stylesheet, for documented properties. */
  stylesheetPropertyRegistrations?: Map<
    string,
    { syntax?: string; inherits?: string; initialValue?: string }
  >;
  /** CSS scope occurrences; absent when the index was built without source CSS. */
  scopeOccurrences?: readonly ScopeOccurrence[];
  /** CSS media occurrences; absent when the source can't be analyzed as plain CSS. */
  mediaOccurrences?: readonly MediaOccurrence[];
  /** CSS container occurrences; absent when the source can't be analyzed as plain CSS. */
  containerOccurrences?: readonly ContainerOccurrence[];
  /** CSS supports occurrences; absent when the source can't be analyzed as plain CSS. */
  supportsOccurrences?: readonly SupportsOccurrence[];
  /** Modifier names authored via `@modifier` (used for drift detection). */
  authoredModifiers: Set<string>;
  /**
   * Parts authored via `@part`, keyed by derived name → original CSS selector.
   * Class parts store `.${name}`; attribute/ID/:host parts store their full selector.
   */
  authoredParts: Map<string, string>;
  /** Shadow-part names authored via `@csspart` (used for drift detection). */
  authoredShadowParts: Set<string>;
  /** The single-line span of each `@modifier` tag's own line in the doc comment, keyed by name. */
  authoredModifierLines: Map<string, SourceSpan>;
  /** The single-line span of each `@part` tag's own line in the doc comment, keyed by name. */
  authoredPartLines: Map<string, SourceSpan>;
  /** The concatenated selector text of the record's rules (used for drift detection). */
  selectorText: string;
  /** Individual source selectors, when source CSS is available. */
  selectorSources?: readonly string[];
  /** Class-based part identities collected from CSS before authored aliases are applied. */
  cssPartNames?: readonly string[];
  /** Distinct values seen for each property declared inside this record's rules. */
  propertyValues: Map<string, Set<string>>;
  /** Declarations that include reset-like keywords (`unset`/`initial`/`inherit`/`revert`). */
  resetValueUsages: Array<{
    /** Name of the declaration's property. */
    property: string;
    /** Authored declaration value. */
    value: string;
    /** Declaration range, when known. */
    span?: SourceSpan;
  }>;
}

/** A serializable snapshot of the index (the model plus its file), for tools that consume JSON. */
export interface CssDocManifest {
  /** Manifest format version. */
  version: 1;
  /** Source filename, when supplied. */
  file?: string;
  /** Model records in index order. */
  entries: CssDocEntry[];
}
