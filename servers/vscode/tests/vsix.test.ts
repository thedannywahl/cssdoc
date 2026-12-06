import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test } from "vite-plus/test";

import { checkVsix, readVsixManifest } from "./vsix/check-vsix.mts";

const directories: string[] = [];
const metadata = {
  name: "cssdoc-vscode",
  publisher: "cssdoc",
  version: "1.2.3",
  engines: { vscode: "^1.125.0" },
  cssdoc: { serverVersion: "1.0.0-rc.1" },
};

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture(missing?: string): { root: string; archive: string } {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-vsix-inventory-"));
  directories.push(root);
  mkdirSync(join(root, "extension/dist"), { recursive: true });
  writeFileSync(join(root, "extension/package.json"), JSON.stringify(metadata));
  for (const name of ["extension.cjs", "server.mjs"]) {
    if (name !== missing) writeFileSync(join(root, "extension/dist", name), "fixture");
  }
  return { root, archive: join(root, "fixture.vsix") };
}

test("reads packaged metadata from regular extension members", () => {
  const { root, archive } = fixture();
  execFileSync("zip", ["-qr", archive, "extension"], { cwd: root });

  expect(readVsixManifest(archive)).toEqual(metadata);
});

test("rejects another publisher's extension metadata", () => {
  const { root, archive } = fixture();
  writeFileSync(
    join(root, "extension/package.json"),
    JSON.stringify({ ...metadata, publisher: "another-publisher" }),
  );
  execFileSync("zip", ["-qr", archive, "extension"], { cwd: root });

  expect(() => readVsixManifest(archive)).toThrow("publisher");
});

test.each(["extension.cjs", "server.mjs"])("rejects a missing %s bundle", (missing) => {
  const { root, archive } = fixture(missing);
  execFileSync("zip", ["-qr", archive, "extension"], { cwd: root });

  expect(() => readVsixManifest(archive)).toThrow("Unsafe or incomplete VSIX");
});

test("rejects archive symlinks before installing executable extension code", () => {
  const { root, archive } = fixture();
  symlinkSync("../package.json", join(root, "extension/dist/linked.json"));
  execFileSync("zip", ["-qry", archive, "extension"], { cwd: root });

  expect(() => readVsixManifest(archive)).toThrow("Unsafe or incomplete VSIX");
});

test("rejects out-of-extension members and legacy CommonJS servers", () => {
  const { root, archive } = fixture();
  writeFileSync(join(root, "outside.js"), "fixture");
  execFileSync("zip", ["-qr", archive, "extension", "outside.js"], { cwd: root });

  expect(() => readVsixManifest(archive)).toThrow("Unsafe or incomplete VSIX");

  rmSync(archive);
  writeFileSync(join(root, "extension/dist/server.cjs"), "fixture");
  execFileSync("zip", ["-qr", archive, "extension"], { cwd: root });

  expect(() => readVsixManifest(archive)).toThrow("Unsafe or incomplete VSIX");
});

test("rejects versions that differ from the source before downloading or running VS Code", async () => {
  const { root, archive } = fixture();
  execFileSync("zip", ["-qr", archive, "extension"], { cwd: root });

  await expect(checkVsix(archive)).rejects.toThrow("versions don't match the source checkout");
});

test("rejects a different declared minimum editor version before starting the host", async () => {
  const { root, archive } = fixture();
  writeFileSync(
    join(root, "extension/package.json"),
    JSON.stringify({ ...metadata, engines: { vscode: "^1.124.0" } }),
  );
  execFileSync("zip", ["-qr", archive, "extension"], { cwd: root });

  await expect(checkVsix(archive)).rejects.toThrow("engine doesn't match the source checkout");
});

test("rejects a symlink candidate before copying or running it", async () => {
  const { root, archive } = fixture();
  execFileSync("zip", ["-qr", archive, "extension"], { cwd: root });
  const candidate = join(root, "linked.vsix");
  symlinkSync(archive, candidate);

  await expect(checkVsix(candidate)).rejects.toThrow("isn't a regular file");
});

test("the CLI fails explicitly for a source-invalid candidate", () => {
  const { root, archive } = fixture();
  execFileSync("zip", ["-qr", archive, "extension"], { cwd: root });
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("../scripts/check-vsix.mts", import.meta.url)), archive],
    { encoding: "utf8" },
  );
  if (result.error) throw result.error;

  expect(result.status).toBe(1);
  expect(result.stderr).toContain("versions don't match the source checkout");
  expect(result.stdout).not.toContain("Verified installed candidate");

  const missing = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("../scripts/check-vsix.mts", import.meta.url))],
    { cwd: root, encoding: "utf8" },
  );
  if (missing.error) throw missing.error;

  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain("ENOENT");
  expect(missing.stdout).not.toContain("Verified installed candidate");
});
