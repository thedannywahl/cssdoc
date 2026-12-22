import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import { validateCoverageMetadata } from "./check-diff-coverage.mts";

const script = resolve("scripts/coverage/check-diff-coverage.mts");
const collector = resolve("scripts/coverage/collect-coverage.mts");
const source = "packages/core/src/coverage-probe.ts";
const temporary: string[] = [];

afterEach(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function git(directory: string, ...args: string[]) {
  return execFileSync("git", args, { cwd: directory, encoding: "utf8" }).trim();
}

function commit(directory: string) {
  git(directory, "add", ".");
  git(
    directory,
    "-c",
    "user.name=Coverage Test",
    "-c",
    "user.email=coverage@example.invalid",
    "-c",
    "core.hooksPath=/dev/null",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "-qm",
    "fixture",
  );
  return git(directory, "rev-parse", "HEAD");
}

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-diff-coverage-"));
  temporary.push(directory);
  git(directory, "init", "-q");
  writeFileSync(join(directory, ".gitignore"), ".coverage-reports/\n.test-tmp/\n");
  mkdirSync(join(directory, dirname(source)), { recursive: true });
  writeFileSync(join(directory, source), "export const original = 0;\n");
  const base = commit(directory);
  return { directory, base };
}

function stageSource(directory: string) {
  const code = Array.from({ length: 20 }, (_, index) => `export const item${index} = ${index};\n`);
  writeFileSync(join(directory, source), code.join(""));
  git(directory, "add", source);
}

function lcov(covered: number) {
  const lines = Array.from(
    { length: 20 },
    (_, index) => `DA:${index + 1},${Number(index < covered)}`,
  );
  return [`SF:${source}`, ...lines, "end_of_record", ""].join("\n");
}

function writeCoverage(directory: string, sha: string, coverage: string) {
  const reports = join(directory, ".coverage-reports");
  mkdirSync(reports, { recursive: true });
  writeFileSync(join(reports, "lcov.info"), coverage);
  writeFileSync(join(reports, "metadata.json"), JSON.stringify({ commit: sha, dirty: false }));
}

function run(directory: string, args: string[] = [], env: NodeJS.ProcessEnv = process.env) {
  return spawnSync(process.execPath, [script, ...args], { cwd: directory, env, encoding: "utf8" });
}

test("requires metadata for the exact clean commit", () => {
  expect(() => validateCoverageMetadata({ commit: "head", dirty: false }, "head")).not.toThrow();

  for (const metadata of [
    null,
    [],
    {},
    { commit: "other", dirty: false },
    { commit: "head" },
    { commit: "head", dirty: true },
    { commit: "head", dirty: "false" },
  ]) {
    expect(() => validateCoverageMetadata(metadata, "head")).toThrow("current clean commit");
  }
});

test.each([
  [17, 0, "85%"],
  [16, 1, "80%"],
])(
  "scores PR coverage using the existing report at %i covered lines",
  (covered, status, percent) => {
    const { directory, base } = fixture();
    stageSource(directory);
    writeFileSync(join(directory, "README.md"), "# Ignore documentation changes\n");
    const head = commit(directory);
    writeCoverage(directory, head, lcov(covered));

    const result = run(directory, ["--base", base]);

    expect(result.status).toBe(status);
    expect(result.stdout).toContain(`Overall diff coverage: ${percent}`);
  },
);

test("rejects a stale report and a report missing changed source", () => {
  const { directory, base } = fixture();
  stageSource(directory);
  const head = commit(directory);
  writeCoverage(directory, base, lcov(20));

  expect(run(directory, ["--base", base]).stderr).toContain("current clean commit");

  writeCoverage(directory, head, "SF:other.js\nDA:1,1\nend_of_record\n");

  expect(run(directory, ["--base", base]).stderr).toContain(
    `LCOV is missing changed source files:\n${source}`,
  );
});

test("reports when a covered file has no changed executable lines", () => {
  const { directory, base } = fixture();
  writeFileSync(join(directory, source), "export const original = 0;\n// comment only\n");
  const head = commit(directory);
  writeCoverage(directory, head, `SF:${source}\nDA:1,1\nend_of_record\n`);
  const result = run(directory, ["--base", base]);

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("No changed executable lines to measure.");
});

test("skips docs-only changes and refuses partially staged input", () => {
  const { directory } = fixture();
  writeFileSync(join(directory, "README.md"), "# Docs only\n");
  git(directory, "add", "README.md");
  const docs = run(directory);

  expect(docs.status).toBe(0);
  expect(docs.stdout).toContain("No changed files");

  stageSource(directory);
  writeFileSync(join(directory, source), "export const unstaged = 1;\n");

  expect(run(directory).stderr).toContain("working tree to match the index");
}, 30_000);

test("refuses PR coverage when the working tree differs from HEAD", () => {
  const { directory, base } = fixture();
  writeFileSync(join(directory, source), "export const changed = 1;\n");

  expect(run(directory, ["--base", base]).stderr).toContain("working tree to match HEAD");
});

function mockVp(directory: string, covered: number, afterTest = "") {
  const bin = join(directory, ".coverage-reports");
  mkdirSync(bin);
  writeFileSync(join(bin, "template.lcov"), lcov(covered));
  writeFileSync(
    join(bin, "vp"),
    `#!/bin/sh
case "$1" in
  run) exit 0 ;;
  test)
    printf '%s\\n' "$@" >> .coverage-reports/args
    merge=false
    for arg do
      case "$arg" in
        --coverage.reportsDirectory=*) report=$(printf '%s' "$arg" | cut -d = -f 2-) ;;
        --mergeReports=*) merge=true ;;
      esac
    done
    if "$merge"; then cp .coverage-reports/template.lcov "$report/lcov.info"; fi
    ${afterTest}
    ;;
esac
`,
    { mode: 0o755 },
  );
  return { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH ?? ""}` };
}

function expectTemporaryFilesRemoved(directory: string): void {
  expect(readdirSync(join(directory, ".test-tmp"))).toEqual([]);
}

test.runIf(process.platform !== "win32")(
  "collects fresh staged coverage and removes temporary reports",
  () => {
    const { directory } = fixture();
    stageSource(directory);
    const result = run(directory, [], mockVp(directory, 17));

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Overall diff coverage: 85%");
    expect(readFileSync(join(directory, ".coverage-reports/args"), "utf8")).toContain(
      "--config\nvite.coverage.config.ts\n",
    );
    expect(readFileSync(join(directory, ".coverage-reports/args"), "utf8")).toContain(
      "--config\nscripts/coverage/vitest.root-coverage.config.ts\n",
    );

    const calls = readFileSync(join(directory, ".coverage-reports/args"), "utf8");

    expect(calls.split("--reporter=dot\n--reporter=blob\n")).toHaveLength(3);
    expect(calls.split("--outputFile.blob=")).toHaveLength(3);

    expectTemporaryFilesRemoved(directory);
  },
);

test.runIf(process.platform !== "win32")("stops if the staged test run fails", () => {
  const { directory } = fixture();
  stageSource(directory);
  const result = run(directory, [], mockVp(directory, 20, "exit 9"));

  expect(result.status).toBe(9);
  expect(result.stdout).not.toContain("Overall diff coverage");

  expectTemporaryFilesRemoved(directory);
});

test.runIf(process.platform !== "win32")("stops if root-config coverage fails", () => {
  const { directory } = fixture();
  stageSource(directory);
  const env = mockVp(
    directory,
    20,
    'case "$*" in *scripts/coverage/vitest.root-coverage.config.ts*) exit 7 ;; esac',
  );
  const result = run(directory, [], env);

  expect(result.status).toBe(7);
  expect(readFileSync(join(directory, ".coverage-reports/args"), "utf8")).not.toContain(
    "--mergeReports=",
  );

  expectTemporaryFilesRemoved(directory);
});

test.runIf(process.platform !== "win32")(
  "full coverage enforces thresholds on the merged report",
  () => {
    const { directory } = fixture();
    const result = spawnSync(process.execPath, [collector], {
      cwd: directory,
      env: mockVp(directory, 20),
      encoding: "utf8",
    });
    const calls = readFileSync(join(directory, ".coverage-reports/args"), "utf8");
    const merge = calls.slice(calls.indexOf("--mergeReports="));

    expect(result.status).toBe(0);
    expect(merge).toContain("--coverage.reportsDirectory=");
    expect(merge).not.toContain("--coverage.thresholds.");

    expectTemporaryFilesRemoved(directory);
  },
);

test.runIf(process.platform !== "win32")(
  "rejects index changes made during staged coverage",
  () => {
    const { directory } = fixture();
    stageSource(directory);
    const env = mockVp(directory, 20, `printf '\\n' >> ${source}; git add ${source}`);

    expect(run(directory, [], env).stderr).toContain("staged snapshot changed during coverage");
  },
);
