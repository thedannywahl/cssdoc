import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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
): Generator<SpawnSyncReturns<string>> {
  for (const cwd of [root, join(root, "packages/core")]) {
    yield lintWithRootConfig(root, cwd, [file]);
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
