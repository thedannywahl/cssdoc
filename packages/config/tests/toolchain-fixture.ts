import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect } from "vite-plus/test";

export function lintJson(
  cwd: string,
  file: string,
  ...otherFiles: string[]
): SpawnSyncReturns<string> {
  return spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file, ...otherFiles], {
    cwd,
    encoding: "utf8",
  });
}

export function lintWithRootConfig(
  root: string,
  cwd: string,
  files: string[],
): SpawnSyncReturns<string> {
  return spawnSync(
    "vp",
    ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", ...files],
    { cwd, encoding: "utf8" },
  );
}

export function lintWithRootConfigDiagnostics(
  root: string,
  cwd: string,
  files: string[],
): SpawnSyncReturns<string> & { diagnostics: LintDiagnostic[] } {
  const result = lintWithRootConfig(root, cwd, files);
  return { ...result, diagnostics: parseLintOutput(result.stdout).diagnostics };
}

export function* lintInDirectories(
  directories: string[],
  file: string,
  ...otherFiles: string[]
): Generator<SpawnSyncReturns<string>> {
  for (const cwd of directories) {
    yield lintJson(cwd, file, ...otherFiles);
  }
}

export function lintInRootAndCli(
  root: string,
  file: string,
  ...otherFiles: string[]
): Generator<SpawnSyncReturns<string>> {
  return lintInDirectories([root, join(root, "packages/cli")], file, ...otherFiles);
}

export function* expectLintInRootAndCli(
  root: string,
  file: string,
  status: 0 | 1,
): Generator<SpawnSyncReturns<string>> {
  for (const result of lintInRootAndCli(root, file)) {
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(status);

    yield result;
  }
}

export function* lintInRootAndCore(
  root: string,
  file: string,
  ...otherFiles: string[]
): Generator<SpawnSyncReturns<string>> {
  for (const cwd of [root, join(root, "packages/core")]) {
    yield lintWithRootConfig(root, cwd, [file, ...otherFiles]);
  }
}

export function* expectLintInRootAndCore(
  root: string,
  file: string,
  status: 0 | 1,
): Generator<SpawnSyncReturns<string>> {
  for (const result of lintInRootAndCore(root, file)) {
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(status);

    yield result;
  }
}

export function createRootFixture(root: string, prefix: string): string {
  const directory = join(root, ".test-tmp");
  mkdirSync(directory, { recursive: true });
  return mkdtempSync(join(directory, prefix));
}

export function withRootFixture(
  root: string,
  prefix: string,
  run: (directory: string) => void,
): void {
  const directory = createRootFixture(root, prefix);
  try {
    run(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function withRootLintFiles(
  root: string,
  prefix: string,
  sources: ReadonlyArray<{ fileName: string; source: string }>,
  directories: readonly string[],
  status: 0 | 1,
  inspect: (result: SpawnSyncReturns<string>) => void,
  additionalFiles: readonly string[] = [],
): void {
  withRootFixture(root, prefix, (directory) => {
    const files = sources.map(({ fileName, source }) => {
      const file = join(directory, fileName);
      writeFileSync(file, source);
      return file;
    });
    const [first, ...rest] = files;
    if (!first) throw new Error("At least one lint fixture source is required");

    for (const result of lintInDirectories([...directories], first, ...rest, ...additionalFiles)) {
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(status);

      inspect(result);
    }
  });
}

export function writeConfigTestTsconfig(directory: string, root?: string): void {
  writeFileSync(
    join(directory, "tsconfig.json"),
    JSON.stringify({
      extends: root ? join(root, "tsconfig.base.json") : "../../../../tsconfig.base.json",
      include: ["*.ts"],
    }),
  );
}

export function withConfigTsFixture(
  root: string,
  prefix: string,
  run: (directory: string) => void,
): void {
  const directory = mkdtempSync(join(root, "packages/config/tests", prefix));
  try {
    writeConfigTestTsconfig(directory);
    run(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function withConfigTsSourceFixture(
  root: string,
  prefix: string,
  fileName: string,
  source: readonly string[],
  run: (file: string) => void,
): void {
  withConfigTsFixture(root, prefix, (directory) => {
    const file = join(directory, fileName);
    writeFileSync(file, source.join("\n"));
    run(file);
  });
}

export function withConfigTsLintResults(
  prefix: string,
  fileName: string,
  source: readonly string[],
  status: 0 | 1,
  inspect: (result: SpawnSyncReturns<string>) => void,
  target: "cli" | "core" = "cli",
): void {
  const root = fileURLToPath(new URL("../../../", import.meta.url));

  withConfigTsSourceFixture(root, prefix, fileName, source, (file) => {
    const results =
      target === "core"
        ? expectLintInRootAndCore(root, file, status)
        : expectLintInRootAndCli(root, file, status);
    for (const result of results) inspect(result);
  });
}

export function withRootLintResults(
  root: string,
  prefix: string,
  fileName: string,
  source: readonly string[],
  status: 0 | 1,
  inspect: (result: SpawnSyncReturns<string>) => void,
): void {
  withRootFixture(root, prefix, (directory) => {
    const file = join(directory, fileName);
    writeFileSync(file, source.join("\n"));
    for (const result of expectLintInRootAndCli(root, file, status)) inspect(result);
  });
}

interface LintDiagnostic {
  code: string;
  severity: string;
  filename: string;
  message: string;
  help?: string;
  labels: Array<{ span: { line: number } }>;
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return (typeof value === "object" && value !== null) || typeof value === "function";
}

function isLintDiagnostic(diagnostic: unknown): diagnostic is LintDiagnostic {
  if (
    !isObject(diagnostic) ||
    typeof diagnostic.code !== "string" ||
    typeof diagnostic.severity !== "string" ||
    typeof diagnostic.filename !== "string" ||
    typeof diagnostic.message !== "string" ||
    (diagnostic.help !== undefined && typeof diagnostic.help !== "string") ||
    !Array.isArray(diagnostic.labels)
  ) {
    return false;
  }
  return diagnostic.labels.every(
    (label: unknown) =>
      isObject(label) && isObject(label.span) && typeof label.span.line === "number",
  );
}

export function parseLintOutput(json: string): { diagnostics: LintDiagnostic[] } {
  const value: unknown = JSON.parse(json);
  if (
    !isObject(value) ||
    !Array.isArray(value.diagnostics) ||
    !value.diagnostics.every(isLintDiagnostic)
  ) {
    throw new Error("Unexpected lint JSON output");
  }
  return { diagnostics: value.diagnostics };
}

export function lintDiagnosticLines(json: string, rule: string): Array<[string, number]> {
  return parseLintOutput(json)
    .diagnostics.filter(({ code }) => code === rule)
    .map(({ severity, labels }) => [severity, labels[0].span.line]);
}

export function expectLintWarnings(json: string, rule: string, lines: number[]): void {
  expect(lintDiagnosticLines(json, rule)).toEqual(lines.map((line) => ["warning", line]));
}

export function lintDiagnosticFileLines(
  json: string,
  rule: string,
  file: string,
): Array<[string, boolean, number]> {
  return parseLintOutput(json)
    .diagnostics.filter(({ code }) => code === rule)
    .map(({ severity, filename, labels }) => [
      severity,
      filename.endsWith(file),
      labels[0].span.line,
    ]);
}
