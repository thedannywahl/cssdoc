import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { generateApi } from "../../scripts/generate-api.mts";

vi.mock(import("node:child_process"), async (importOriginal) => {
  const original = { ...(await importOriginal()) };
  Object.defineProperty(original, "execFileSync", { value: vi.fn<typeof execFileSync>() });
  return original;
});
const directories: string[] = [];

afterEach(() => {
  for (const root of directories.splice(0)) rmSync(root, { recursive: true, force: true });
  vi.clearAllMocks();
});

test("generates stable APIs without resurrecting next, then targets explicit preview sources", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-api-source-"));
  directories.push(root);
  mkdirSync(join(root, "docs/stable"), { recursive: true });
  generateApi(root);

  expect(execFileSync).toHaveBeenLastCalledWith(
    "vp",
    ["exec", "typedoc", "--out", "stable/api/packages", "--docsRoot", "stable"],
    { cwd: join(root, "docs"), stdio: "inherit" },
  );
  expect(existsSync(join(root, "docs/next"))).toBe(false);
  expect(() => generateApi(root, "next")).toThrow("docs/next");

  mkdirSync(join(root, "docs/next"));
  writeFileSync(join(root, "docs/next/index.md"), "# Preview\n");
  generateApi(root);

  expect(execFileSync).toHaveBeenLastCalledWith(
    "vp",
    ["exec", "typedoc", "--out", "next/api/packages", "--docsRoot", "next"],
    { cwd: join(root, "docs"), stdio: "inherit" },
  );

  generateApi(root, "stable");

  expect(execFileSync).toHaveBeenLastCalledWith(
    "vp",
    ["exec", "typedoc", "--out", "stable/api/packages", "--docsRoot", "stable"],
    { cwd: join(root, "docs"), stdio: "inherit" },
  );
});
