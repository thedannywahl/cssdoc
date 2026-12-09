import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

import { expect, test } from "vite-plus/test";

import { assertReleaseModelVersion } from "./check-model-release.mts";

test("stable releases reject preview model versions before publication", () => {
  expect(() => assertReleaseModelVersion("1.0.0", "1.0.0-preview.14")).toThrow(
    "stable release cannot publish a preview model schema",
  );
  expect(() => assertReleaseModelVersion("1.0.0-beta.1", "1.0.0-preview.14")).not.toThrow();
  expect(() => assertReleaseModelVersion("1.0.0", "1.0.0")).not.toThrow();
});

test("the release model check runs against the workspace candidate", () => {
  const result = spawnSync(process.execPath, [resolve("scripts/release/check-model-release.mts")], {
    encoding: "utf8",
  });

  expect(result.status).toBe(0);
  expect(result.stderr).toBe("");
});
