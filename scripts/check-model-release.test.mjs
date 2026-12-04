import { expect, test } from "vite-plus/test";

import { assertReleaseModelVersion } from "./check-model-release.mts";

test("stable releases reject preview model versions before publication", () => {
  expect(() => assertReleaseModelVersion("1.0.0", "1.0.0-preview.14")).toThrow(
    "stable release cannot publish a preview model schema",
  );
  expect(() => assertReleaseModelVersion("1.0.0-beta.1", "1.0.0-preview.14")).not.toThrow();
  expect(() => assertReleaseModelVersion("1.0.0", "1.0.0")).not.toThrow();
});
