import { execFileSync } from "node:child_process";

import { expect, test, vi } from "vite-plus/test";

import { currentVsixTarget } from "../../../scripts/release/vsix-targets.mts";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn<() => never>(),
}));

vi.mock(import("node:fs"), async (original) => ({
  ...(await original()),
  cpSync: vi.fn<() => never>(),
  mkdirSync: vi.fn<() => never>(),
  rmSync: vi.fn<() => never>(),
}));

test.each([
  ["preview", true],
  ["stable", false],
])("sets the pre-release flag for %s packaging only", async (_channel, preview) => {
  const { argv } = process;
  process.argv = [
    ...argv.filter((arg) => arg !== "--pre-release"),
    ...(preview ? ["--pre-release"] : []),
  ];
  vi.resetModules();
  vi.mocked(execFileSync).mockClear();
  try {
    await import("../scripts/package.mts");

    expect(execFileSync).toHaveBeenCalledWith(
      "vp",
      expect.arrayContaining(["vsce", "package", "--target", currentVsixTarget()]),
      expect.objectContaining({ stdio: "inherit" }),
    );
    expect(vi.mocked(execFileSync).mock.calls[0]?.[1]?.includes("--pre-release")).toBe(preview);
  } finally {
    process.argv = argv;
  }
});
