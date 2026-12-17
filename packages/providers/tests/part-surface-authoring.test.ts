import { expect, test } from "vite-plus/test";

import {
  partPseudoCompletionAt,
  partSurfaceCompletionAt,
  partSurfaceSubjectAt,
} from "../src/part-surface-authoring.ts";

test("pseudo subject completion does not cross a carriage-return line ending", () => {
  const comment = "/** @component card\r@pseudo \r  */";
  const offset = comment.indexOf("  */") + 1;

  expect(partPseudoCompletionAt(comment, offset)).toBeUndefined();
});

test("state subjects stay within their header and do not capture root states", () => {
  const comment = "/** @component card\r@cssstate :disabled\r@cssstate body:disabled - Note. */";
  const root = comment.indexOf(":disabled") + 2;
  const qualified = comment.indexOf("body:disabled") + 2;
  const prose = comment.indexOf("Note") + 2;

  expect(partSurfaceSubjectAt(comment, root, undefined, "cssstate")).toBeUndefined();
  expect(partSurfaceSubjectAt(comment, qualified, undefined, "cssstate")).toBe("body:disabled");
  expect(partSurfaceCompletionAt(comment, prose, undefined, "cssstate")).toBeUndefined();
});
