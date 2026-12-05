import { expect, test } from "vite-plus/test";

import {
  migrateConfigText,
  parseCssDocConfigMigrationReport,
  recordCssDocConfigMigrationResolution,
} from "../../src/migrate.ts";

const migrationOptions = { sourceVersion: "0.20.x", path: "cssdoc.json" } as const;

test("validates persisted report versions, issue codes, and file status invariants", () => {
  const migrated = migrateConfigText(
    '{ "rules": { "missing-summary": "warn" } }',
    migrationOptions,
  );

  expect(parseCssDocConfigMigrationReport(JSON.stringify(migrated.report))).toEqual(
    migrated.report,
  );

  expect(() =>
    parseCssDocConfigMigrationReport(JSON.stringify({ ...migrated.report, reportVersion: 2 })),
  ).toThrow("Unsupported migration report version");
  expect(() =>
    parseCssDocConfigMigrationReport(
      JSON.stringify({
        sourceVersion: migrated.report.sourceVersion,
        targetVersion: migrated.report.targetVersion,
        files: migrated.report.files,
      }),
    ),
  ).toThrow("Unsupported migration report version");

  const unchanged = migrateConfigText(
    '{ "configVersion": 1, "rules": { "missing-summary": "warn" } }',
    migrationOptions,
  );
  const inconsistentStatus = {
    ...unchanged.report,
    files: unchanged.report.files.map((file) => ({ ...file, status: "migrated" })),
  };

  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(inconsistentStatus))).toThrow(
    "Inconsistent migration status",
  );

  const review = migrateConfigText('{ "unknownSetting": true }', migrationOptions);
  const invalidIssueCode = {
    ...review.report,
    files: review.report.files.map((file) => ({
      ...file,
      issues: file.issues.map((issue) => ({ ...issue, code: "unknown-report-code" })),
    })),
  };

  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(invalidIssueCode))).toThrow(
    "Invalid migration issue fields",
  );

  for (const code of ["post-migration-warning", "source-edit-conflict"]) {
    const report = {
      ...review.report,
      files: review.report.files.map((file) => ({
        ...file,
        issues: file.issues.map((issue) => ({ ...issue, code })),
      })),
    };

    expect(() => parseCssDocConfigMigrationReport(JSON.stringify(report))).toThrow(
      "Invalid migration issue fields",
    );
  }

  const fileFailure = {
    ...review.report,
    files: review.report.files.map((file) => ({
      ...file,
      issues: file.issues.map((issue) => ({ ...issue, code: "file-missing" })),
    })),
  };

  expect(
    parseCssDocConfigMigrationReport(JSON.stringify(fileFailure)).files[0]?.issues[0]?.code,
  ).toBe("file-missing");
});

test("rejects malformed or non-project-relative persisted report data", () => {
  expect(() => parseCssDocConfigMigrationReport("{")).toThrow(SyntaxError);

  const result = migrateConfigText(
    '{ "configVersion": 1, "rules": { "missing-summary": "warn" } }',
    migrationOptions,
  );
  const outsideProject = {
    ...result.report,
    files: result.report.files.map((file) => ({ ...file, path: "../outside.json" })),
  };

  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(outsideProject))).toThrow(
    "Invalid migration file fields",
  );

  const absolutePath = {
    ...result.report,
    files: result.report.files.map((file) => ({ ...file, path: "C:/outside.json" })),
  };

  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(absolutePath))).toThrow(
    "Invalid migration file fields",
  );

  const extendedReport = { ...result.report, extraField: true };

  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(extendedReport))).toThrow(
    "Invalid migration report root",
  );
});

test("preserves unresolved report state on no-op reruns and resumes unchanged legacy input", () => {
  const source = '{ "render": { "sectionOrder": ["demo"] } }';
  const first = migrateConfigText(source, migrationOptions);
  const previousFile = first.report.files[0];

  expect(previousFile?.status).toBe("needs-review");

  const noOp = migrateConfigText(first.content, { ...migrationOptions, previousFile });

  expect(noOp.content).toBe(first.content);
  expect(JSON.stringify(noOp.report)).toBe(JSON.stringify(first.report));
  expect(noOp.report.files[0]?.issues).toEqual(previousFile?.issues);

  const resumed = migrateConfigText(source, { ...migrationOptions, previousFile });

  expect(resumed.content).toBe(first.content);
  expect(resumed.report.files[0]?.issues).toEqual(previousFile?.issues);
});

test("doesn't overwrite content changed since the prior migration report", () => {
  const first = migrateConfigText('{ "render": { "sectionOrder": ["demo"] } }', migrationOptions);
  const previousFile = first.report.files[0];
  const changedSource = `${first.content}\n// Author edit\n`;
  const rerun = migrateConfigText(changedSource, { ...migrationOptions, previousFile });

  expect(rerun.content).toBe(changedSource);
  expect(rerun.report.files[0]).toMatchObject({
    status: "needs-review",
    beforeSha256: rerun.report.files[0]?.afterSha256,
    issues: [...(previousFile?.issues ?? []), expect.objectContaining({ code: "file-changed" })],
  });
  expect(() =>
    migrateConfigText(changedSource, {
      ...migrationOptions,
      path: "other.json",
      previousFile,
    }),
  ).toThrow("Previous migration report path doesn't match");
});

test("records author resolutions, refreshes remaining ranges, and retains other issues", () => {
  const first = migrateConfigText(
    '{ "render": { "sectionOrder": ["demo", "usage"] }, "unknownSetting": true }',
    migrationOptions,
  );
  const file = first.report.files[0];
  const demoIssue = file?.issues.find((issue) => issue.reason.includes("without `examples`"));
  const settingIssue = file?.issues.find((issue) => issue.reason.includes("unknownSetting"));

  expect(demoIssue).toBeDefined();
  expect(settingIssue).toBeDefined();

  if (file === undefined || demoIssue === undefined || settingIssue === undefined) {
    throw new Error("Missing migration fixture issues.");
  }

  const reviewedContent = first.content.replace('"demo"', '"examples"');
  const settingStart = reviewedContent.indexOf('"unknownSetting"');
  const resolvedIssueIds = [demoIssue.id];
  const issueRanges = Object.fromEntries(
    file.issues
      .filter((issue) => !resolvedIssueIds.includes(issue.id))
      .map((issue) => [
        issue.id,
        issue.id === settingIssue.id
          ? { start: settingStart, end: settingStart + '"unknownSetting"'.length }
          : null,
      ]),
  );
  const resolved = recordCssDocConfigMigrationResolution(first.report, {
    path: file.path,
    content: reviewedContent,
    resolvedIssueIds,
    issueRanges,
  });

  const updatedFile = resolved.files[0];

  expect(updatedFile?.status).toBe("needs-review");
  expect(updatedFile?.beforeSha256).toBe(updatedFile?.afterSha256);
  expect(updatedFile?.beforeSha256).not.toBe(file.beforeSha256);
  expect(updatedFile?.issues).toEqual([
    {
      ...settingIssue,
      range: { start: settingStart, end: settingStart + '"unknownSetting"'.length },
    },
  ]);
  expect(() =>
    recordCssDocConfigMigrationResolution(first.report, {
      path: file.path,
      content: reviewedContent,
      resolvedIssueIds: [demoIssue.id],
      issueRanges: {},
    }),
  ).toThrow("every unresolved issue");
  expect(() =>
    recordCssDocConfigMigrationResolution(first.report, {
      path: file.path,
      content: reviewedContent,
      resolvedIssueIds: ["unknown-issue"],
      issueRanges: {},
    }),
  ).toThrow("isn't present");
});
