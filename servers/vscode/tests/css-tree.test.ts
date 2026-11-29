import { expect, test } from "vite-plus/test";

import * as cssTree from "../src/shims/css-tree.ts";

test("the bundled parser shim exposes working parser and identifier APIs", () => {
  const ast = cssTree.parse(".card { color: red }");
  expect(cssTree.generate(ast)).toBe(".card{color:red}");
  expect(cssTree.ident.decode(cssTree.ident.encode("hello world"))).toBe("hello world");
  expect(cssTree.tokenTypes.Ident).toBeTypeOf("number");
  const seen: string[] = [];
  cssTree.walk(ast, (node: { type: string }) => seen.push(node.type));
  expect(seen).toContain("Declaration");
  expect(cssTree.fork({})).toHaveProperty("parse");
});
