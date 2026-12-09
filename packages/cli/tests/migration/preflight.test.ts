import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { MIGRATION_STATE_PATHS, preflightMigration } from "../../src/migration/preflight.ts";

function withProject(run: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-migration-preflight-"));
  try {
    mkdirSync(join(root, "src"));
    writeFileSync(join(root, "src", "entry.css"), ".x {}");
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("requires explicit selection of inherited and governing legacy configs before writes", () => {
  withProject((root) => {
    writeFileSync(join(root, "shared.json"), "{}");
    writeFileSync(join(root, "cssdoc.json"), '{"extends":["./shared.json"]}');

    expect(() => preflightMigration(root, ["cssdoc.json"], ["src/*.css"])).toThrow("shared.json");
    expect(() => preflightMigration(root, [], ["src/*.css"])).toThrow("cssdoc.json, shared.json");
    expect(preflightMigration(root, ["shared.json", "cssdoc.json"], ["src/*.css"])).toEqual({
      root: realpathSync(root),
      configs: ["cssdoc.json", "shared.json"],
      sources: ["src/entry.css"],
    });
  });
});

test("rejects state collisions and existing state for selected phases", () => {
  withProject((root) => {
    writeFileSync(join(root, MIGRATION_STATE_PATHS.configReport), "{}");

    expect(() => preflightMigration(root, [MIGRATION_STATE_PATHS.configReport], [])).toThrow(
      "collides with reserved state path",
    );

    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1}');

    expect(() => preflightMigration(root, ["cssdoc.json"], [])).toThrow("state already exists");
    expect(preflightMigration(root, [], ["src/*.css"]).sources).toEqual(["src/entry.css"]);
    expect(() => preflightMigration(root, ["src/entry.css"], ["src/*.css"])).toThrow(
      "both a config and a source",
    );

    writeFileSync(join(root, MIGRATION_STATE_PATHS.manifest), "{}");

    expect(() => preflightMigration(root, [], ["src/*.css"])).toThrow("state already exists");
    expect(() => preflightMigration(root, [], [])).toThrow("Select at least one");
  });
});

test.skipIf(process.platform === "win32")("rejects symlinked state paths", () => {
  withProject((root) => {
    symlinkSync("src/entry.css", join(root, MIGRATION_STATE_PATHS.sourceJournal));

    expect(() => preflightMigration(root, [], ["src/*.css"])).toThrow("Symbolic links");
  });
});
