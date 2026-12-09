import { writeFileSync } from "node:fs";

import { expect, test, vi } from "vite-plus/test";

vi.mock(import("node:fs"), async (importOriginal) => ({
  ...(await importOriginal()),
  writeFileSync: vi.fn(),
}));

test("check mode accepts the matching model schema without writing", async () => {
  const previousExitCode = process.exitCode;
  process.argv.push("--check");
  try {
    await import("../../../scripts/generation/sync-model-schema.mts");

    expect(process.exitCode).toBe(previousExitCode);
    expect(writeFileSync).not.toHaveBeenCalled();
  } finally {
    process.argv.pop();
    process.exitCode = previousExitCode;
  }
});
