import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { globSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";
import { expect, test } from "vite-plus/test";

const SourceMap = type({ sources: "string[]", "sourceRoot?": "string" });
const PackageManifest = type({ name: "string", "private?": "boolean" });

function tarText(tarball: string, path: string) {
  return execFileSync("tar", ["-xOzf", tarball, path], { encoding: "utf8" });
}

function checkDeclaration(files: Set<string>, tarball: string, path: string, name: string) {
  const marker = "//# sourceMappingURL=";
  const line = tarText(tarball, path)
    .split("\n")
    .find((item) => item.startsWith(marker));
  if (!line) return;
  const target = posix.join(posix.dirname(path), line.slice(marker.length).trim());
  assert.ok(files.has(target), `${name}: ${path} references missing ${target}`);
}

function checkMap(files: Set<string>, tarball: string, path: string, name: string) {
  const map = SourceMap.assert(JSON.parse(tarText(tarball, path)));
  for (const source of map.sources) {
    const target = posix.normalize(posix.join(posix.dirname(path), map.sourceRoot ?? "", source));
    assert.ok(files.has(target), `${name}: ${path} references missing ${target}`);
  }
}

function checkPackageFiles(files: Set<string>, tarball: string, name: string) {
  let checkedMaps = 0;
  for (const path of files) {
    if (path.endsWith(".d.mts") || path.endsWith(".d.ts")) {
      checkDeclaration(files, tarball, path, name);
    }
    if (!path.endsWith(".d.mts.map") && !path.endsWith(".d.ts.map")) continue;
    checkedMaps++;
    checkMap(files, tarball, path, name);
  }
  return checkedMaps;
}

test("published declaration maps resolve their sources inside each package tarball", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-declaration-maps-"));
  try {
    const manifests = globSync(
      [
        "packages/*/package.json",
        "emitters/*/package.json",
        "generators/*/package.json",
        "plugins/*/package.json",
        "syntaxes/*/*/package.json",
        "servers/*/package.json",
      ],
      { cwd: root },
    );
    let checkedMaps = 0;
    for (const path of manifests) {
      const manifest = PackageManifest.assert(JSON.parse(readFileSync(join(root, path), "utf8")));
      if (manifest.private) continue;
      const tarball = join(directory, `${manifest.name.replace("/", "-")}.tgz`);
      execFileSync("vp", ["pm", "pack", "--out", tarball], {
        cwd: join(root, dirname(path)),
        stdio: "pipe",
      });
      const files = new Set(
        execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" }).trim().split("\n"),
      );
      checkedMaps += checkPackageFiles(files, tarball, manifest.name);
    }

    expect(checkedMaps).toBeGreaterThan(0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 120_000);
