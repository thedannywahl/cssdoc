import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname } from "node:path";

import { expect, test, vi } from "vite-plus/test";

vi.mock(import("node:child_process"), async (importOriginal) => {
  const original = { ...(await importOriginal()) };
  vi.spyOn(original, "execFileSync").mockReturnValue("");
  return original;
});

async function check(types: boolean) {
  vi.resetModules();
  vi.mocked(execFileSync).mockReset();
  vi.mocked(execFileSync).mockReturnValue(JSON.stringify({ analysis: { types } }));
  const module = await import("./check-package-types.mts");
  return module;
}

test("package type check packs and checks declarations and cleans up", async () => {
  await expect(check(true)).resolves.toBeDefined();

  const { calls } = vi.mocked(execFileSync).mock;

  expect(calls).toHaveLength(3);
  expect(calls[0][0]).toBe("vp");

  const tarball = calls[0][1]?.at(-1);
  if (!tarball) throw new Error("Missing tarball argument");

  expect(calls[1][1]).toContain(tarball);
  expect(calls[2][1]).toContain("--format");
  expect(existsSync(tarball)).toBe(false);
  expect(existsSync(dirname(tarball))).toBe(false);
});

test("package type check reports absent declarations and cleans up", async () => {
  await expect(check(false)).rejects.toThrow("package has no type declarations");

  const tarball = vi.mocked(execFileSync).mock.calls[0][1]?.at(-1);
  if (!tarball) throw new Error("Missing tarball argument");

  expect(existsSync(dirname(tarball))).toBe(false);
});
