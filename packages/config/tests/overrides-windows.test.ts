import { expect, test, vi } from "vite-plus/test";

import { matchesOverride } from "../src/config/overrides.ts";

vi.mock(import("node:path"), async (importOriginal) => {
  const path = await importOriginal();
  return {
    ...path,
    isAbsolute: path.win32.isAbsolute,
    relative: path.win32.relative,
    sep: path.win32.sep,
  };
});

test("doesn't apply overrides across Windows drives", () => {
  const override = { basePath: String.raw`C:\project`, files: ["**/*.css"], rules: {} };

  expect(matchesOverride(override, String.raw`C:\project\button.css`)).toBe(true);
  expect(matchesOverride(override, String.raw`D:\project\button.css`)).toBe(false);
});
