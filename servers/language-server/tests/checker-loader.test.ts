import type { PathLike } from "node:fs";

import { expect, test, vi } from "vite-plus/test";

import { loadTypeScriptChecker } from "../src/server/checker-loader.ts";

const mocks = vi.hoisted(() => ({
  exists: vi.fn<(path: PathLike) => boolean>(),
  require: vi.fn<(specifier: string) => unknown>(),
}));

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  existsSync: mocks.exists,
}));
vi.mock(import("node:module"), async (importOriginal) => {
  const actual = await importOriginal();
  const require = actual.createRequire(import.meta.url);
  return {
    createRequire: () => Object.assign(mocks.require, require),
  };
});

test("loads the bundled checker and rejects an invalid compiler API", () => {
  mocks.exists.mockReturnValue(true);
  mocks.require.mockReturnValue({ createLanguageService: vi.fn<() => void>() });

  expect(loadTypeScriptChecker()).toHaveProperty("createLanguageService");
  expect(mocks.require).toHaveBeenLastCalledWith(expect.stringContaining("typescript.js"));

  mocks.exists.mockReturnValue(false);
  mocks.require.mockReturnValue({});

  expect(() => loadTypeScriptChecker()).toThrow("does not expose its compiler API");
  expect(mocks.require).toHaveBeenLastCalledWith("typescript-checker");
});
