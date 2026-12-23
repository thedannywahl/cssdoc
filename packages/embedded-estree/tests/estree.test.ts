import { expect, test } from "vite-plus/test";

import { nodeRange, templateElements, walkEstree } from "../src/estree.ts";

test("reads template elements only when both arrays are present", () => {
  expect(templateElements({ type: "TemplateLiteral", quasis: [] })).toBeUndefined();
  expect(templateElements({ type: "TemplateLiteral", expressions: [] })).toBeUndefined();
  expect(templateElements({ type: "TemplateLiteral", quasis: [null], expressions: [] })).toEqual({
    quasis: [null],
    expressions: [],
  });
});

test("reads only complete parser-provided ranges", () => {
  expect(nodeRange({ type: "Identifier", range: [4, 9] })).toEqual({ start: 4, end: 9 });
  expect(nodeRange({ type: "Identifier", range: [4, "9"] })).toBeUndefined();
  expect(nodeRange({ type: "Identifier" })).toBeUndefined();
});

test("walks shared parser nodes once without following parent cycles", () => {
  const identifier = { type: "Identifier", name: "size" };
  const program = {
    type: "Program",
    body: [identifier, identifier],
    parent: identifier,
  };
  const visited: string[] = [];

  walkEstree(program, (node) => visited.push(node.type));

  expect(visited).toEqual(["Program", "Identifier"]);
});
