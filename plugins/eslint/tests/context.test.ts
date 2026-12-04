import { expect, test } from "vite-plus/test";

import { ruleContext } from "../src/rules/context.ts";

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
