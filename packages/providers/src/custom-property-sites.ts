import { ident } from "css-tree";

import { tokenize, tokenTypes } from "./css-tokenizer.ts";

/** A custom-property reference and its UTF-16 source offset. */
export interface CustomPropertyReferenceSite {
  /** Decoded CSS custom-property name. */
  name: string;
  /** Offset of the property name. */
  start: number;
}

/** Identifies a CSS var function token. */
function isVarFunction(css: string, type: number, start: number, end: number): boolean {
  return (
    type === tokenTypes.Function && ident.decode(css.slice(start, end - 1)).toLowerCase() === "var"
  );
}

/** Tokenizes dialect line comments as whitespace without consuming later lines as CSS tokens. */
function tokenizeReferences(
  css: string,
  lineComments: boolean,
  visit: (type: number, start: number, end: number) => void,
): void {
  if (!lineComments) {
    tokenize(css, visit);
    return;
  }
  const lineComment = new Error("line comment");
  let offset = 0;
  while (offset < css.length) {
    const segmentOffset = offset;
    const state = { nextOffset: offset };
    try {
      tokenize(css.slice(segmentOffset), (type, relativeStart, relativeEnd) => {
        const start = relativeStart + segmentOffset;
        const end = relativeEnd + segmentOffset;
        if (type === tokenTypes.Delim && css[start] === "/" && css[start + 1] === "/") {
          state.nextOffset = start + 2;
          while (
            state.nextOffset < css.length &&
            css[state.nextOffset] !== "\n" &&
            css[state.nextOffset] !== "\r" &&
            css[state.nextOffset] !== "\f"
          ) {
            state.nextOffset++;
          }
          // Stop before malformed comment contents can consume tokens on subsequent lines.
          throw lineComment;
        }
        visit(type, start, end);
      });
      return;
    } catch (error) {
      if (error !== lineComment) throw error;
      offset = state.nextOffset;
    }
  }
}

/**
 * Finds the first argument of each CSS `var()` function, excluding strings and comments.
 *
 * @param css - CSS or an offset-preserving embedded CSS projection.
 * @param lineComments - Whether the dialect supports `//` comments.
 * @returns Referenced property names and source offsets.
 */
export function customPropertyReferenceSites(
  css: string,
  lineComments = false,
): CustomPropertyReferenceSite[] {
  const sites: CustomPropertyReferenceSite[] = [];
  let expectsName = false;
  let candidate: CustomPropertyReferenceSite | undefined;
  tokenizeReferences(css, lineComments, (type, start, end) => {
    if (type === tokenTypes.WhiteSpace || type === tokenTypes.Comment) return;
    if (candidate) {
      if (type === tokenTypes.Comma || type === tokenTypes.RightParenthesis) sites.push(candidate);
      candidate = undefined;
    }
    if (expectsName && type === tokenTypes.Ident) {
      const name = ident.decode(css.slice(start, end));
      if (name.startsWith("--")) candidate = { name, start };
    }
    expectsName = isVarFunction(css, type, start, end);
  });
  return sites;
}
