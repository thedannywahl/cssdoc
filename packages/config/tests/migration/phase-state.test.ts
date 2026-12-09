import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  inspectMigrationPhaseState,
  migrateConfigFiles,
  migrateConfigText,
} from "../../src/migrate.ts";
import { withProject } from "./project.ts";

test("inspects report selection, version, and hashes without modifying input", () => {
  withProject((root) => {
    const source = '{ "rules": {} }\n';
    const options = {
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x" as const,
      reportPath: ".cssdoc-migration-report.json",
      journalPath: ".cssdoc-migration-journal.json",
    };
    writeFileSync(join(root, "cssdoc.json"), source);

    expect(inspectMigrationPhaseState(options)).toEqual({ hasReport: false, hasJournal: false });

    migrateConfigFiles(options);
    const migrated = readFileSync(join(root, "cssdoc.json"), "utf8");

    expect(inspectMigrationPhaseState(options)).toEqual({ hasReport: true, hasJournal: false });
    expect(() => inspectMigrationPhaseState({ ...options, files: ["other.json"] })).toThrow(
      "doesn't match the selected paths",
    );
    expect(() => inspectMigrationPhaseState({ ...options, sourceVersion: "0.19.x" })).toThrow(
      "source version",
    );

    writeFileSync(join(root, "cssdoc.json"), source);

    expect(() => inspectMigrationPhaseState(options)).toThrow("changed since phase state");

    writeFileSync(join(root, "cssdoc.json"), `${migrated}// changed\n`);

    expect(() => inspectMigrationPhaseState(options)).toThrow("changed since phase state");
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(`${migrated}// changed\n`);
  });
});

test("inspects pending journal hashes and rejects corrupt state", () => {
  withProject((root) => {
    const source = '{ "rules": {} }\n';
    const file = migrateConfigText(source, {
      sourceVersion: "0.20.x",
      path: "cssdoc.json",
    }).report.files[0];
    const options = {
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x" as const,
      reportPath: ".cssdoc-migration-report.json",
      journalPath: ".cssdoc-migration-journal.json",
    };
    writeFileSync(join(root, "cssdoc.json"), source);
    writeFileSync(
      join(root, options.journalPath),
      JSON.stringify({
        journalVersion: 1,
        sourceVersion: "0.20.x",
        targetVersion: "1.0",
        files: [{ file, state: "pending" }],
      }),
    );

    expect(inspectMigrationPhaseState(options)).toEqual({ hasReport: false, hasJournal: true });

    writeFileSync(join(root, options.journalPath), "{");

    expect(() => inspectMigrationPhaseState(options)).toThrow("JSON");
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(source);
  });
});
