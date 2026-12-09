import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { selectMigrationConfigs, selectMigrationSources } from "../../src/migration/selection.ts";

function withProject(run: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-migration-selection-"));
  try {
    for (const directory of ["src", "src/nested", "node_modules", "dist"]) {
      mkdirSync(join(root, directory), { recursive: true });
    }
    for (const file of ["src/b.css", "src/nested/a.css", "node_modules/x.css", "dist/x.css"]) {
      writeFileSync(join(root, file), ".x {}");
    }
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("expands source patterns deterministically, deduplicating and excluding generated files", () => {
  withProject((root) => {
    expect(selectMigrationSources(root, ["**/*.css", String.raw`src\b.css`])).toEqual([
      "src/b.css",
      "src/nested/a.css",
    ]);
    expect(() => selectMigrationSources(root, ["node_modules/*.css"])).toThrow(
      "matched no CSS files",
    );
    expect(() => selectMigrationSources(root, ["missing/*.css"])).toThrow("matched no CSS files");
  });
});

test("rejects escaping, absolute, and ambiguous source patterns", () => {
  withProject((root) => {
    for (const pattern of ["../*.css", "/tmp/*.css", String.raw`C:\outside\*.css`]) {
      expect(() => selectMigrationSources(root, [pattern])).toThrow("project-relative");
    }

    expect(() => selectMigrationSources(root, ["{..,src}/*.css"])).toThrow("Ambiguous traversal");
  });
});

test("validates and deduplicates selected config files before migration", () => {
  withProject((root) => {
    writeFileSync(join(root, "src", "cssdoc.json"), "{}");

    expect(
      selectMigrationConfigs(root, [String.raw`src\cssdoc.json`, "src/./cssdoc.json"]),
    ).toEqual(["src/cssdoc.json"]);
    expect(() => selectMigrationConfigs(root, ["src"])).toThrow("isn't a regular file");
    expect(() => selectMigrationConfigs(root, ["../cssdoc.json"])).toThrow("project-relative");
    expect(() => selectMigrationConfigs(root, ["missing.json"])).toThrow("ENOENT");
  });
});

test.skipIf(process.platform === "win32")("rejects symlinked input files and directories", () => {
  withProject((root) => {
    symlinkSync("b.css", join(root, "src/link.css"));
    symlinkSync("src", join(root, "linked"));

    expect(() => selectMigrationSources(root, ["src/link.css"])).toThrow("Symbolic links");
    expect(() => selectMigrationSources(root, ["linked/*.css"])).toThrow("Symbolic links");
  });
});
