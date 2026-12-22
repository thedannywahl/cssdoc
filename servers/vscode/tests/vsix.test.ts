import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test } from "vite-plus/test";

import {
  assertVsixTarget,
  currentVsixTarget,
  readVsixTarget,
  typescriptRuntimePackage,
} from "../../../scripts/release/vsix-targets.mts";
import {
  checkVsix,
  isSafeVsixMode,
  parseVsixEntries,
  readVsixManifest,
} from "./vsix/check-vsix.mts";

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
  const target = currentVsixTarget();
  const runtimePackage = typescriptRuntimePackage(target);
  const runtime = join(
    root,
    "extension/dist/node_modules/@typescript",
    runtimePackage.slice("@typescript/".length),
  );
  const typescript = join(root, "extension/dist/node_modules/typescript");
  mkdirSync(join(runtime, "lib"), { recursive: true });
  mkdirSync(join(typescript, "lib"), { recursive: true });
  writeFileSync(
    join(root, "extension.vsixmanifest"),
    `<PackageManifest><Metadata><Identity Id="cssdoc-vscode" TargetPlatform="${target}"/></Metadata></PackageManifest>`,
  );
  writeFileSync(
    join(typescript, "package.json"),
    JSON.stringify({ name: "typescript", version: "7.1.2" }),
  );
  writeFileSync(join(typescript, "lib/getExePath.js"), "export default () => '';");
  writeFileSync(
    join(runtime, "package.json"),
    JSON.stringify({ name: runtimePackage, version: "7.1.2" }),
  );
  writeFileSync(join(runtime, "lib/lib.d.ts"), "declare const fixture: string;");
  if (missing !== "runtime") {
    writeFileSync(
      join(runtime, "lib", target.startsWith("win32-") ? "tsc.exe" : "tsc"),
      "fixture",
      { mode: 0o755 },
    );
  }
  return { root, archive: join(root, "fixture.vsix") };
}

function zipFixture(root: string, archive: string, flags = "-qr"): void {
  execFileSync("zip", [flags, archive, "extension", "extension.vsixmanifest"], { cwd: root });
}

test("rejects unsupported VSIX host platforms", () => {
  expect(() => currentVsixTarget("win32", "arm64")).toThrow(
    "Unsupported VS Code extension target: win32-arm64",
  );
});

test("accepts unknown archive modes only for Windows files while rejecting special files", () => {
  expect(isSafeVsixMode("?rw-rw-rw-", "win32-x64")).toBe(true);
  expect(isSafeVsixMode("?rw-rw-rw-", "linux-x64")).toBe(false);
  expect(isSafeVsixMode("lrwxrwxrwx", "win32-x64")).toBe(false);
});

test("parses Windows archive listings without retaining carriage returns", () => {
  expect(parseVsixEntries("extension/package.json\r\nextension/dist/server.mjs\r\n")).toEqual([
    "extension/package.json",
    "extension/dist/server.mjs",
  ]);
});

test("rejects VSIX targets that are missing, ambiguous, or don't match the host", () => {
  const { root, archive } = fixture();
  zipFixture(root, archive);
  const otherTarget = currentVsixTarget() === "win32-x64" ? "linux-x64" : "win32-x64";

  expect(() => assertVsixTarget(archive, otherTarget)).toThrow("VSIX target doesn't match");

  for (const identities of [
    '<Identity TargetPlatform="unsupported"/>',
    '<Identity TargetPlatform="linux-x64"/><Identity TargetPlatform="darwin-arm64"/>',
  ]) {
    rmSync(archive);
    writeFileSync(
      join(root, "extension.vsixmanifest"),
      `<PackageManifest>${identities}</PackageManifest>`,
    );
    zipFixture(root, archive);

    expect(() => readVsixTarget(archive)).toThrow("VSIX has an invalid target platform");
  }
});

test("reads packaged metadata from regular extension members", () => {
  const { root, archive } = fixture();
  zipFixture(root, archive);

  expect(readVsixManifest(archive)).toEqual(metadata);
});

test.each([
  null,
  { name: "wrong", version: "7.1.2" },
  { version: "7.1.2" },
  { name: typescriptRuntimePackage(currentVsixTarget()) },
  { name: typescriptRuntimePackage(currentVsixTarget()), version: 7 },
])("rejects invalid TypeScript runtime metadata: %j", (runtimeMetadata) => {
  const { root, archive } = fixture();
  const runtimePackage = typescriptRuntimePackage(currentVsixTarget());
  writeFileSync(
    join(
      root,
      "extension/dist/node_modules/@typescript",
      runtimePackage.slice("@typescript/".length),
      "package.json",
    ),
    JSON.stringify(runtimeMetadata),
  );
  zipFixture(root, archive);

  expect(() => readVsixManifest(archive)).toThrow("runtime metadata doesn't match its target");
});

test("rejects another publisher's extension metadata", () => {
  const { root, archive } = fixture();
  writeFileSync(
    join(root, "extension/package.json"),
    JSON.stringify({ ...metadata, publisher: "another-publisher" }),
  );
  zipFixture(root, archive);

  expect(() => readVsixManifest(archive)).toThrow("publisher");
});

test.each(["extension.cjs", "server.mjs", "runtime"])("rejects a missing %s payload", (missing) => {
  const { root, archive } = fixture(missing);
  zipFixture(root, archive);

  expect(() => readVsixManifest(archive)).toThrow("Unsafe or incomplete VSIX");
});

test("rejects archive symlinks before installing executable extension code", () => {
  const { root, archive } = fixture();
  symlinkSync("../package.json", join(root, "extension/dist/linked.json"));
  zipFixture(root, archive, "-qry");

  expect(() => readVsixManifest(archive)).toThrow("Unsafe or incomplete VSIX");
});

test("rejects out-of-extension members and legacy CommonJS servers", () => {
  const { root, archive } = fixture();
  writeFileSync(join(root, "outside.js"), "fixture");
  execFileSync("zip", ["-qr", archive, "extension", "extension.vsixmanifest", "outside.js"], {
    cwd: root,
  });

  expect(() => readVsixManifest(archive)).toThrow("Unsafe or incomplete VSIX");

  rmSync(archive);
  writeFileSync(join(root, "extension/dist/server.cjs"), "fixture");
  zipFixture(root, archive);

  expect(() => readVsixManifest(archive)).toThrow("Unsafe or incomplete VSIX");
});

test("rejects versions that differ from the source before downloading or running VS Code", async () => {
  const { root, archive } = fixture();
  zipFixture(root, archive);

  await expect(checkVsix(archive)).rejects.toThrow("versions don't match the source checkout");
});

test("rejects a different declared minimum editor version before starting the host", async () => {
  const { root, archive } = fixture();
  writeFileSync(
    join(root, "extension/package.json"),
    JSON.stringify({ ...metadata, engines: { vscode: "^1.124.0" } }),
  );
  zipFixture(root, archive);

  await expect(checkVsix(archive)).rejects.toThrow("engine doesn't match the source checkout");
});

test("rejects a symlink candidate before copying or running it", async () => {
  const { root, archive } = fixture();
  zipFixture(root, archive);
  const candidate = join(root, "linked.vsix");
  symlinkSync(archive, candidate);

  await expect(checkVsix(candidate)).rejects.toThrow("isn't a regular file");
});

test("the CLI fails explicitly for a source-invalid candidate", () => {
  const { root, archive } = fixture();
  zipFixture(root, archive);
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("./vsix/scripts/cli.mts", import.meta.url)), archive],
    { encoding: "utf8" },
  );
  if (result.error) throw result.error;

  expect(result.status).toBe(1);
  expect(result.stderr).toContain("versions don't match the source checkout");
  expect(result.stdout).not.toContain("Verified installed candidate");

  const missing = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("./vsix/scripts/cli.mts", import.meta.url))],
    { cwd: root, encoding: "utf8" },
  );
  if (missing.error) throw missing.error;

  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain("ENOENT");
  expect(missing.stdout).not.toContain("Verified installed candidate");
});
