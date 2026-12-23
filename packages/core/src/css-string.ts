/// <reference path="./css-tree-tokenizer.d.ts" />
// Subpath imports keep `@cssdoc/core/lite` off css-tree's lexer and bundled syntax data.
import { tokenize, tokenTypes } from "css-tree/tokenizer";
import { string as cssString } from "css-tree/utils";

import { isBackslashEscaped } from "./backslash-escape.ts";

/** Reads a single complete CSS string token, allowing surrounding whitespace and comments. */
export function parseCssString(input: string): string | undefined {
  let value: string | undefined;
  let invalid = false;
  tokenize(input, (kind, from, to) => {
    if (kind === tokenTypes.WhiteSpace || kind === tokenTypes.Comment) return;
    if (kind !== tokenTypes.String || value !== undefined) {
      invalid = true;
      return;
    }
    const token = input.slice(from, to);
    const quote = token[0];
    if (token.length < 2 || token.at(-1) !== quote || isBackslashEscaped(token, token.length - 1)) {
      invalid = true;
      return;
    }
    value = cssString.decode(token);
  });
  return invalid ? undefined : value;
}
