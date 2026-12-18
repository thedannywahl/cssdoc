/**
 * CSS selector and query identity normalization.
 *
 * @module \@cssdoc/core/selectors
 */
export {
  asciiLower,
  explicitModifierTarget,
  identifierKey,
  matchSelectorSubject,
  modifiersMatchingSelector,
  scopeKey,
  selectorKey,
  type SelectorKey,
  type SelectorMemberKind,
  type SelectorSubjectMatch,
} from "./selector-normalization.ts";
export { classSelector } from "./selector-identity.ts";
export {
  partModifierKey,
  resolvePartModifierSubject,
  type PartModifierResolution,
} from "./part-modifier-identity.ts";
export {
  indeterminatePreludeKeys,
  queryKey,
  supportsKey,
  type QueryKey,
  type SupportsKey,
} from "./query-normalization.ts";
export {
  partPseudoKey,
  partPseudoSelector,
  partPseudoSurfaces,
  partSurfaceKey,
  resolvePartPseudoSubject,
  type PartPseudoResolution,
} from "./part-pseudo-identity.ts";
export {
  partStateKey,
  partStateSelector,
  partStateSurfaces,
  resolvePartStateSubject,
  type PartStateResolution,
} from "./part-state-identity.ts";
export { standaloneSelectorInterpolations } from "./interpolation-selector-context.ts";
