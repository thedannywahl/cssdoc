import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

import { expect, test, vi } from "vite-plus/test";

import { atomicWrite } from "../../src/migration/state-io.ts";

const state = vi.hoisted(() => ({ syncs: 0 }));

vi.mock(import("node:fs"), async (importOriginal) => {
  const fs = await importOriginal();
  return {
    ...fs,
    fsyncSync: (descriptor: number) => {
      state.syncs++;
      if (state.syncs === 2) throw new Error("directory sync failed");
      fs.fsyncSync(descriptor);
    },
  };
});

test.skipIf(process.platform === "win32")(
  "reports a directory sync failure after committing the write",
  () => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-atomic-sync-"));
    const warning = vi.spyOn(process, "emitWarning").mockImplementation(() => {});
    try {
      const path = join(dir, "report.json");
      atomicWrite(path, "written");

      expect(readFileSync(path, "utf8")).toBe("written");
      expect(warning).toHaveBeenCalledWith(
        expect.stringContaining("was written, but syncing its parent directory failed"),
      );
    } finally {
      warning.mockRestore();
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
