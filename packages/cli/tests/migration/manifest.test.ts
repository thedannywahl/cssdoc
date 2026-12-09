import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { readMigrationManifest, writeMigrationManifest } from "../../src/migration/manifest.ts";
import { MIGRATION_STATE_PATHS, preflightMigration } from "../../src/migration/preflight.ts";

function withProject(run: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-migration-manifest-"));
  try {
    writeFileSync(join(root, "button[1].css"), ".x {}");
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("persists frozen paths exclusively and reads literal glob characters on resume", () => {
  withProject((root) => {
    const selection = preflightMigration(root, [], ["*.css"]);
    const manifest = writeMigrationManifest(selection, "0.20.x");

    expect(manifest.sources).toEqual(["button[1].css"]);
    expect(readMigrationManifest(root, "0.20.x")).toEqual(manifest);
    expect(() => writeMigrationManifest(selection, "0.20.x")).toThrow("EEXIST");
    expect(() => readMigrationManifest(root, "0.19.x")).toThrow("source version does not match");
  });
});

test("rejects corrupt, noncanonical, and conflicting saved state", () => {
  withProject((root) => {
    const selection = preflightMigration(root, [], ["*.css"]);
    const manifest = writeMigrationManifest(selection, "0.20.x");
    const path = join(root, MIGRATION_STATE_PATHS.manifest);

    writeFileSync(path, JSON.stringify({ ...manifest, sources: ["./button[1].css"] }));

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("Noncanonical");

    writeFileSync(path, JSON.stringify({ ...manifest, sources: ["../outside.css"] }));

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("project-relative");

    writeFileSync(path, JSON.stringify({ ...manifest, statePaths: {} }));

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("state paths");

    writeFileSync(path, JSON.stringify({ ...manifest, sources: "entry.css" }));

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("Invalid source paths");

    writeFileSync(path, JSON.stringify({ ...manifest, configs: [], sources: [] }));

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("no selected inputs");

    writeFileSync(path, JSON.stringify({ ...manifest, manifestVersion: 2 }));

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("Invalid migration coordinator");

    writeFileSync(path, JSON.stringify({ ...manifest, rootInode: "wrong" }));

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("root or source version");

    writeFileSync(path, JSON.stringify({ ...manifest, configs: [MIGRATION_STATE_PATHS.manifest] }));

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow(
      "collides with reserved state path",
    );

    writeFileSync(
      path,
      JSON.stringify({ ...manifest, sources: [...manifest.sources, ...manifest.sources] }),
    );

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("duplicate");

    writeFileSync(path, "{");

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("JSON");
  });
});

test("rejects a changed or newly governing config when resuming source migration", () => {
  withProject((root) => {
    writeFileSync(join(root, "shared.json"), '{"configVersion":1}');
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"extends":["./shared.json"]}');
    const selection = preflightMigration(root, [], ["*.css"]);
    writeMigrationManifest(selection, "0.20.x");

    expect(readMigrationManifest(root, "0.20.x").configDependencies).toHaveLength(2);

    writeFileSync(join(root, "shared.json"), '{"configVersion":1,"rules":{}}');

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("config dependencies changed");
  });
  withProject((root) => {
    const selection = preflightMigration(root, [], ["*.css"]);
    writeMigrationManifest(selection, "0.20.x");
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1}');

    expect(() => readMigrationManifest(root, "0.20.x")).toThrow("config dependencies changed");
  });
});
