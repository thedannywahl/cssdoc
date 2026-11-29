import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

test("the published executable delegates to the CLI and exposes its commands", () => {
  const bin = fileURLToPath(new URL("../bin/cssdoc.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [bin, "--help"], { encoding: "utf8" });
  expect(result.status).toBe(0);
  expect(result.stdout).toContain("lint");
  expect(result.stdout).toContain("Usage:");
});
