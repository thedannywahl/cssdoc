import { expect, test } from "vite-plus/test";

import { scanInlineMetadata, scanInlineTags } from "../src/inline.ts";

test("inline and header scanners enforce their distinct tag scopes", () => {
  const text = "{@link button} {@deprecated} {@component button}";

  expect(scanInlineTags(text).map(({ tag }) => tag)).toEqual(["link"]);
  expect(scanInlineMetadata(text).map(({ tag }) => tag)).toEqual(["link", "deprecated"]);
});
