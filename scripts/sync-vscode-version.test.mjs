import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { syncVsCodeVersion } from "./sync-vscode-version.mts";

test.each([
  ["1.0.0-beta.2", "0.20.1001", { version: "0.20.1001", serverVersion: "1.0.0-beta.2" }],
  ["1.0.0", "1.0.0", undefined],
])("syncs the extension manifest for %s", (serverVersion, expectedVersion, vscode) => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-vscode-release-"));
  try {
    mkdirSync(join(root, "docs/.vitepress"), { recursive: true });
    mkdirSync(join(root, "servers/language-server"), { recursive: true });
    mkdirSync(join(root, "servers/vscode"), { recursive: true });
    writeFileSync(
      join(root, "docs/.vitepress/versions.jsonc"),
      JSON.stringify({
        latest: "current",
        versions: {
          current: {
            release: serverVersion,
            path: "src",
            label: "current",
            runtime: "workspace",
            vscode,
          },
        },
      }),
    );
    writeFileSync(
      join(root, "servers/language-server/package.json"),
      JSON.stringify({ version: serverVersion }),
    );
    const manifestPath = join(root, "servers/vscode/package.json");
    writeFileSync(manifestPath, JSON.stringify({ name: "cssdoc-vscode", version: serverVersion }));
    expect(() => syncVsCodeVersion(root, true)).toThrow("does not match");
    syncVsCodeVersion(root);
    expect(JSON.parse(readFileSync(manifestPath, "utf8"))).toEqual({
      name: "cssdoc-vscode",
      version: expectedVersion,
      cssdoc: { serverVersion },
    });
    expect(() => syncVsCodeVersion(root, true)).not.toThrow();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("refuses an unrecorded preview allocation without changing the manifest", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-vscode-release-"));
  try {
    mkdirSync(join(root, "docs/.vitepress"), { recursive: true });
    mkdirSync(join(root, "servers/language-server"), { recursive: true });
    mkdirSync(join(root, "servers/vscode"), { recursive: true });
    writeFileSync(
      join(root, "docs/.vitepress/versions.jsonc"),
      JSON.stringify({
        latest: "current",
        versions: {
          current: { release: "1.0.0-beta.1", path: "next", label: "next", runtime: "workspace" },
        },
      }),
    );
    writeFileSync(join(root, "servers/language-server/package.json"), '{"version":"1.0.0-beta.1"}');
    const path = join(root, "servers/vscode/package.json");
    writeFileSync(path, '{"version":"old"}');
    expect(() => syncVsCodeVersion(root)).toThrow("Missing VS Code preview allocation");
    expect(readFileSync(path, "utf8")).toBe('{"version":"old"}');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects stable extension versions in the reserved preview patch range", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-vscode-release-"));
  try {
    mkdirSync(join(root, "docs/.vitepress"), { recursive: true });
    mkdirSync(join(root, "servers/language-server"), { recursive: true });
    writeFileSync(
      join(root, "docs/.vitepress/versions.jsonc"),
      JSON.stringify({
        latest: "current",
        versions: {
          current: { release: "1.0.1000", path: "src", label: "current", runtime: "workspace" },
        },
      }),
    );
    writeFileSync(join(root, "servers/language-server/package.json"), '{"version":"1.0.1000"}');
    expect(() => syncVsCodeVersion(root)).toThrow("reserved preview range");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
