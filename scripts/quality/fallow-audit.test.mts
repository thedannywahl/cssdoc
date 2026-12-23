import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { type } from "arktype";
import { parse } from "jsonc-parser";
import { afterEach, expect, test } from "vite-plus/test";

const temporary: string[] = [];
const binary = resolve("node_modules/.bin/fallow");
const wrapper = resolve("scripts/quality/fallow-audit.mts");
const config = {
  entry: ["main.ts"],
  includeEntryExports: true,
  failOnParseError: true,
  health: { maxCyclomatic: 20, maxCognitive: 15 },
  rules: { "high-cyclomatic-complexity": "error", "high-cognitive-complexity": "error" },
  duplication: { minTokens: 40, minLines: 4, threshold: 1, near: true },
  boundaries: {
    zones: [
      { name: "app", patterns: ["main.ts"] },
      { name: "library", patterns: ["library.ts"] },
    ],
    rules: [{ from: "library", allow: [] }],
  },
};
const fourLineCloneBody = [
  "const first = input * 7 + 11 + input * 3;",
  "const second = input * 13 + 17 + input * 5;",
  "return first + second + input * 19 + first * second;",
].join("\n");
const AuditReport = type({
  attribution: { dead_code_introduced: "number" },
  changed_files_count: "number",
  dead_code: "unknown",
});

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function git(dir: string, ...args: string[]) {
  const result = spawnSync("git", ["-c", "core.hooksPath=/dev/null", ...args], {
    cwd: dir,
    encoding: "utf8",
  });

  expect(result.status).toBe(0);

  return result.stdout.trim();
}

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-fallow-audit-"));
  temporary.push(dir);
  writeFileSync(join(dir, ".fallowrc.jsonc"), JSON.stringify(config));
  writeFileSync(join(dir, ".gitignore"), "node_modules/\nreport.json\n");
  writeFileSync(join(dir, "package.json"), '{"name":"audit-fixture","private":true}');
  writeFileSync(join(dir, "main.ts"), 'import { value } from "./library.ts"; console.log(value);');
  writeFileSync(join(dir, "library.ts"), "export const value = 1;");
  symlinkSync(resolve("node_modules"), join(dir, "node_modules"), "dir");
  git(dir, "init", "-q");
  git(dir, "config", "user.name", "Fixture");
  git(dir, "config", "user.email", "fixture@example.test");
  git(dir, "add", ".");
  git(dir, "-c", "commit.gpgsign=false", "commit", "-qm", "fixture");
  return dir;
}

function run(dir: string, command: string, ...args: string[]) {
  return spawnSync(binary, [command, "--format", "json", "--quiet", "--no-cache", ...args], {
    cwd: dir,
    encoding: "utf8",
  });
}

function audit(dir: string, ...args: string[]) {
  return run(dir, "audit", "--no-css", ...args);
}

test("clean and docs-only PRs pass against the explicit target SHA", () => {
  const dir = fixture();
  const base = git(dir, "rev-parse", "HEAD");

  expect(audit(dir, "--base", base).status).toBe(0);

  writeFileSync(join(dir, "README.md"), "# Fixture\n\nDocumentation only.\n");
  const result = audit(dir, "--base", base);

  expect(result.status).toBe(0);
  expect(JSON.parse(result.stdout)).toMatchObject({
    kind: "audit",
    schema_version: 15,
    verdict: "pass",
    base_ref: base,
  });
});

test("deleting the last import catches the untouched library in the full gate and audit", () => {
  const dir = fixture();
  const library = readFileSync(join(dir, "library.ts"), "utf8");

  expect(run(dir, "dead-code", "--fail-on-findings").status).toBe(0);

  writeFileSync(join(dir, "main.ts"), 'console.log("removed");');
  const full = run(dir, "dead-code", "--fail-on-findings");

  expect(full.status).toBe(1);
  expect(full.stdout).toContain("library.ts");

  const result = audit(dir, "--base", "HEAD");

  expect(
    AuditReport.assert(JSON.parse(result.stdout)).attribution.dead_code_introduced,
  ).toBeGreaterThan(0);
  expect(result.stdout).toContain("library.ts");
  expect(readFileSync(join(dir, "library.ts"), "utf8")).toBe(library);
});

test("the index audit ignores dirty and untracked source but sees a staged last-import deletion", () => {
  const dir = fixture();
  writeFileSync(join(dir, "main.ts"), 'console.log("removed");');
  writeFileSync(join(dir, "untracked.ts"), "export const untracked = 1;");

  expect(audit(dir, "--staged").status).toBe(0);

  git(dir, "add", "main.ts");
  writeFileSync(join(dir, "main.ts"), 'import { value } from "./library.ts"; console.log(value);');
  const result = AuditReport.assert(JSON.parse(audit(dir, "--staged").stdout));

  expect(result.attribution.dead_code_introduced).toBeGreaterThan(0);
  expect(result.changed_files_count).toBe(1);
  expect(JSON.stringify(result.dead_code)).not.toContain("untracked.ts");
}, 30_000);

test.each(["health", "architecture"])(
  "the required %s gate fails an intentional regression",
  (command) => {
    const dir = fixture();
    const flags =
      command === "health"
        ? ["--complexity", "--min-severity", "moderate"]
        : ["--fail-on-findings"];

    expect(run(dir, command, ...flags).status).toBe(0);

    if (command === "health") {
      const branches = Array.from(
        { length: 21 },
        (_, index) => `if (v === ${index}) return ${index};`,
      ).join("\n");
      writeFileSync(
        join(dir, "main.ts"),
        `function unsafe(v: number) {\n${branches}\nreturn -1;\n}\nconsole.log(unsafe(0));`,
      );
    } else if (command === "architecture") {
      writeFileSync(
        join(dir, "main.ts"),
        'import { value } from "./library.ts"; export const input = 1; console.log(value);',
      );
      writeFileSync(
        join(dir, "library.ts"),
        'import { input } from "./main.ts"; export const value = input;',
      );
    }
    const failed = run(dir, command, ...flags);

    expect(failed.status).toBe(1);
  },
);

test("the workspace duplication threshold permits clones below 2.5% and rejects them above 2.5%", () => {
  const dir = fixture();
  const workspace = type({ duplication: { threshold: "number" } }).assert(
    parse(readFileSync(resolve(".fallowrc.jsonc"), "utf8")),
  );

  expect(workspace.duplication.threshold).toBe(2.5);

  writeFileSync(
    join(dir, ".fallowrc.jsonc"),
    JSON.stringify({ ...config, duplication: { ...config.duplication, ...workspace.duplication } }),
  );
  writeFileSync(
    join(dir, "library.ts"),
    `export function value(input: number) {\n${fourLineCloneBody}\n}`,
  );

  for (const [padding, expectedStatus] of [
    [100, 1],
    [1000, 0],
  ]) {
    const uniqueLines = Array.from(
      { length: padding },
      (_, index) => `const padding${index} = ${index};`,
    ).join("\n");
    writeFileSync(
      join(dir, "main.ts"),
      `function clone(input: number) {\n${fourLineCloneBody}\n}\n${uniqueLines}\nconsole.log(clone(1));`,
    );
    const result = run(dir, "duplication");
    const { stats } = type({
      stats: { clone_groups: "number", duplication_percentage: "number" },
    }).assert(JSON.parse(result.stdout));

    expect(stats.clone_groups).toBeGreaterThan(0);
    expect(stats.duplication_percentage > workspace.duplication.threshold).toBe(
      expectedStatus === 1,
    );
    expect(result.status).toBe(expectedStatus);
  }
});

test("the duplication gate detects a four-line clone below the former line floor", () => {
  const dir = fixture();
  writeFileSync(
    join(dir, "library.ts"),
    `export function value(input: number) {\n${fourLineCloneBody} }`,
  );
  writeFileSync(
    join(dir, "main.ts"),
    `function clone(input: number) {\n${fourLineCloneBody} }\nconsole.log(clone(1));`,
  );

  expect(run(dir, "duplication", "--min-lines", "5", "--fail-on-findings").status).toBe(0);

  const failed = run(dir, "duplication", "--fail-on-findings");

  expect(failed.status).toBe(1);
  expect(
    type({ stats: { clone_groups: "number" } }).assert(JSON.parse(failed.stdout)).stats
      .clone_groups,
  ).toBeGreaterThan(0);
});

test("the workspace duplication gate includes tests but excludes generated output", () => {
  const dir = fixture();
  const workspace = type({
    duplication: { ignoreDefaults: "boolean", ignore: "string[]" },
  }).assert(parse(readFileSync(resolve(".fallowrc.jsonc"), "utf8")));
  writeFileSync(join(dir, ".fallowrc.jsonc"), JSON.stringify({ ...config, ...workspace }));

  const clone = `function calculate(input: number) {\n${fourLineCloneBody}\n}\nconsole.log(calculate(1));`;
  mkdirSync(join(dir, "out"));
  writeFileSync(join(dir, "out", "first.ts"), clone);
  writeFileSync(join(dir, "out", "second.ts"), clone);

  expect(run(dir, "duplication", "--fail-on-findings").status).toBe(0);

  writeFileSync(join(dir, "first.test.ts"), clone);
  writeFileSync(join(dir, "second.test.ts"), clone);
  const result = run(dir, "duplication", "--fail-on-findings");

  expect(result.status).toBe(1);
  expect(result.stdout).toContain("first.test.ts");
  expect(result.stdout).toContain("second.test.ts");
  expect(result.stdout).not.toContain("out/first.ts");
  expect(result.stdout).not.toContain("out/second.ts");
  expect(
    type({ clone_groups: type({ location: "string" }).array() }).assert(JSON.parse(result.stdout))
      .clone_groups,
  ).toContainEqual(expect.objectContaining({ location: "test" }));

  writeFileSync(join(dir, "third.ts"), clone);
  const mixed = run(dir, "duplication", "--fail-on-findings");

  expect(mixed.status).toBe(1);
  expect(
    type({ clone_groups: type({ location: "string" }).array() }).assert(JSON.parse(mixed.stdout))
      .clone_groups,
  ).toContainEqual(expect.objectContaining({ location: "mixed" }));
});

test.each([[[]], [["--advisory"]]])(
  "missing base remains a tool failure with wrapper flags %j",
  (flags) => {
    const dir = fixture();
    const result = spawnSync(
      process.execPath,
      [wrapper, "--base", "__missing_fallow_base__", ...flags],
      {
        cwd: dir,
        encoding: "utf8",
      },
    );

    expect(result.status).toBe(2);
  },
);

test("advisory mode keeps a real new error report without treating it as a tool failure", () => {
  const dir = fixture();
  writeFileSync(join(dir, "broken.ts"), "import {");
  git(dir, "add", "broken.ts");
  const result = spawnSync(
    process.execPath,
    [wrapper, "--base", "HEAD", "--advisory", "--output-file", "report.json"],
    {
      cwd: dir,
      encoding: "utf8",
    },
  );

  expect(result.status).toBe(0);
  expect(result.stderr).toContain("pilot is advisory");
  expect(JSON.parse(readFileSync(join(dir, "report.json"), "utf8"))).toMatchObject({
    kind: "audit",
    schema_version: 15,
    verdict: "fail",
  });
});

test("the wrapper rejects conflicting base and staged options", () => {
  const result = spawnSync(process.execPath, [wrapper, "--base", "HEAD", "--staged"], {
    cwd: fixture(),
    encoding: "utf8",
  });

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("A staged audit uses HEAD");
});

test("the wrapper preserves a failing staged audit without advisory mode", () => {
  const dir = fixture();
  writeFileSync(join(dir, "broken.ts"), "import {");
  git(dir, "add", "broken.ts");
  const result = spawnSync(process.execPath, [wrapper, "--staged"], {
    cwd: dir,
    encoding: "utf8",
  });

  expect(result.status).toBe(1);
  expect(result.stderr).not.toContain("pilot is advisory");
  expect(type({ verdict: "string" }).assert(JSON.parse(result.stdout)).verdict).toBe("fail");
});
