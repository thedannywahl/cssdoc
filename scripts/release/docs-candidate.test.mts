import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test } from "vite-plus/test";

import { assertSafeDocsArchive, packDocsCandidate } from "./docs-candidate.mts";
import { removeFixtureDirectories } from "./fixtures/test-directories.mts";

const directories: string[] = [];

afterEach(() => {
  removeFixtureDirectories(directories);
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-docs-candidate-"));
  directories.push(root);
  const site = join(root, "docs/.vitepress/dist");
  mkdirSync(site, { recursive: true });
  mkdirSync(join(site, "next"));
  writeFileSync(join(site, "index.html"), "<html>Verified documentation.</html>");
  writeFileSync(join(site, "next/index.html"), "<html>Preview documentation.</html>");
  return { root, site };
}

test("packs already-built output through the CLI and retains identical member bytes", () => {
  const { root, site } = fixture();
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./docs-candidate.mts", import.meta.url))],
    { cwd: root },
  );
  const archive = join(root, ".release-artifacts/docs-candidate/docs.tar.gz");
  assertSafeDocsArchive(archive);

  expect(execFileSync("tar", ["-xOf", archive, "./index.html"])).toEqual(
    readFileSync(join(site, "index.html")),
  );
  expect(() => packDocsCandidate(root)).toThrow("EEXIST");
});

test("validates real archive inventories exceeding the subprocess default buffer", () => {
  const { root, site } = fixture();
  const nested = join(site, "d".repeat(220));
  mkdirSync(nested);
  for (let index = 0; index < 2500; index++) {
    writeFileSync(join(nested, `${"x".repeat(220)}-${index}.html`), "page");
  }
  packDocsCandidate(root);
  const archive = join(root, ".release-artifacts/docs-candidate/docs.tar.gz");
  const listing = execFileSync("tar", ["-tvzf", archive], { maxBuffer: 100 * 1024 * 1024 });

  expect(listing.length).toBeGreaterThan(1024 * 1024);

  assertSafeDocsArchive(archive);
}, 120_000);

test.each(["link", "missing-index", "traversal"])(
  "rejects unsafe documentation tar members: %s",
  (change) => {
    const { root, site } = fixture();
    const archive = join(root, "docs.tar.gz");
    if (change === "link") symlinkSync(join(site, "index.html"), join(site, "linked.html"));
    if (change === "missing-index") rmSync(join(site, "index.html"));
    if (change === "traversal") {
      writeFileSync(join(site, "../outside.html"), "outside");
      execFileSync("tar", ["-czf", archive, "-P", "-C", site, ".", "../outside.html"]);
    } else execFileSync("tar", ["-czf", archive, "-C", site, "."]);

    expect(() => assertSafeDocsArchive(archive)).toThrow(
      change === "link" ? "link or special file" : "Unsafe or incomplete",
    );
  },
);

test.each(["site", "output"])("rejects symlinked documentation directories: %s", (change) => {
  const { root, site } = fixture();
  if (change === "site") {
    rmSync(site, { recursive: true });
    const target = join(root, "site-copy");
    mkdirSync(target);
    symlinkSync(target, site);
  } else {
    const target = join(root, "output-copy");
    mkdirSync(target);
    symlinkSync(target, join(root, ".release-artifacts"));
  }

  expect(() => packDocsCandidate(root)).toThrow("Unsafe");
});
