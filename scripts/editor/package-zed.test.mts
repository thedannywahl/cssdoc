import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

const directories: string[] = [];
const script = readFileSync(new URL("./package-zed.sh", import.meta.url), "utf8");

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-zed-pack-"));
  directories.push(root);
  for (const path of [
    "scripts/editor",
    "bin",
    "servers/language-server",
    "servers/zed/target/wasm32-wasip2/release",
  ]) {
    mkdirSync(join(root, path), { recursive: true });
  }
  writeFileSync(join(root, "scripts/editor/package-zed.sh"), script);
  writeFileSync(join(root, "scripts/editor/sync-zed-version.mts"), "export {};\n");
  writeFileSync(
    join(root, "servers/language-server/package.json"),
    JSON.stringify({ version: "1.0.0-rc.1" }),
  );
  writeFileSync(join(root, "bin/cargo"), "#!/usr/bin/env bash\necho 'cargo invoked'\n", {
    mode: 0o755,
  });
  for (const name of ["extension.toml", "LICENSE", "INSTALL.md"]) {
    writeFileSync(join(root, "servers/zed", name), "fixture");
  }
  writeFileSync(join(root, "servers/zed/target/wasm32-wasip2/release/cssdoc_zed.wasm"), "fixture");
  return root;
}

function run(root: string, type: string, name: string) {
  const result = spawnSync("bash", [join(root, "scripts/editor/package-zed.sh")], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${join(root, "bin")}${delimiter}${process.env.PATH ?? ""}`,
      GITHUB_REF_TYPE: type,
      GITHUB_REF_NAME: name,
    },
  });
  if (result.error) throw result.error;
  return result;
}

test.each([
  ["branch", "release/1.0"],
  ["tag", "v1.0.0-rc.1"],
])("packages %s candidates while preserving the archive inventory", (type, name) => {
  const root = fixture();
  const result = run(root, type, name);

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("cargo invoked");
  expect(
    execFileSync("tar", ["-tzf", join(root, "dist/cssdoc-zed-1.0.0-rc.1.tar.gz")], {
      encoding: "utf8",
    })
      .trim()
      .split("\n")
      .sort(),
  ).toEqual(["LICENSE", "README.md", "extension.toml", "extension.wasm"]);
});

test.each(["v0.0.0", ""])("rejects a mismatched or missing tag %s before building", (name) => {
  const result = run(fixture(), "tag", name);

  expect(result.status).toBe(1);
  expect(result.stderr).toContain("does not match language server version");
  expect(result.stdout).not.toContain("cargo invoked");
});
