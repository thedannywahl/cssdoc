/// <reference path="./css-tree-tokenizer.d.ts" />

import { tokenize, tokenTypes } from "css-tree/tokenizer";

/** Whether the entire input is exactly one CSS identifier token. */
export function isCssIdentifier(input: string): boolean {
  let valid = false;
  let count = 0;
  tokenize(input, (kind, start, end) => {
    count++;
    valid = kind === tokenTypes.Ident && start === 0 && end === input.length;
  });
  return count === 1 && valid;
}
