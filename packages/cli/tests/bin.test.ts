import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { parseCssDocConfigMigrationReport } from "@cssdoc/config/migrate";
import { expect, test } from "vite-plus/test";

test("the published executable delegates to the CLI and exposes its commands", () => {
  const bin = fileURLToPath(new URL("../bin/cssdoc.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [bin, "--help"], { encoding: "utf8" });

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("lint");
  expect(result.stdout).toContain("Usage:");
});

test("the published executable records an explicitly moved migration entry", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-move-"));
  const bin = fileURLToPath(new URL("../bin/cssdoc.mjs", import.meta.url));
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [bin, ...args], { cwd: dir, encoding: "utf8" });
  try {
    writeFileSync(join(dir, "old.css"), ".button {}");
    const first = run("migrate-source", "old.css", "--source-version", "0.20.x");

    expect(first.stderr).toBe("");
    expect(first.status).toBe(0);

    renameSync(join(dir, "old.css"), join(dir, "new.css"));
    const missing = run("migrate-source", "--source-version", "0.20.x", "--resume");

    expect(missing.stderr).toBe("");
    expect(missing.status).toBe(1);

    writeFileSync(
      join(dir, "review.json"),
      JSON.stringify({
        path: "new.css",
        movedFrom: "old.css",
        resolvedIssueIds: [],
        issueRanges: {},
      }),
    );
    const result = run(
      "resolve-migration",
      "review.json",
      "--report",
      ".cssdoc-source-migration-report.json",
      "--journal",
      ".cssdoc-source-migration-journal.json",
    );

    expect(result.stderr).toBe("");
    expect(result.status).toBe(1);
    expect(parseCssDocConfigMigrationReport(result.stdout).files[0]).toMatchObject({
      path: "new.css",
      issues: [{ code: "file-moved" }],
    });
    expect(readFileSync(join(dir, "new.css"), "utf8")).toBe(".button {}");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 30_000);

test("the published executable migrates repeated selections and resumes them", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-combined-"));
  const bin = fileURLToPath(new URL("../bin/cssdoc.mjs", import.meta.url));
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [bin, ...args], { cwd: dir, encoding: "utf8" });
  try {
    writeFileSync(join(dir, "shared.json"), '{"rules":{}}');
    writeFileSync(join(dir, "cssdoc.json"), '{"extends":["./shared.json"]}');
    writeFileSync(join(dir, "entry.css"), ".button {}");
    const first = run(
      "migrate",
      "--source-version",
      "0.20.x",
      "--config",
      "cssdoc.json",
      "--config",
      "shared.json",
      "--source",
      "*.css",
      "--source",
      "entry.css",
    );

    expect(first.stderr).toBe("");
    expect(first.status).toBe(0);
    expect(JSON.parse(first.stdout)).toMatchObject({
      status: "completed",
      config: { status: "completed", changedFiles: 2 },
      source: { status: "completed" },
    });

    const resumed = run("migrate", "--source-version", "0.20.x", "--resume");

    expect(resumed.stderr).toBe("");
    expect(resumed.status).toBe(0);
    expect(JSON.parse(resumed.stdout)).toMatchObject({
      status: "completed",
      config: { changedFiles: 0 },
      source: { changedFiles: 0 },
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 30_000);

test("the published executable reports review blocking and preflight errors", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-combined-review-"));
  const bin = fileURLToPath(new URL("../bin/cssdoc.mjs", import.meta.url));
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [bin, ...args], { cwd: dir, encoding: "utf8" });
  try {
    const config = '{ "render": { "sectionOrder": ["demo"] } }\n';
    writeFileSync(join(dir, "cssdoc.json"), config);
    writeFileSync(join(dir, "entry.css"), ".button {}");
    const invalid = run(
      "migrate",
      "--source-version",
      "0.20.x",
      "--config",
      "cssdoc.json",
      "--source",
      "missing/*.css",
    );

    expect(invalid.status).toBe(1);
    expect(JSON.parse(invalid.stderr)).toMatchObject({ code: "migration-failed" });
    expect(readFileSync(join(dir, "cssdoc.json"), "utf8")).toBe(config);

    const review = run(
      "migrate",
      "--source-version",
      "0.20.x",
      "--config",
      "cssdoc.json",
      "--source",
      "entry.css",
    );

    expect(review.status).toBe(1);
    expect(review.stderr).toBe("");
    expect(JSON.parse(review.stdout)).toMatchObject({
      status: "needs-review",
      config: { status: "needs-review" },
      source: { status: "blocked" },
    });
    expect(readFileSync(join(dir, "entry.css"), "utf8")).toBe(".button {}");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 30_000);
