/**
 * `@cssdoc/providers` — the host-agnostic language-service core. It exposes diagnostics (author-side
 * hygiene and consumer-side usage), completions, hover, and definitions over a `@cssdoc/index`, built
 * from modular aspect modules. Every adapter — the Stylelint and ESLint plugins, and the language
 * server — is a thin translation of these into its host's API.
 *
 * `highlightDocComment` in `@cssdoc/providers/highlighting` reports source-mapped tags, header
 * arguments, dividers, inline tags, protected code, and Markdown constructs in Markdown-mode prose.
 * Structure and directive tokens use the shared CSS tokenizer.
 *
 * `hoverForClass` accepts a reference render context for destinations and provider prefixes.
 * Pass the project's `lookupFor` for inherited prose and select `view: "author"` to include
 * internal records and labeled private guidance. Public view omits private content.
 *
 * `@cssdoc/lint-core` adapts providers for standalone linting. Hosts with a loaded config can use
 * `lintOptionsForFile(config, path, hostOptions)` to apply file overrides before host options.
 * Editors holding source and sibling indexes can use `lintIndexedCssDocs` with resolved policy.
 *
 * @module \@cssdoc/providers
 */
export type { HoverReferenceContext } from "./aspects/record-hover.ts";

export * from "./types.ts";
export * from "./syntax.ts";
export {
  highlightDirectives,
  highlightDocComment,
  type DirectiveHighlight,
  type DocHighlight,
} from "./highlighting.ts";
export { linkSyntax, mdnUrlForType } from "./mdn.ts";
export {
  applyDirectives,
  completeDirectiveTags,
  parseDirectives,
  type DirectiveTagCompletion,
} from "./directives.ts";
export { modifier } from "./aspects/modifier.ts";
export {
  cssPart,
  elementUsage,
  part,
  partUsage,
  record,
  releaseStageCompletions,
  selectorDefines,
  stateUsage,
} from "./aspects.ts";
export { customProperty } from "./aspects/custom-property.ts";
export { func } from "./aspects/function.ts";

/** The aspect names covered, in a stable order (the extension point for future aspects). */
export const ASPECTS = [
  "record",
  "modifier",
  "part",
  "css-part",
  "custom-property",
  "structure",
  "function",
  "state",
  "condition",
] as const;

export {
  lintModel,
  checkPropertyAssignments,
  checkClassUsage,
  checkPropertyUsage,
} from "./lint.ts";
export { completeClasses, completeCustomProperties, completeFunctions } from "./completion.ts";
export {
  completeCustomBlockMetadata,
  type CustomBlockMetadataCompletion,
} from "./custom-block-completion.ts";
export {
  completeCustomBlockValue,
  type CustomBlockValueCompletion,
  type CustomBlockValueSuggestion,
} from "./custom-block-value-completion.ts";
export { hoverForCustomBlock } from "./custom-block-hover.ts";
export {
  hoverForClass,
  hoverForCustomProperty,
  hoverForFunction,
  hoverForSelectorContext,
} from "./hover.ts";
export { selectorContextTarget, type SelectorContextTarget } from "./selector-context.ts";
export {
  PART_SURFACE_TAGS,
  completePartModifierSubjects,
  completePartPseudoSubjects,
  completePartStateSubjects,
  definitionForPartPseudo,
  definitionForPartSurface,
  hoverForPartPseudo,
  hoverForPartSurface,
  partPseudoCompletionAt,
  partPseudoSubjectAt,
  partSurfaceCompletionAt,
  partSurfaceSubjectAt,
} from "./part-surface-authoring.ts";
export {
  definitionForClass,
  definitionForCustomProperty,
  definitionForFunction,
  definitionForSelectorContext,
} from "./definition.ts";
export {
  customPropertyReferenceSites,
  type CustomPropertyReferenceSite,
} from "./custom-property-sites.ts";
export {
  checkUndocumentedSelectorReferences,
  type UndocumentedSelectorReference,
} from "./undocumented-selector.ts";
