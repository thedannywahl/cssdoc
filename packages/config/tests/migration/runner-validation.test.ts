import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { migrateConfigFiles } from "../../src/migrate.ts";
import { withProject } from "./project.ts";

test("validates migration state and input paths before writing", () => {
  withProject((root) => {
    const options = { root, sourceVersion: "0.20.x" as const };

    expect(() =>
      migrateConfigFiles({ ...options, reportPath: "same.json", journalPath: "same.json" }),
    ).toThrow("must be different");
    expect(() => migrateConfigFiles(options)).toThrow("at least one config path");
    expect(() => migrateConfigFiles({ ...options, resume: true })).toThrow("no saved run");
    expect(() =>
      migrateConfigFiles({ ...options, files: ["cssdoc.json", "./cssdoc.json"] }),
    ).toThrow("must be unique");
    expect(() =>
      migrateConfigFiles({ ...options, files: [".cssdoc-migration-report.json"] }),
    ).toThrow("cannot also be a config input");
  });
});

test("requires explicit resume and the original source version for an existing report", () => {
  withProject((root) => {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1}');
    const options = { root, files: ["cssdoc.json"], sourceVersion: "0.20.x" as const };
    migrateConfigFiles(options);

    expect(() => migrateConfigFiles(options)).toThrow("pass resume: true");
    expect(() => migrateConfigFiles({ ...options, sourceVersion: "0.19.x", resume: true })).toThrow(
      "source version doesn't match",
    );
  });
});
