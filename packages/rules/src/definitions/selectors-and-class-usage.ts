/** Reference descriptions for selectors-and-class-usage rules. */
export const SELECTORS_AND_CLASS_USAGE = {
  "component-name-case": "Component class names must match the configured naming convention.",
  "undocumented-template-selector":
    "A local component template used as a selector must have a documentation record. This check requires a parser-backed JavaScript host.",
  "conflicting-global-modifier":
    "Component modifiers conflicting with global modifier definitions must be resolved.",
  "deprecated-modifier": "A consumer uses a deprecated modifier.",
  "disallowed-element":
    "A component is applied to an HTML element outside its `@element` allow-list.",
  "part-name-case": "Part name must match the configured naming convention.",
  "unknown-modifier": "Applied or referenced modifier isn't documented for the component.",
  "unknown-part": "Applied or referenced part isn't documented for the component.",
  "unknown-state": "Applied or referenced pseudo-class state isn't documented for the component.",
  "unknown-element": "An `@element` name isn't a known element or a valid custom element name.",
  "obsolete-element": "An `@element` name is obsolete in the web platform.",
  "ambiguous-surface":
    "A valid authored surface subject matches more than one AST-derived surface.",
  "invalid-surface-subject":
    "An AST-backed surface tag has a subject that doesn't match its required syntax.",
  "modifier-guidance-mismatch":
    "Modifier guidance conflicts with the modifier's documented interaction or scope.",
  "surface-not-found": "A valid authored surface subject has no matching AST-derived surface.",
} as const;
