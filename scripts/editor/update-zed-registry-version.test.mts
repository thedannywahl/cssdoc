import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { updateRegistryVersion } from "./update-zed-registry-version.mts";

const registry = `[another]
version = "1.0.0"

[cssdoc-language-server]
submodule = "extensions/cssdoc-language-server"
path = "servers/zed"
version = "0.20.1"

[next]
version = "2.0.0"
`;

test("updates only the Zed registry entry", () => {
  expect(updateRegistryVersion(registry, "0.21.0")).toBe(
    registry.replace('version = "0.20.1"', 'version = "0.21.0"'),
  );
  expect(updateRegistryVersion(updateRegistryVersion(registry, "0.21.0"), "0.21.0")).toBe(
    updateRegistryVersion(registry, "0.21.0"),
  );
});

test("rejects a missing, duplicated, or unexpected registry entry", () => {
  expect(() => updateRegistryVersion("[other]\n", "1.0.0")).toThrow("Expected one");
  expect(() => updateRegistryVersion(registry + registry, "1.0.0")).toThrow("Expected one");
  expect(() =>
    updateRegistryVersion(registry.replace("servers/zed", "elsewhere"), "1.0.0"),
  ).toThrow("Unexpected Zed registry extension path");
});

test("validates the release version, submodule, and unique version field", () => {
  expect(() => updateRegistryVersion(registry, "1.2")).toThrow("Invalid release version");
  expect(() =>
    updateRegistryVersion(registry.replace("extensions/cssdoc-language-server", "other"), "1.0.0"),
  ).toThrow("Unexpected Zed registry submodule");
  expect(() => updateRegistryVersion(registry.replace('version = "0.20.1"', ""), "1.0.0")).toThrow(
    "Expected one Zed registry version",
  );
  expect(() =>
    updateRegistryVersion(
      registry.replace('version = "0.20.1"', 'version = "0.20.1"\nversion = "0.20.2"'),
      "1.0.0",
    ),
  ).toThrow("Expected one Zed registry version");
});

test("updates an entry at end of file without changing preceding sections", () => {
  const content = registry.slice(0, registry.indexOf("[next]"));

  expect(updateRegistryVersion(content, "1.0.0")).toBe(
    content.replace('version = "0.20.1"', 'version = "1.0.0"'),
  );
});

test("the command updates a supplied registry and rejects missing arguments", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-registry-"));
  try {
    const file = join(directory, "extensions.toml");
    const script = fileURLToPath(new URL("./update-zed-registry-version.mts", import.meta.url));
    writeFileSync(file, registry);
    const result = spawnSync(process.execPath, [script, file, "1.0.0"], { encoding: "utf8" });

    expect(result.status).toBe(0);
    expect(readFileSync(file, "utf8")).toContain('version = "1.0.0"\n\n[next]');

    const invalid = spawnSync(process.execPath, [script, file], { encoding: "utf8" });

    expect(invalid.status).not.toBe(0);
    expect(invalid.stderr).toContain("Usage: node update-zed-registry-version.mts");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
