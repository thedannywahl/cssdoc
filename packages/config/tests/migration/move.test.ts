import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  migrateConfigFiles,
  migrateCssDocDirectiveFiles,
  recordMigrationResolution,
} from "../../src/migrate.ts";
import { withProject } from "./project.ts";

test("explicitly remaps a missing report entry while retaining unresolved issues", () => {
  withProject((root) => {
    mkdirSync(join(root, "old"));
    const old = join(root, "old", "source.css");
    const destination = join(root, "source.css");
    writeFileSync(old, "/** @layout shell\n * @alpha\n */ .shell {}");
    const options = { root, files: ["old/source.css"], sourceVersion: "0.18.x" as const };
    const initial = migrateCssDocDirectiveFiles(options).report.files[0];

    expect(initial?.issues.length).toBeGreaterThan(0);

    const content = readFileSync(old, "utf8");
    renameSync(old, destination);
    rmdirSync(join(root, "old"));
    const missing = migrateCssDocDirectiveFiles({ ...options, resume: true }).report.files[0];
    const resolutionPath = join(root, "resolution.json");
    const resolutionOptions = {
      root,
      resolutionPath: "resolution.json",
      reportPath: ".cssdoc-source-migration-report.json",
      journalPath: ".cssdoc-source-migration-journal.json",
    };
    writeFileSync(
      resolutionPath,
      JSON.stringify({
        path: "source.css",
        movedFrom: "old/source.css",
        resolvedIssueIds: [],
        issueRanges: {},
      }),
    );
    const report = recordMigrationResolution(resolutionOptions);
    const file = report.files[0];

    expect(file?.path).toBe("source.css");
    expect(file?.issues.filter(({ code }) => code !== "file-moved")).toEqual(initial?.issues);
    expect(file?.issues.map(({ code }) => code)).toContain("file-moved");
    expect(file?.issues.map(({ code }) => code)).not.toContain("file-missing");
    expect(file?.beforeSha256).toBe(missing?.beforeSha256);
    expect(file?.afterSha256).toBe(missing?.afterSha256);
    expect(readFileSync(destination, "utf8")).toBe(content);

    writeFileSync(
      resolutionPath,
      JSON.stringify({
        path: "source.css",
        resolvedIssueIds: file?.issues.map(({ id }) => id),
        issueRanges: {},
      }),
    );
    recordMigrationResolution(resolutionOptions);
    const resumed = migrateCssDocDirectiveFiles({ root, sourceVersion: "0.18.x", resume: true });

    expect(resumed.changedFiles).toEqual([]);
    expect(resumed.report.files[0]?.issues).toEqual([]);
    expect(readFileSync(destination, "utf8")).toBe(content);
  });
});

test("rejects a move when the destination differs from the saved fingerprint", () => {
  withProject((root) => {
    const old = join(root, "old.css");
    writeFileSync(old, "/** @layout shell */ .shell {}");
    const options = { root, files: ["old.css"], sourceVersion: "0.18.x" as const };
    migrateCssDocDirectiveFiles(options);
    renameSync(old, join(root, "new.css"));
    migrateCssDocDirectiveFiles({ ...options, resume: true });
    writeFileSync(join(root, "new.css"), "different content");
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "new.css",
        movedFrom: "old.css",
        resolvedIssueIds: [],
        issueRanges: {},
      }),
    );
    const reportPath = join(root, ".cssdoc-source-migration-report.json");
    const report = readFileSync(reportPath, "utf8");

    expect(() =>
      recordMigrationResolution({
        root,
        resolutionPath: "resolution.json",
        reportPath: ".cssdoc-source-migration-report.json",
        journalPath: ".cssdoc-source-migration-journal.json",
      }),
    ).toThrow("fingerprint");
    expect(readFileSync(reportPath, "utf8")).toBe(report);
    expect(readFileSync(join(root, "new.css"), "utf8")).toBe("different content");
  });
});

test("refuses conflicting state and unsafe previous paths without changing the report", () => {
  withProject((root) => {
    const old = join(root, "old.css");
    const destination = join(root, "new.css");
    writeFileSync(old, "/** @layout shell */ .shell {}");
    const options = { root, files: ["old.css"], sourceVersion: "0.18.x" as const };
    migrateCssDocDirectiveFiles(options);
    renameSync(old, destination);
    migrateCssDocDirectiveFiles({ ...options, resume: true });
    const reportPath = join(root, ".cssdoc-source-migration-report.json");
    const journalPath = join(root, ".cssdoc-source-migration-journal.json");
    const report = readFileSync(reportPath, "utf8");
    const resolutionPath = join(root, "resolution.json");
    const input = { path: "new.css", movedFrom: "old.css", resolvedIssueIds: [], issueRanges: {} };
    const resolveMove = () =>
      recordMigrationResolution({
        root,
        resolutionPath: "resolution.json",
        reportPath: ".cssdoc-source-migration-report.json",
        journalPath: ".cssdoc-source-migration-journal.json",
      });
    writeFileSync(resolutionPath, JSON.stringify(input));
    writeFileSync(old, readFileSync(destination));

    expect(resolveMove).toThrow("still exists");

    unlinkSync(old);
    symlinkSync(destination, old);

    expect(resolveMove).toThrow("Symbolic links");

    unlinkSync(old);
    symlinkSync(join(root, "does-not-exist"), old);

    expect(resolveMove).toThrow("Symbolic links");

    unlinkSync(old);
    writeFileSync(resolutionPath, JSON.stringify({ ...input, movedFrom: "../old.css" }));

    expect(resolveMove).toThrow("project-relative");

    writeFileSync(resolutionPath, JSON.stringify(input));
    writeFileSync(journalPath, "{}");

    expect(resolveMove).toThrow("pending migration journal");

    unlinkSync(journalPath);
    writeFileSync(resolutionPath, JSON.stringify({ ...input, resolvedIssueIds: ["anything"] }));

    expect(resolveMove).toThrow("separately");
    expect(readFileSync(reportPath, "utf8")).toBe(report);
  });
});

test("refuses a destination already tracked in the report", () => {
  withProject((root) => {
    writeFileSync(join(root, "old.css"), ".old {}");
    writeFileSync(join(root, "new.css"), ".old {}");
    const options = { root, files: ["old.css", "new.css"], sourceVersion: "0.18.x" as const };
    migrateCssDocDirectiveFiles(options);
    unlinkSync(join(root, "old.css"));
    migrateCssDocDirectiveFiles({ ...options, resume: true });
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "new.css",
        movedFrom: "old.css",
        resolvedIssueIds: [],
        issueRanges: {},
      }),
    );
    const reportPath = join(root, ".cssdoc-source-migration-report.json");
    const report = readFileSync(reportPath, "utf8");

    expect(() =>
      recordMigrationResolution({
        root,
        resolutionPath: "resolution.json",
        reportPath: ".cssdoc-source-migration-report.json",
        journalPath: ".cssdoc-source-migration-journal.json",
      }),
    ).toThrow("already contains");
    expect(readFileSync(reportPath, "utf8")).toBe(report);
    expect(readFileSync(join(root, "new.css"), "utf8")).toBe(".old {}");
  });
});

test("refuses a move without a trusted nonempty migrated fingerprint", () => {
  withProject((root) => {
    const options = { root, files: ["old.css"], sourceVersion: "0.18.x" as const };
    migrateCssDocDirectiveFiles(options);
    writeFileSync(join(root, "new.css"), "");
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "new.css",
        movedFrom: "old.css",
        resolvedIssueIds: [],
        issueRanges: {},
      }),
    );
    const reportPath = join(root, ".cssdoc-source-migration-report.json");
    const report = readFileSync(reportPath, "utf8");

    expect(() =>
      recordMigrationResolution({
        root,
        resolutionPath: "resolution.json",
        reportPath: ".cssdoc-source-migration-report.json",
        journalPath: ".cssdoc-source-migration-journal.json",
      }),
    ).toThrow("fingerprint");
    expect(readFileSync(reportPath, "utf8")).toBe(report);
    expect(readFileSync(join(root, "new.css"), "utf8")).toBe("");
  });
});

test("refuses to remap configuration entries with structure-policy provenance", () => {
  withProject((root) => {
    const old = join(root, "old.json");
    const destination = join(root, "new.json");
    writeFileSync(old, JSON.stringify({ structureIgnore: ["local"] }));
    const options = { root, files: ["old.json"], sourceVersion: "0.20.x" as const };
    const first = migrateConfigFiles(options);

    expect(first.report.files[0]?.legacyStructureIgnore).toBeDefined();

    renameSync(old, destination);
    migrateConfigFiles({ ...options, resume: true });
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "new.json",
        movedFrom: "old.json",
        resolvedIssueIds: [],
        issueRanges: {},
      }),
    );
    const reportPath = join(root, ".cssdoc-migration-report.json");
    const report = readFileSync(reportPath, "utf8");

    expect(() =>
      recordMigrationResolution({
        root,
        resolutionPath: "resolution.json",
        reportPath: ".cssdoc-migration-report.json",
        journalPath: ".cssdoc-migration-journal.json",
      }),
    ).toThrow("structure-policy provenance");
    expect(readFileSync(reportPath, "utf8")).toBe(report);
  });
});
