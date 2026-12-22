import { existsSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  MigrationStateError,
  migrateConfigFiles,
  migrateConfigText,
  recordMigrationResolution,
  resolveMigrationProjectPath,
} from "../../src/migrate.ts";
import { parseJournal, resolveProjectPath } from "../../src/migration/state-io.ts";
import { withProject } from "./project.ts";

interface MigrationFileResult {
  legacyStructureIgnore?: unknown;
  structureIgnoreContext?: unknown;
  changes?: readonly unknown[];
  issues?: ReadonlyArray<{ code: string; id: string }>;
}

/** Asserts structure-policy provenance remains stable across missing and restored files. */
function expectRetainedStructurePolicy(
  first: MigrationFileResult | undefined,
  missing: MigrationFileResult | undefined,
): void {
  expect(missing?.legacyStructureIgnore).toEqual(first?.legacyStructureIgnore);
  expect(missing?.structureIgnoreContext).toEqual(first?.structureIgnoreContext);
  expect(missing?.changes).toEqual(first?.changes);
  expect(missing?.issues?.map(({ code }) => code)).toContain("file-missing");
}

test("reports invalid or missing migration state with stable codes without modifying files", () => {
  withProject((root) => {
    const config = join(root, "cssdoc.json");
    const report = join(root, ".cssdoc-migration-report.json");
    const journal = join(root, ".cssdoc-migration-journal.json");
    const source = '{ "rules": {} }\n';
    const options = { root, sourceVersion: "0.20.x" as const, resume: true };
    writeFileSync(config, source);
    const expectCode = (code: string, path: string) => {
      const run = () => migrateConfigFiles(options);

      expect(run).toThrow(MigrationStateError);
      expect(run).toThrow(expect.objectContaining({ code, path }));
      expect(readFileSync(config, "utf8")).toBe(source);
    };

    expectCode("report-missing", ".cssdoc-migration-report.json");
    writeFileSync(report, "{ invalid");
    expectCode("report-invalid", ".cssdoc-migration-report.json");
    writeFileSync(report, Buffer.from([0xff]));
    expectCode("report-invalid", ".cssdoc-migration-report.json");
    writeFileSync(report, JSON.stringify({ reportVersion: 2 }));
    expectCode("report-version-unsupported", ".cssdoc-migration-report.json");
    rmSync(report);
    writeFileSync(journal, "{}");
    expectCode("journal-invalid", ".cssdoc-migration-journal.json");

    expect(readFileSync(journal, "utf8")).toBe("{}");
  });
});

test("retains known fingerprints when a previously migrated file is missing", () => {
  withProject((root) => {
    const config = join(root, "cssdoc.json");
    const options = { root, files: ["cssdoc.json"], sourceVersion: "0.20.x" as const };
    writeFileSync(config, '{ "rules": {} }\n');
    const first = migrateConfigFiles(options).report.files[0];
    const migratedContent = readFileSync(config, "utf8");
    rmSync(config);

    const missing = migrateConfigFiles({ ...options, resume: true }).report.files[0];

    expect(missing).toMatchObject({
      status: "needs-review",
      beforeSha256: first?.beforeSha256,
      afterSha256: first?.afterSha256,
    });
    expect(missing?.issues.map(({ code }) => code)).toContain("file-missing");

    writeFileSync(config, migratedContent);
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "cssdoc.json",
        resolvedIssueIds: missing?.issues.map(({ id }) => id),
        issueRanges: {},
      }),
    );
    recordMigrationResolution({
      root,
      resolutionPath: "resolution.json",
    });
    const resumed = migrateConfigFiles({ ...options, resume: true });

    expect(resumed.report.files[0]?.issues).toEqual([]);
    expect(readFileSync(config, "utf8")).toBe(migratedContent);
  });
});

test("retains structure-policy provenance when a migrated config is missing", () => {
  withProject((root) => {
    const config = join(root, "cssdoc.json");
    writeFileSync(join(root, "base.json"), JSON.stringify({ structureIgnore: ["shared"] }));
    writeFileSync(config, JSON.stringify({ extends: ["./base.json"], structureIgnore: ["local"] }));
    const options = { root, files: ["cssdoc.json"], sourceVersion: "0.20.x" as const };
    const first = migrateConfigFiles(options).report.files[0];

    expect(first?.legacyStructureIgnore).toEqual({ kind: "add", patterns: ["local"] });
    expect(first?.structureIgnoreContext?.inherited).toEqual(["shared"]);
    expect(first?.changes?.length).toBeGreaterThan(0);

    const migratedContent = readFileSync(config, "utf8");
    rmSync(config);

    const missing = migrateConfigFiles({ ...options, resume: true }).report.files[0];

    expectRetainedStructurePolicy(first, missing);

    writeFileSync(config, migratedContent);
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "cssdoc.json",
        resolvedIssueIds: missing?.issues.map(({ id }) => id),
        issueRanges: {},
      }),
    );
    const restored = recordMigrationResolution({
      root,
      resolutionPath: "resolution.json",
      reportPath: ".cssdoc-migration-report.json",
      journalPath: ".cssdoc-migration-journal.json",
    }).files[0];

    expect(restored?.legacyStructureIgnore).toEqual(first?.legacyStructureIgnore);
    expect(restored?.structureIgnoreContext).toEqual(first?.structureIgnoreContext);
  });
});

test("records reviewed issues in a saved report and resumes the edited file", () => {
  withProject((root) => {
    const source = '{ "render": { "sectionOrder": ["demo"] }, "unknownSetting": true }\n';
    writeFileSync(join(root, "cssdoc.json"), source);
    const first = migrateConfigFiles({ root, files: ["cssdoc.json"], sourceVersion: "0.20.x" });
    const issues = first.report.files[0]?.issues ?? [];

    expect(issues.length).toBeGreaterThan(1);

    const content = `${readFileSync(join(root, "cssdoc.json"), "utf8")}// reviewed\n`;
    writeFileSync(join(root, "cssdoc.json"), content);
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "cssdoc.json",
        resolvedIssueIds: [issues[0]?.id],
        issueRanges: Object.fromEntries(issues.slice(1).map(({ id }) => [id, null])),
      }),
    );
    const options = {
      root,
      resolutionPath: "resolution.json",
      reportPath: ".cssdoc-migration-report.json",
      journalPath: ".cssdoc-migration-journal.json",
    };
    writeFileSync(join(root, options.journalPath), "{}");

    expect(() => recordMigrationResolution(options)).toThrow("pending migration journal");

    rmSync(join(root, options.journalPath));
    const updated = recordMigrationResolution(options);

    expect(updated.files[0]?.issues.map(({ id }) => id)).toEqual(
      issues.slice(1).map(({ id }) => id),
    );

    const resumed = migrateConfigFiles({ root, sourceVersion: "0.20.x", resume: true });

    expect(resumed.report).toEqual(updated);
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(content);
  });
});

test("rejects malformed or unsafe migration resolutions without changing the report", () => {
  withProject((root) => {
    writeFileSync(join(root, "cssdoc.json"), '{ "unknownSetting": true }\n');
    migrateConfigFiles({ root, files: ["cssdoc.json"], sourceVersion: "0.20.x" });
    const options = {
      root,
      resolutionPath: "review.json",
      reportPath: ".cssdoc-migration-report.json",
      journalPath: ".cssdoc-migration-journal.json",
    };
    const original = readFileSync(join(root, options.reportPath), "utf8");
    for (const resolution of [
      { path: "../outside", resolvedIssueIds: [], issueRanges: {} },
      { path: options.reportPath, resolvedIssueIds: [], issueRanges: {} },
      { path: "cssdoc.json", resolvedIssueIds: ["unknown"], issueRanges: {} },
      { path: "cssdoc.json", resolvedIssueIds: [], issueRanges: { bad: { start: -1, end: 0 } } },
    ]) {
      writeFileSync(join(root, options.resolutionPath), JSON.stringify(resolution));

      expect(() => recordMigrationResolution(options)).toThrow(/.+/u);
      expect(readFileSync(join(root, options.reportPath), "utf8")).toBe(original);
    }
  });
});

test("rejects paths outside the project before creating migration state", () => {
  withProject((root) => {
    expect(() =>
      migrateConfigFiles({
        root,
        files: ["../outside.json"],
        sourceVersion: "0.20.x",
      }),
    ).toThrow("project-relative");
    expect(existsSync(join(root, ".cssdoc-migration-report.json"))).toBe(false);
    expect(existsSync(join(root, ".cssdoc-migration-journal.json"))).toBe(false);
  });
});

test("resolves migration preflight paths without allowing traversal", () => {
  withProject((root) => {
    writeFileSync(join(root, "safe.css"), ".safe {}");

    expect(resolveMigrationProjectPath(root, "safe.css")).toMatchObject({ relative: "safe.css" });
    expect(() => resolveMigrationProjectPath(root, "../outside.css")).toThrow("project-relative");
    expect(() => resolveMigrationProjectPath(root, "missing/child.css")).toThrow(
      "Parent directory does not exist",
    );
  });
});

test.skipIf(process.platform === "win32")("refuses symlinks in migration paths", () => {
  withProject((root) => {
    writeFileSync(join(root, "regular"), "data");
    symlinkSync("regular", join(root, "link"));

    expect(() => resolveProjectPath(root, "link")).toThrow("Symbolic links are not allowed");
    expect(() => resolveMigrationProjectPath(root, "link")).toThrow(
      "Symbolic links are not allowed",
    );
  });
});

test("refuses non-directory parents in migration paths", () => {
  withProject((root) => {
    writeFileSync(join(root, "regular"), "data");

    expect(() => resolveProjectPath(root, "regular/nested.json")).toThrow(
      "A parent path component is not a directory",
    );
  });
});

test("rejects duplicated paths and invalid states in a migration journal", () => {
  const file = migrateConfigText("{}", {
    path: "cssdoc.json",
    sourceVersion: "0.20.x",
  }).report.files[0];
  const journal = (files: unknown[]) =>
    JSON.stringify({
      journalVersion: 1,
      sourceVersion: "0.20.x",
      targetVersion: "1.0",
      files,
    });

  expect(() =>
    parseJournal(
      journal([
        { file, state: "pending" },
        { file, state: "written" },
      ]),
    ),
  ).toThrow("Duplicate migration file path: cssdoc.json");
  expect(() => parseJournal(journal([{ file, state: "unknown" }]))).toThrow(
    "Invalid migration journal file entry",
  );
});
