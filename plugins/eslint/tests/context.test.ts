import { expect, test } from "vite-plus/test";

import { ruleContext } from "../src/rules/context.ts";
import { docCommentsRule } from "../src/rules/doc-comments.ts";

test.each([
  null,
  {},
  { options: [], report: (): undefined => undefined, sourceCode: { text: 1 } },
  {
    options: [],
    report: (): undefined => undefined,
    sourceCode: { text: "", getLocFromIndex: () => ({}) },
    cwd: 1,
  },
])("rejects malformed ESLint rule contexts", (context) => {
  expect(() => ruleContext(context)).toThrow(
    "cssdoc rules require a text source and report callback",
  );
});

test("rejects embedded linting without an ESTree program or parser comments", () => {
  const context = {
    options: [],
    cwd: "/cssdoc-no-project",
    sourceCode: { text: "", getLocFromIndex: () => ({ line: 1, column: 0 }) },
    report: (): undefined => undefined,
  };
  const visitor = docCommentsRule("error").create(context);

  expect(() => {
    Reflect.apply(visitor.Program, undefined, [null]);
  }).toThrow("requires an ESTree program");
  expect(() => {
    Reflect.apply(visitor.Program, undefined, [{ type: "Program" }]);
  }).toThrow("requires parser comments");

  const invalidComments = docCommentsRule("error").create({
    ...context,
    sourceCode: { ...context.sourceCode, getAllComments: () => null },
  });

  expect(() => {
    Reflect.apply(invalidComments.Program, undefined, [{ type: "Program" }]);
  }).toThrow("parser comments must be an array");
});
