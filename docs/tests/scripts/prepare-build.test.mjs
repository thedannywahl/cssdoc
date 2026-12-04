import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test, vi } from "vite-plus/test";

import { docsVersions } from "../../.vitepress/versions/versions-node.ts";
import { prepareBuild } from "../../scripts/prepare-build.mts";

vi.mock(import("node:child_process"), () => ({ execFileSync: vi.fn() }));

test("generates preview API only when a preview is active", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-prepare-build-"));
  const { next } = docsVersions;
  try {
    docsVersions.next = "1.0.0";
    prepareBuild(directory);

    expect(execFileSync).toHaveBeenCalledWith(
      "vp",
      ["exec", "typedoc"],
      expect.objectContaining({ stdio: "inherit" }),
    );
    expect(existsSync(join(directory, "schemas/next/cssdoc.schema.json"))).toBe(true);

    vi.mocked(execFileSync).mockClear();
    delete docsVersions.next;
    prepareBuild(directory);

    expect(execFileSync).not.toHaveBeenCalled();
    expect(existsSync(join(directory, "schemas/next/cssdoc.schema.json"))).toBe(false);
    expect(existsSync(join(directory, "schemas/0.20/cssdoc.schema.json"))).toBe(true);
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    rmSync(directory, { recursive: true, force: true });
  }
});
