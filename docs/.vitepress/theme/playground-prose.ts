import { mdnUrlForType } from "@cssdoc/providers";
import type { NamedRegExp } from "@cssdoc/regex";
import { MarkdownExit } from "markdown-exit";

import type { CaptureNames } from "../generated/regex-capture-names.ts";

/** Markdown renderer configured to keep playground prose free of raw HTML. */
const md = new MarkdownExit({ html: false, linkify: true });
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches HTML-escaped custom-property syntax types for MDN linking. */
const ESCAPED_VALUE_TYPE = /&lt;(?<type>[a-z][\w-]*)&gt;/gu as NamedRegExp<
  CaptureNames["theme/playground-prose.ESCAPED_VALUE_TYPE"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Names the capture groups consumed by the syntax-type replacement callback. */
type SyntaxGroups = Record<
  CaptureNames["theme/playground-prose.ESCAPED_VALUE_TYPE"],
  string | undefined
>;

/** Render inline playground prose without raw HTML. */
export const inline = (text?: string): string => (text ? md.renderInline(text) : "");

/** Render block playground prose without raw HTML. */
export const block = (text?: string): string => (text ? md.render(text) : "");

/** Link custom-property syntax types to their MDN reference pages. */
export function syntaxHtml(syntax: string): string {
  const escaped = syntax.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return escaped.replaceAll(
    ESCAPED_VALUE_TYPE,
    (_match, _type: string, _offset: number, _input: string, { type }: SyntaxGroups) => {
      if (type === undefined) throw new Error("Property syntax is missing its type capture");
      return `<a href="${mdnUrlForType(type)}" target="_blank" rel="noopener noreferrer">&lt;${type}&gt;</a>`;
    },
  );
}
