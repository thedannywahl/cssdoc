import { expect, test } from "vite-plus/test";

import { analyzeDocCommentHeader } from "../src/structure-boundaries.ts";

test("non-CSS headers ignore top-level quotes but preserve nested strings and comments", () => {
  const unbalancedQuote = "name' - detail";

  expect(analyzeDocCommentHeader(unbalancedQuote, 0, false)?.proseStart).toBe(
    unbalancedQuote.indexOf("detail"),
  );
  expect(analyzeDocCommentHeader(unbalancedQuote, 0, true)).toBeUndefined();

  for (const header of ['name[" - hidden"] - detail', "name /* - hidden */ - detail"]) {
    expect(analyzeDocCommentHeader(header, 0, false)?.proseStart).toBe(header.indexOf("detail"));
  }
});
