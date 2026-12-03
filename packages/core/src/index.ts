/**
 * `@cssdoc/core` — a generic, framework-agnostic documentation extractor for CSS, in the shape of
 * TSDoc/TypeDoc: parse a small doc-comment grammar plus the CSS AST into a serializable model, then let
 * an emitter turn that model into whatever output you need (markdown, JSON, a component gallery).
 *
 * The core makes no assumptions about any project, class prefix, or framework. It:
 * - reads `/** … *\/` doc comments in the {@link parseDocComment | grammar} (`@component`, `@remarks`,
 *   `@modifier`, `@part`, `@property`/`@csspart`/`@cssstate`, `@example`, `@remarks`, and a
 *   `deprecated` tag), adopting the Custom Elements Manifest tag names where they exist;
 * - AST-extracts the machine facts (base class, `-modifier` families, sub-element parts, consumed and
 *   declared custom properties, deprecated-alias links) from the actual selectors — so they can't drift;
 * - returns a {@link CssDocEntry}[] model (one record per `@component`), plus a {@link toJson} helper.
 *
 * Build a project-specific emitter on top  — the way `typedoc-plugin-markdown` builds on TypeDoc's reflections.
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
export { parseDocComment } from "./full-grammar.ts";
export { isStandalonePartUnion, selectorPartClassNames, splitAstPartArg } from "./part-identity.ts";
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
