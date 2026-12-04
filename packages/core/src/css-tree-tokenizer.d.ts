declare module "css-tree/tokenizer" {
  export { tokenize, tokenTypes } from "css-tree";
}

declare module "css-tree/utils" {
  export { ident, string } from "css-tree";
}

declare module "css-tree/selector-parser" {
  import { parse } from "css-tree";
  export default parse;
}
