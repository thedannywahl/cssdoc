/**
 * Markdown-aware prose interpretation without a stylesheet parser.
 *
 * @module \@cssdoc/core/prose
 */
export {
  escapedInlineOpenerRanges,
  markdownCodeRanges,
  markdownSyntaxRanges,
  parseDocComment,
  parseDocCommentProse,
  unescapeInlineOpeners,
} from "./full-grammar.ts";
export { unclosedMarkdownFenceRange } from "./inline.ts";
export type { MarkdownSyntaxRange } from "./full-grammar.ts";
export { projectPrivateLinks } from "./prose/links.ts";
export type { PublicProseFragment, PublicProseProjection } from "./prose/links.ts";
export { markdownAutolinkRanges, sanitizeMarkdownLinks } from "./markdown-links.ts";
export { unsafeMarkdownLinkRanges } from "./markdown-links.ts";
export type { MarkdownLinkRange } from "./markdown-links.ts";
