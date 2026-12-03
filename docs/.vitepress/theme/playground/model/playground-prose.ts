import type { NamedRegExp } from "@cssdoc/regex";
import { MarkdownExit } from "markdown-exit";

import type { CaptureNames } from "../../../generated/regex-capture-names.ts";

/** Markdown renderer configured to keep playground prose free of raw HTML. */
const md = new MarkdownExit({ html: false, linkify: true });
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches HTML-escaped custom-property syntax types for MDN linking. */
const ESCAPED_VALUE_TYPE = /&lt;(?<type>[a-z][\w-]*)&gt;/gu as NamedRegExp<
  CaptureNames["theme/playground/model/playground-prose.ESCAPED_VALUE_TYPE"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Render inline playground prose without raw HTML. */
export const inline = (text?: string): string => (text ? md.renderInline(text) : "");

/** Render block playground prose without raw HTML. */
export const block = (text?: string): string => (text ? md.render(text) : "");

/** Link custom-property syntax types to their MDN reference pages. */
export function syntaxHtml(syntax: string, mdnUrlForType: (type: string) => string): string {
  const escaped = syntax.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return escaped.replaceAll(
    ESCAPED_VALUE_TYPE,
    (_match, type: string) =>
      `<a href="${mdnUrlForType(type)}" target="_blank" rel="noopener noreferrer">&lt;${type}&gt;</a>`,
  );
}
