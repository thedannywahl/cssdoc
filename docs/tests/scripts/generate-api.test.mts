import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { publishSchemas } from "../../scripts/copy-schema.mts";
import { generateApi, generateApiCli } from "../../scripts/generate-api.mts";

vi.mock(import("../../scripts/copy-schema.mts"), () => ({
  publishSchemas: vi.fn<typeof publishSchemas>(),
}));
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

test.each([
  { args: [], source: "stable", development: false },
  { args: ["stable"], source: "stable", development: false },
  { args: ["next"], source: "next", development: false },
  { args: ["--dev"], source: "stable", development: true },
  { args: ["next", "--dev"], source: "next", development: true },
])("CLI selects $source with arguments $args", ({ args, source, development }) => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-api-cli-"));
  directories.push(root);
  mkdirSync(join(root, "docs/stable"), { recursive: true });
  mkdirSync(join(root, "docs/next"));
  generateApiCli(root, args);

  expect(execFileSync).toHaveBeenCalledWith(
    "vp",
    ["exec", "typedoc", "--out", `${source}/api/packages`, "--docsRoot", source],
    { cwd: join(root, "docs"), stdio: "inherit" },
  );
  expect(vi.mocked(publishSchemas).mock.calls).toEqual(
    development ? [[join(root, "docs/public")]] : [],
  );
});

test("CLI rejects an unknown documentation source without generating APIs", () => {
  expect(() => generateApiCli("/unused", ["archive"])).toThrow(
    "Unknown documentation source: archive",
  );
  expect(execFileSync).not.toHaveBeenCalled();
  expect(publishSchemas).not.toHaveBeenCalled();
});
