import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test, vi } from "vite-plus/test";

/** The docs package root, which `vp run @cssdoc/docs#…` tasks use as their working directory. */
const docsDir = fileURLToPath(new URL("../../", import.meta.url));

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

/** Load the version config as if the process started in `cwd`. */
async function versionsFrom(cwd: string) {
  vi.resetModules();
  vi.spyOn(process, "cwd").mockReturnValue(cwd);
  const versions = await import("../../.vitepress/config/versions.ts");
  return versions;
}

test("version sources resolve from the docs package directory", async () => {
  const { latestDocsDir, versionsConfig } = await versionsFrom(docsDir);

  expect(versionsConfig.sources).toBe("current");
  expect(versionsConfig.archive).toBe("archive");
  expect(latestDocsDir).toBe(resolve(docsDir, "current"));
});

test("version sources resolve from the repository root", async () => {
  const { versionsConfig } = await versionsFrom(resolve(docsDir, ".."));

  expect(versionsConfig.sources).toBe(join("docs", "current"));
  expect(versionsConfig.archive).toBe(join("docs", "archive"));
});
