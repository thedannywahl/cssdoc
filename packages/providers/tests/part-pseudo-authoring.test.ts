import { expect, test } from "vite-plus/test";

import { partPseudoCompletionAt } from "../src/part-pseudo-authoring.ts";

test("pseudo subject completion does not cross a carriage-return line ending", () => {
  const comment = "/** @component card\r@pseudo \r  */";
  const offset = comment.indexOf("  */") + 1;

  expect(partPseudoCompletionAt(comment, offset)).toBeUndefined();
});
