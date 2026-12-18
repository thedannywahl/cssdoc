/// <reference path="./css-tree-tokenizer.d.ts" />

import { tokenize } from "css-tree/tokenizer";

/** Whether the entire input is exactly one token of the requested CSS token kind. */
export function isCssToken(input: string, tokenKind: number): boolean {
  let valid = false;
  let count = 0;
  tokenize(input, (kind, start, end) => {
    count++;
    valid = kind === tokenKind && start === 0 && end === input.length;
  });
  return count === 1 && valid;
}
