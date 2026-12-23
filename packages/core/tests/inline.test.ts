import { expect, test } from "vite-plus/test";

import {
  scanInlineMetadata,
  scanInlineTagCandidatesOutsideCode,
  scanInlineTags,
  scanSelectorHeaderMetadata,
} from "../src/inline.ts";

test("inline and header scanners enforce their distinct tag scopes", () => {
  const text = "{@link button} {@deprecated} {@component button}";

  expect(scanInlineTags(text).map(({ tag }) => tag)).toEqual(["link"]);
  expect(scanInlineMetadata(text).map(({ tag }) => tag)).toEqual(["link", "deprecated"]);
});

test("all inline scanners ignore incomplete delimiters and find full openers", () => {
  const text = "{x} {@link button} { @ {@";

  expect(scanInlineTags(text).map(({ tag }) => tag)).toEqual(["link"]);
  expect(scanSelectorHeaderMetadata(text).map(({ tag }) => tag)).toEqual(["link"]);
  expect(scanInlineTagCandidatesOutsideCode(text, []).map(({ name }) => name)).toEqual(["link"]);
});
