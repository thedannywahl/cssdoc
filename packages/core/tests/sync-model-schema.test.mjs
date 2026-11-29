import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

vi.mock(import("node:fs"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    readFileSync: vi.fn(original.readFileSync),
    mkdirSync: vi.fn(),
    writeFileSync: vi.fn(),
  };
});

test("generates the committed model schema byte-for-byte", async () => {
  await import("../../../scripts/sync-model-schema.mts");
  const target = fileURLToPath(new URL("../src/generated/model-schema.ts", import.meta.url));
  expect(mkdirSync).toHaveBeenCalledWith(
    fileURLToPath(new URL("../src/generated", import.meta.url)),
    {
      recursive: true,
    },
  );
  expect(writeFileSync).toHaveBeenCalledWith(target, readFileSync(target, "utf8"));
});

test("check mode reports drift and leaves generated files untouched", async () => {
  vi.resetModules();
  vi.mocked(writeFileSync).mockClear();
  vi.mocked(readFileSync).mockReturnValueOnce("outdated");
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);
  const previousExitCode = process.exitCode;
  process.argv.push("--check");
  try {
    await import("../../../scripts/sync-model-schema.mts");
    expect(process.exitCode).toBe(1);
    expect(readFileSync).toHaveBeenCalledWith(
      fileURLToPath(new URL("../src/generated/model-schema.ts", import.meta.url)),
      "utf8",
    );
    expect(error).toHaveBeenCalledWith(expect.stringContaining("Model JSON Schema is out of sync"));
    expect(writeFileSync).not.toHaveBeenCalled();
  } finally {
    process.argv.pop();
    process.exitCode = previousExitCode;
    error.mockRestore();
  }
});
