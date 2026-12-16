/// <reference path="./css-tree-tokenizer.d.ts" />

import { tokenTypes } from "css-tree/tokenizer";

import { isCssToken } from "./css-token.ts";

/** Whether the entire input is exactly one CSS identifier token. */
export function isCssIdentifier(input: string): boolean {
  return isCssToken(input, tokenTypes.Ident);
}
