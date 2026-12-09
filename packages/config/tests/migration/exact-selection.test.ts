import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { migrateConfigFiles, migrateConfigText } from "../../src/migrate.ts";
import { withProject } from "./project.ts";

test("exact-selection resume rejects a foreign journal before writing any file", () => {
  withProject((root) => {
    const source = '{ "rules": {} }\n';
    const planned = migrateConfigText(source, { sourceVersion: "0.20.x", path: "other.json" });
    writeFileSync(join(root, "first.json"), source);
    writeFileSync(join(root, "other.json"), source);
    writeFileSync(
      join(root, ".cssdoc-migration-journal.json"),
      JSON.stringify({
        journalVersion: 1,
        sourceVersion: "0.20.x",
        targetVersion: "1.0",
        files: [{ file: planned.report.files[0], state: "pending" }],
      }),
    );

    expect(() =>
      migrateConfigFiles({
        root,
        files: ["first.json"],
        sourceVersion: "0.20.x",
        resume: true,
        requireExactSelection: true,
      }),
    ).toThrow("doesn't match the selected paths");
    expect(readFileSync(join(root, "other.json"), "utf8")).toBe(source);
    expect(readFileSync(join(root, "first.json"), "utf8")).toBe(source);

    const result = migrateConfigFiles({
      root,
      files: ["other.json"],
      sourceVersion: "0.20.x",
      resume: true,
      requireExactSelection: true,
    });

    expect(result.changedFiles).toEqual(["other.json"]);
  });
});

test("exact-selection resume rejects a report for another selection", () => {
  withProject((root) => {
    const source = '{ "rules": {} }\n';
    writeFileSync(join(root, "first.json"), source);
    writeFileSync(join(root, "other.json"), source);
    migrateConfigFiles({ root, files: ["other.json"], sourceVersion: "0.20.x" });

    expect(() =>
      migrateConfigFiles({
        root,
        files: ["first.json"],
        sourceVersion: "0.20.x",
        resume: true,
        requireExactSelection: true,
      }),
    ).toThrow("doesn't match the selected paths");
    expect(readFileSync(join(root, "first.json"), "utf8")).toBe(source);
  });
});
