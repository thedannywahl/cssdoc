import { literalMarkdownText } from "@cssdoc/core";
import { markdownCodeRanges, unescapeInlineOpeners } from "@cssdoc/core/prose";
import {
  ASTERISK_CHAR,
  BACKTICK_CHAR,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  DOLLAR_CHAR,
  GREATER_THAN_CHAR,
  LESS_THAN_CHAR,
  LINE_ENDING as REGEX_LINE_ENDING,
  LINE_FEED_CHAR,
  PAREN_CLOSE_CHAR,
  PAREN_OPEN_CHAR,
  UNDERSCORE_CHAR,
} from "@cssdoc/regex";

import { linkSyntax, specUrlForType } from "../mdn.ts";

/** Render a `@property` syntax descriptor with each `<type>` linked to its MDN reference page. */
export const linkedSyntax = (syntax: string): string => {
  const linked = linkSyntax(syntax, (type, url) => {
    const mdn = `${BRACKET_OPEN_CHAR}${BACKTICK_CHAR}${LESS_THAN_CHAR}${type}${GREATER_THAN_CHAR}${BACKTICK_CHAR}${BRACKET_CLOSE_CHAR}${PAREN_OPEN_CHAR}${url}${PAREN_CLOSE_CHAR}`;
    const spec = specUrlForType(type);
    return spec ? `${mdn} ([spec](${spec}))` : mdn;
  });
  return linked === syntax ? `${BACKTICK_CHAR}${syntax}${BACKTICK_CHAR}` : linked; // no `<type>` to link → plain code span
};

/** Wraps text in a Markdown inline-code span. */
export const codeSpan = (text: string): string => `${BACKTICK_CHAR}${text}${BACKTICK_CHAR}`;
/** Escapes authored HTML outside Markdown code spans and blocks. */
export function escapeHoverProse(text: string): string {
  if (!text.includes(LESS_THAN_CHAR)) return text;
  let result = "";
  let cursor = 0;
  for (const range of markdownCodeRanges(text)) {
    result += text.slice(cursor, range.start).replaceAll(LESS_THAN_CHAR, "&lt;");
    result += text.slice(range.start, range.end);
    cursor = range.end;
  }
  return result + text.slice(cursor).replaceAll(LESS_THAN_CHAR, "&lt;");
}

/** Escapes an authored value inserted inside generated HTML. */
export function escapeHoverHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Matches line endings when formatting hover prose. */
const LINE_ENDING: RegExp = new RegExp(REGEX_LINE_ENDING, "gu");
/** Escapes plain prose for Markdown hover while preserving line breaks. */
export const plainHoverProse = (text: string): string =>
  literalMarkdownText(unescapeInlineOpeners(text, "plain")).replaceAll(
    LINE_ENDING,
    `  ${LINE_FEED_CHAR}`,
  );
/** Wraps a label in Markdown bold markers. */
export const bold = (text: string): string =>
  `${ASTERISK_CHAR.repeat(2)}${text}${ASTERISK_CHAR.repeat(2)}`;
/** Formats a VS Code codicon reference. */
export const codicon = (name: string): string =>
  `${DOLLAR_CHAR}${PAREN_OPEN_CHAR}${name}${PAREN_CLOSE_CHAR}`;
/** Formats an optional description after a separator. */
export const dash = (d?: string): string => (d ? ` — ${escapeHoverProse(d)}` : "");
/** Marks an explicitly requested hover section with no content. */
export const emptySection: string = `${UNDERSCORE_CHAR}—${UNDERSCORE_CHAR}`;
