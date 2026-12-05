import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, vi } from "vite-plus/test";

import { withProject } from "./project.ts";

test("retains cleanup failures alongside a failed atomic write", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      writeFileSync() {
        throw new Error("write failed");
      },
      closeSync(descriptor: number) {
        original.closeSync(descriptor);
        throw new Error("close failed");
      },
      unlinkSync() {
        throw new Error("unlink failed");
      },
    };
  });
  try {
    const { atomicWrite } = await import("../../src/migration/state-io.ts");
    withProject((root) => {
      const path = join(root, "cssdoc.json");
      writeFileSync(path, "old");

      expect(() => atomicWrite(path, "new")).toThrow(
        expect.objectContaining({
          message: "Atomic migration write failed.",
          errors: [
            expect.objectContaining({ message: "write failed" }),
            expect.objectContaining({ message: "close failed" }),
            expect.objectContaining({ message: "unlink failed" }),
          ],
        }),
      );
      expect(readFileSync(path, "utf8")).toBe("old");
    });
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});
