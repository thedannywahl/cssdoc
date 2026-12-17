/**
 * `@cssdoc/core` — a generic, framework-agnostic documentation extractor for CSS, in the shape of
 * TSDoc/TypeDoc: parse a small doc-comment grammar plus the CSS AST into a serializable model, then let
 * an emitter turn that model into whatever output you need (markdown, JSON, a component gallery).
 *
 * The core makes no assumptions about any project, class prefix, or framework. It:
 * - reads `/** … *\/` doc comments in the {@link parseDocComment | grammar} (`@component`, `@remarks`,
 *   `@modifier`, `@part`, `@property`/`@csspart`/`@cssstate`, `@example`, and a
 *   `deprecated` tag), adopting the Custom Elements Manifest tag names where they exist;
 * - AST-extracts the machine facts (base class, `-modifier` families, sub-element parts, consumed and
 *   declared custom properties, deprecated-alias links) from the actual selectors — so they can't drift;
 * - returns a {@link CssDocEntry}[] model (one record per configured record-opening tag), plus a {@link toJson} helper.
 *
 * Build a project-specific emitter on top  — the way `typedoc-plugin-markdown` builds on TypeDoc's reflections.
 *
 * ## Parsing comments without CSS
 *
 * Import `parseDocComment` from `@cssdoc/core/lite` to inspect complete or unframed comments
 * without loading a stylesheet parser. Blocks include unknown and disabled tags and UTF-16 offsets;
 * `blockSourceRange` maps offsets back to the input, preserving line endings and whitespace. The
 * lite entry treats prose as plain text.
 *
 * `@cssdoc/core/prose` provides Markdown-aware parsing without a stylesheet parser. `scanInlineTags`
 * finds enabled inline tags with offsets, `parseInlineLink` decodes labels and validates external
 * URLs, and `parseReference` validates reference framing. Use `@cssdoc/index` to resolve references
 * against a project scope.
 *
 * ## Schemas and serialization
 *
 * `toJson` emits a versioned snapshot. `cssDocSchema` and `cssDocEntrySchema` provide static
 * draft-07 schemas for a snapshot and a single entry from the main or lite entry. Runtime validators
 * are available separately from `@cssdoc/core/schema`. Use an emitter or the index's public
 * projection for cross-record link projection. Typed custom-block snapshots require
 * `@cssdoc/json`, which validates their portable contracts before export.
 *
 * After editing `packages/core/src/schema.ts`, run `vp run @cssdoc/core#sync:model-schema`.
 *
 * ## Custom media
 *
 * `buildCustomMediaDeclarations` derives declarations from structure profile references in a
 * model. `compileCustomMediaDeclarations` parses CSS and builds them in one step. Both accept a
 * `resolveValue` callback for profile values.
 *
 * @example
 * ```ts
 * import { parseCssDocs, toJson } from "@cssdoc/core";
 *
 * const model = parseCssDocs(cssWithDocComments);
 * writeFileSync("css-docs.json", toJson(model));
 * ```
 *
 * @module \@cssdoc/core
 */
// The full surface adds PostCSS-based parsing and AST helpers to `@cssdoc/core/lite`.
// Consumers who never parse should use the lite entry to keep PostCSS out of their bundle.
export * from "./lite.ts";
export { assertCustomBlockContracts } from "./custom-block-validation.ts";
export { createCustomBlockProfileSchema } from "./custom-block-profile.ts";
export { parseDocComment } from "./full-grammar.ts";
export {
  hasDynamicAtRulePrelude,
  hasDynamicDeclarationName,
  hasDynamicDeclarationValue,
  hasDynamicInterpolation,
  validateInterpolationRanges,
} from "./interpolation.ts";
export {
  dynamicModifierFamilies,
  dynamicPartFamilies,
  dynamicPartModifierFamilies,
  staticSelectorForRule,
} from "./interpolated-selector.ts";
export {
  isStandalonePartUnion,
  selectorElements,
  selectorPartClassNames,
  selectorPartFamilyName,
  splitAstPartArg,
} from "./part-identity.ts";
export { selectorClassNames } from "./selector-classes.ts";
export { selectorModifiers } from "./selector-modifiers.ts";
export { rootCompound } from "./parse/scope.ts";
export { partPseudoOccurrences } from "./parse/part-pseudos.ts";
export { partStateOccurrences } from "./parse/part-states.ts";
export { partModifierOccurrences } from "./parse/part-modifiers.ts";
export {
  containsStyleRule,
  isCssDocComment,
  parseCssDocs,
  parseCssDocsWithPartNames,
  readCssPropertyDescriptors,
} from "./parse.ts";
export { ampStaysAtScope, scopeMatchesBase, scopePreludeBase } from "./parse.ts";
export { mergeInheritedEntry } from "./inheritance.ts";
export { compileCustomMediaDeclarations } from "./compile.ts";
export type { CompileCustomMediaOptions } from "./compile.ts";
export { segmentCssDocRecords } from "./record-segments.ts";
export type { CssDocRecordSegment } from "./record-segments.ts";
