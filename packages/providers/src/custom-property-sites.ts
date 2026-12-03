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

/**
 * Finds the first argument of each CSS `var()` function, excluding strings and comments.
 *
 * @param css - CSS or an offset-preserving embedded CSS projection.
 * @returns Referenced property names and source offsets.
 */
export function customPropertyReferenceSites(css: string): CustomPropertyReferenceSite[] {
  const sites: CustomPropertyReferenceSite[] = [];
  let expectsName = false;
  let candidate: CustomPropertyReferenceSite | undefined;
  tokenize(css, (type, start, end) => {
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
