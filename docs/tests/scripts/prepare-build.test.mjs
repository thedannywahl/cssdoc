import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

import { docsVersions } from "../../.vitepress/versions/versions-node.ts";
import { generateApi } from "../../scripts/generate-api.mts";
import { prepareBuild } from "../../scripts/prepare-build.mts";

vi.mock(import("../../scripts/generate-api.mts"), () => ({ generateApi: vi.fn() }));

test("generates preview API only when a preview is active", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-prepare-build-"));
  const { next } = docsVersions;
  const preview = docsVersions.versions.next;
  try {
    docsVersions.next = "1.0.0";
    prepareBuild(directory);

    expect(generateApi).toHaveBeenCalledWith(
      fileURLToPath(new URL("../../../", import.meta.url)),
      "next",
    );
    expect(existsSync(join(directory, "schemas/next/cssdoc.schema.json"))).toBe(true);

    vi.mocked(generateApi).mockClear();
    delete docsVersions.next;
    delete docsVersions.versions.next;
    prepareBuild(directory);

    expect(generateApi).not.toHaveBeenCalled();
    expect(existsSync(join(directory, "schemas/next/cssdoc.schema.json"))).toBe(false);
    expect(existsSync(join(directory, "schemas/0.20/cssdoc.schema.json"))).toBe(true);
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    if (preview === undefined) delete docsVersions.versions.next;
    else docsVersions.versions.next = preview;
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the build preparation entry point publishes schemas to the public directory", async () => {
  const publishSchemas = vi.fn();
  const previous = process.argv[1];
  vi.resetModules();
  vi.doMock(import("../../scripts/copy-schema.mts"), () => ({ publishSchemas }));
  process.argv[1] = fileURLToPath(new URL("../../scripts/prepare-build.mts", import.meta.url));
  try {
    await import("../../scripts/prepare-build.mts");

    expect(publishSchemas).toHaveBeenCalledWith(
      fileURLToPath(new URL("../../public/", import.meta.url)),
    );
  } finally {
    process.argv[1] = previous;
    vi.doUnmock("../../scripts/copy-schema.mts");
    vi.resetModules();
  }
});
