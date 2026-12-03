/**
 * `@cssdoc/providers` — the host-agnostic language-service core. It exposes diagnostics (author-side
 * hygiene and consumer-side usage), completions, hover, and definitions over a `@cssdoc/index`, built
 * from modular aspect modules. Every adapter — the Stylelint and ESLint plugins, and the language
 * server — is a thin translation of these into its host's API.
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
export { hoverForClass, hoverForCustomProperty, hoverForFunction } from "./hover.ts";
export {
  definitionForClass,
  definitionForCustomProperty,
  definitionForFunction,
} from "./definition.ts";
export {
  customPropertyReferenceSites,
  type CustomPropertyReferenceSite,
} from "./custom-property-sites.ts";
