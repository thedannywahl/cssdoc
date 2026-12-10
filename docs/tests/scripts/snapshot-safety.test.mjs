import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test, vi } from "vite-plus/test";

import { snapshotDocs } from "../../scripts/snapshot-release.mts";

vi.mock(import("node:child_process"), async (importOriginal) => ({
  ...(await importOriginal()),
  execFileSync: vi.fn(),
}));

test("release snapshots reject unsafe generated sidebar links and symlinks", async () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-safety-"));
  const next = join(root, "docs/next");
  const api = join(next, "api/packages");
  const output = join(root, "out");
  mkdirSync(api, { recursive: true });
  try {
    writeFileSync(join(next, "index.md"), "# Guide");
    const sidebar = join(api, "typedoc-sidebar.json");
    writeFileSync(sidebar, JSON.stringify([{ text: "Unsafe", link: "/elsewhere" }]));

    await expect(snapshotDocs(root, output, { key: "1.0", version: "1.0.0" })).rejects.toThrow(
      "TypeDoc sidebar link isn't under /api/packages/",
    );

    writeFileSync(sidebar, "[]");
    symlinkSync("index.md", join(next, "linked.md"));

    await expect(snapshotDocs(root, output, { key: "1.0", version: "1.0.0" })).rejects.toThrow(
      "Release snapshots cannot contain symbolic links",
    );
    expect(execFileSync).toHaveBeenCalledWith("vp", ["run", "@cssdoc/docs#docs:api", "next"], {
      cwd: root,
      stdio: "inherit",
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
