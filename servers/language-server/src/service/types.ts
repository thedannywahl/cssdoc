import type { CssDocConfiguration } from "@cssdoc/core";
import type { CssDocIndex, ReferenceLookup } from "@cssdoc/index";
import type {
  HoverReferenceContext,
  ResolvedNaming,
  RuleOptions,
  RuleSeverities,
  RuleSeveritiesByTag,
} from "@cssdoc/providers";

/** A 0-based LSP position. */
export interface LspPosition {
  /** Zero-based line number. */
  line: number;
  /** Zero-based UTF-16 code-unit offset within the line. */
  character: number;
}
/** A semantic token: position, length, token type, and modifiers. */
export interface LspSemanticToken {
  /** Zero-based line number. */
  line: number;
  /** Zero-based UTF-16 code-unit offset within the line. */
  startCharacter: number;
  /** Token length in UTF-16 code units. */
  length: number;
  /** Token type index in the server's legend. */
  tokenType: number;
  /** Bit set of modifier indexes in the server's legend. */
  tokenModifiers: number;
}

/** An LSP range. */
export interface LspRange {
  /** Inclusive start position. */
  start: LspPosition;
  /** Exclusive end position. */
  end: LspPosition;
}
/** A completion item. */
export interface LspCompletion {
  /** Label shown in the completion list. */
  label: string;
  /** LSP completion kind, when known. */
  kind?: 14;
  /** Additional completion detail, when available. */
  detail?: string;
  /** Documentation shown with the completion, when available. */
  documentation?: string;
  /** Whether the suggested item is deprecated. */
  deprecated?: boolean;
  /** Text used to order the completion, when supplied. */
  sortText?: string;
  /** Text and range to replace when the completion is accepted. */
  textEdit?: {
    /** Range replaced by the completion. */
    range: LspRange;
    /** Text inserted in place of the range. */
    newText: string;
  };
}
/** Hover content. */
export interface LspHover {
  /** Markdown content shown on hover. */
  contents: string;
}
/** A definition location (uri from the index's file). */
export interface LspLocation {
  /** Document URI, when available from the index. */
  uri?: string;
  /** Range of the definition. */
  range: LspRange;
}
/** A diagnostic; `data.replace` carries a quick-fix replacement when available. */
export interface LspDiagnostic {
  /** Range where the issue was found. */
  range: LspRange;
  /** Human-readable issue description. */
  message: string;
  /** LSP severity: 1 for an error, 2 for a warning. */
  severity: 1 | 2;
  /** Rule identifier, when available. */
  code?: string;
  /** Link to documentation for a catalog diagnostic. */
  codeDescription?: { href: string };
  /** Additional data used to create a quick fix. */
  data?: {
    /** Replacement text for the diagnostic range, when a fix is available. */
    replace?: string;
  };
}
/** A code action (a single-edit quick fix). */
export interface LspCodeAction {
  /** Label shown for the action. */
  title: string;
  /** Edit applied to the current document. */
  edit: {
    /** Range replaced by the edit. */
    range: LspRange;
    /** Replacement text. */
    newText: string;
  };
}
/** An inlay hint: label and position in the document. */
export interface LspInlayHint {
  /** Position where the hint appears. */
  position: LspPosition;
  /** Label displayed for the hint. */
  label: string;
  /** LSP hint kind: 1 for type, 2 for parameter. */
  kind?: 1 | 2; // 1 = type, 2 = parameter
  /** Additional information shown on hover, when available. */
  tooltip?: string;
}

/**
 * One config scope: a documented-CSS index plus the `cssdoc.json` settings that govern it. A workspace
 * may have several (e.g. a monorepo with a `cssdoc.json` per package, each with its own convention).
 */
export interface ConfigScope {
  /** The directory of the governing `cssdoc.json` (`""` for the default/no-config scope). */
  dir: string;
  /** Workspace folder containing this scope, when one was provided by the client. */
  workspaceRoot?: string;
  /** Whether this scope has no governing project and must use the current document alone. */
  perFileOnly?: boolean;
  /** The configuration (for rebuilding a CSS-doc index from unsaved editor text). */
  configuration?: CssDocConfiguration;
  index: CssDocIndex;
  /** Source indexes retaining each file’s URI and local spans, loaded only for definition requests. */
  definitionIndexes?: () => Iterable<CssDocIndex>;
  /** Source-qualified indexes linked against the current unsaved host document. */
  selectorIndexes?: (path: string, source: string) => Iterable<CssDocIndex>;
  /**
   * The index used for sibling/cross-component recognition — this scope's own records plus any declared
   * `providers`' components. Defaults to {@link ConfigScope.index}. (Kept separate from `index` so the
   * value graph for `var()` resolution stays on the real, span-carrying scope index.)
   */
  siblingIndex?: CssDocIndex;
  /** Source-aware project context for an open document's authoring diagnostics. */
  lintContext?: (
    path: string | undefined,
    source: string,
    index: CssDocIndex,
  ) => { siblingIndex: CssDocIndex; referenceLookup: ReferenceLookup; complete: boolean };
  /** Project-aware destinations and original scopes for hover references. */
  hoverReferences?: () => HoverReferenceContext;
  /** Whether configured provider records are complete enough to report definitive misses. */
  providerScopeComplete?: boolean;
  /** A provider component's doc-page URL, from its `baseHref` (for cross-links). */
  providerHref?: (className: string) => string | undefined;
  severities: RuleSeverities;
  /** Resolve rule severities for a document path, including file overrides. */
  severitiesForFile?: (path: string) => RuleSeverities;
  /** Resolve tag-scoped rule severities for a document path. */
  tagSeveritiesForFile?: (path: string) => RuleSeveritiesByTag;
  /** Tag-scoped rule severities when no document path is available. */
  tagSeverities?: RuleSeveritiesByTag;
  ruleOptions?: RuleOptions;
  /** Resolve lint-only policies for a document path, including file overrides. */
  lintPolicyForFile?: (path: string) => {
    ruleOptions: RuleOptions;
    naming: ResolvedNaming;
  };
  membership?: NonNullable<RuleOptions["membership"]>;
  naming: ResolvedNaming;
  /** Class names exempt from the `structure-unknown-selector` rule. */
  structureIgnore?: readonly string[];
}
