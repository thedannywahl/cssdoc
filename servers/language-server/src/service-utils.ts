import { resolveParser, type CssParse } from "@cssdoc/dialects";
import {
  detectEmbeddedHost,
  projectCss,
  projectionDialect,
  type EmbeddedHost,
} from "@cssdoc/embedded";
import type { SourceSpan } from "@cssdoc/index";
import { LINE_ENDING as REGEX_LINE_ENDING } from "@cssdoc/regex";

import type { LspPosition, LspRange } from "./service-types.ts";

/** Returns a required named capture or throws when it did not participate. */
export function requiredCapture(value: string | undefined): string {
  if (value === undefined) {
    throw new Error("A required language-service regex capture did not participate");
  }
  return value;
}

/** Converts a document offset into a zero-based LSP position. */
export function positionAt(text: string, offset: number): LspPosition {
  const LINE_ENDING: RegExp = new RegExp(REGEX_LINE_ENDING, "gu");
  const upto = text.slice(0, offset).split(LINE_ENDING);
  return { line: upto.length - 1, character: upto.at(-1)!.length };
}

/** Builds a reusable offset-to-position mapper for a document. */
export function positionMapper(text: string): (offset: number) => LspPosition {
  const starts = [0];
  const endings = new RegExp(REGEX_LINE_ENDING, "gu");
  for (const match of text.matchAll(endings)) starts.push(match.index + match[0].length);
  return (offset) => {
    let low = 0;
    let high = starts.length;
    while (low + 1 < high) {
      const middle = Math.floor((low + high) / 2);
      if (starts[middle] <= offset) low = middle;
      else high = middle;
    }
    if (text[offset - 1] === "\r" && text[offset] === "\n") {
      return { line: low + 1, character: 0 };
    }
    return { line: low, character: offset - starts[low] };
  };
}

/** Builds an LSP range from document offsets. */
export function rangeOf(text: string, start: number, end: number): LspRange {
  return { start: positionAt(text, start), end: positionAt(text, end) };
}

/** Builds a one-based source span from document offsets. */
export function spanFromOffsets(text: string, start: number, end: number): SourceSpan {
  const s = positionAt(text, start);
  const e = positionAt(text, end);
  return {
    start: { line: s.line + 1, column: s.character + 1 },
    end: { line: e.line + 1, column: e.character + 1 },
  };
}

/** Language ids handled as CSS (the value/hygiene checks run on these). */
export const CSS_LANGUAGES: ReadonlySet<string> = new Set(["css", "scss", "less", "postcss"]);

/** Map an editor `languageId` to an embedded host, for docs whose path extension isn't decisive. */
export const hostForLanguageId = (languageId?: string): EmbeddedHost | undefined => {
  switch (languageId) {
    case "javascript":
    case "javascriptreact":
    case "typescript":
    case "typescriptreact":
      return "js";
    case "html":
    case "vue":
    case "svelte":
    case "astro":
      return "html";
    case "markdown":
    case "mdx":
      return "markdown";
    default:
      return undefined;
  }
};

/** Projects embedded CSS and selects its parser for authoring requests. */
export function embeddedAuthoring(
  text: string,
  path?: string,
  languageId?: string,
): { text: string; parse: CssParse } | undefined {
  const host = detectEmbeddedHost(path) ?? hostForLanguageId(languageId);
  if (!host) return undefined;
  const parse = resolveParser(projectionDialect(text, { host }));
  return { text: projectCss(text, { host }), parse };
}

/** Converts a zero-based LSP position into a document offset. */
export function offsetAt(text: string, position: LspPosition): number {
  let offset = 0;
  let line = 0;
  const endings = new RegExp(REGEX_LINE_ENDING, "gu");
  for (const match of text.matchAll(endings)) {
    if (line >= position.line) break;
    offset = match.index + match[0].length;
    line++;
  }
  if (line < position.line) offset = text.length;
  return offset + position.character;
}
