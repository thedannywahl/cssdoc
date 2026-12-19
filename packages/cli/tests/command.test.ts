import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";

import {
  MigrationStateError,
  type MigrateConfigFilesOptions,
  type MigrateConfigFilesResult,
  type MigrateCssDocDirectiveFilesOptions,
  type MigrateCssDocHostConfigFilesOptions,
  type RecordMigrationResolutionOptions,
} from "@cssdoc/config/migrate";
import { expect, test } from "vite-plus/test";

import packageMetadata from "../package.json" with { type: "json" };
import { runCli } from "../src/cli.ts";
import { runLint, type LintCliOptions, type LintCliResult } from "../src/index.ts";
import { createCssDocProgram, type CliRuntime } from "../src/program.ts";

const toPosixPath = (path: string): string => path.split(sep).join("/");
const FIXTURES = resolve(import.meta.dirname, "fixtures");
const { version: packageVersion } = packageMetadata;

interface HarnessOptions {
  stdinIsTTY?: boolean;
  stdoutIsTTY?: boolean;
  textValue?: string | symbol;
  confirmValues?: Array<boolean | symbol>;
  result?: LintCliResult;
  migrationResult?: MigrateConfigFilesResult;
}

function cleanResult(output = ""): LintCliResult {
  return {
    exitCode: 0,
    output,
    results: [],
    errorCount: 0,
    warningCount: 0,
  };
}

function cleanMigrationResult(): MigrateConfigFilesResult {
  return {
    report: {
      reportVersion: 1,
      sourceVersion: "0.20.x",
      targetVersion: "1.0",
      files: [],
    },
    changedFiles: [],
  };
}

function createHarness(options: HarnessOptions = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const exits: number[] = [];
  const lintCalls: LintCliOptions[] = [];
  const migrationCalls: MigrateConfigFilesOptions[] = [];
  const sourceMigrationCalls: MigrateCssDocDirectiveFilesOptions[] = [];
  const hostConfigMigrationCalls: MigrateCssDocHostConfigFilesOptions[] = [];
  const resolutionCalls: RecordMigrationResolutionOptions[] = [];
  const promptEvents: string[] = [];
  const confirmValues = [...(options.confirmValues ?? [false, false])];
  const formatMessage = (message: string | string[] | undefined): string =>
    Array.isArray(message) ? message.join("\n") : (message ?? "");

  const runtime: CliRuntime = {
    stdinIsTTY: options.stdinIsTTY ?? false,
    stdoutIsTTY: options.stdoutIsTTY ?? false,
    writeOut: (message) => out.push(message),
    writeErr: (message) => err.push(message),
    setExitCode: (exitCode) => exits.push(exitCode),
    prompts: {
      intro: (message) => promptEvents.push(`intro:${message}`),
      outro: (message) => promptEvents.push(`outro:${message}`),
      cancel: (message) => promptEvents.push(`cancel:${message}`),
      text: () => Promise.resolve(options.textValue ?? "**/*.css"),
      confirm: () => Promise.resolve(confirmValues.shift() ?? false),
      isCancel: (value): value is symbol => typeof value === "symbol",
      log: {
        error: (message) => promptEvents.push(`error:${message}`),
        info: (message) => promptEvents.push(`info:${message}`),
        message: (message) => promptEvents.push(`message:${formatMessage(message)}`),
        success: (message) => promptEvents.push(`success:${message}`),
        warn: (message) => promptEvents.push(`warn:${message}`),
      },
    },
    lint: (lintOptions) => {
      lintCalls.push(lintOptions);
      return options.result ?? cleanResult();
    },
    migrateConfig: (migrationOptions) => {
      migrationCalls.push(migrationOptions);
      return options.migrationResult ?? cleanMigrationResult();
    },
    migrateSource: (migrationOptions) => {
      sourceMigrationCalls.push(migrationOptions);
      return options.migrationResult ?? cleanMigrationResult();
    },
    migrateHostConfig: (migrationOptions) => {
      hostConfigMigrationCalls.push(migrationOptions);
      return options.migrationResult ?? cleanMigrationResult();
    },
    recordResolution: (resolutionOptions) => {
      resolutionCalls.push(resolutionOptions);
      return (options.migrationResult ?? cleanMigrationResult()).report;
    },
  };

  return {
    runtime,
    out,
    err,
    exits,
    lintCalls,
    migrationCalls,
    sourceMigrationCalls,
    hostConfigMigrationCalls,
    resolutionCalls,
    promptEvents,
  };
}

test("generated root help and version use configured output", async () => {
  const help = createHarness();
  await runCli(["--help"], help.runtime);

  expect(help.out.join("")).toContain("Usage: cssdoc [options] [command]");
  expect(help.out.join("")).toContain("complete [shell]");
  expect(help.exits.at(-1)).toBe(0);

  const version = createHarness();
  await runCli(["--version"], version.runtime);

  expect(version.out.join("")).toBe(`${packageVersion}\n`);
  expect(version.exits.at(-1)).toBe(0);
});

test("lint maps validated Commander arguments to the lint runner", async () => {
  const harness = createHarness({ result: cleanResult("machine output") });
  await runCli(
    [
      "lint",
      "src/*.css",
      "docs/*.css",
      "--format",
      "github",
      "--quiet",
      "--max-warnings",
      "0",
      "--fix",
    ],
    harness.runtime,
  );

  expect(harness.lintCalls).toEqual([
    {
      globs: ["src/*.css", "docs/*.css"],
      format: "github",
      quiet: true,
      maxWarnings: 0,
      fix: true,
      resolveInterpolations: true,
      ignore: true,
    },
  ]);
  expect(harness.out).toEqual(["machine output\n"]);
  expect(harness.exits.at(-1)).toBe(0);
});

test("lint forwards the interpolation resolution opt-out", async () => {
  const harness = createHarness();
  await runCli(["lint", "src/*.ts", "--no-resolve-interpolations"], harness.runtime);

  expect(harness.lintCalls[0].resolveInterpolations).toBe(false);
});

test("lint reports unmatched inputs as JSON and forwards --no-ignore", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-no-match-"));
  try {
    const harness = createHarness();
    harness.runtime.lint = runLint;
    await runCli(["lint", join(dir, "missing.css"), "--format", "json"], harness.runtime);

    const failure: unknown = JSON.parse(harness.err.join(""));
    const message: unknown = expect.stringContaining("matched no paths");

    expect(failure).toMatchObject({ code: "invalid-input", message });
    expect(harness.out).toEqual([]);
    expect(harness.exits.at(-1)).toBe(1);

    const forwarding = createHarness();
    await runCli(["lint", "ignored.css", "--no-ignore"], forwarding.runtime);

    expect(forwarding.lintCalls[0].ignore).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resolve-migration forwards the reviewed file and state paths", async () => {
  const harness = createHarness();
  await runCli(
    ["resolve-migration", "review.json", "--report", "report.json", "--journal", "journal.json"],
    harness.runtime,
  );

  expect(harness.resolutionCalls).toEqual([
    {
      root: process.cwd(),
      resolutionPath: "review.json",
      reportPath: "report.json",
      journalPath: "journal.json",
    },
  ]);
  expect(harness.exits.at(-1)).toBe(0);
});

test("migration commands normalize Windows separators and resolution uses default state paths", async () => {
  const harness = createHarness();
  await runCli(
    [
      "migrate-config",
      String.raw`config\cssdoc.json`,
      "--source-version",
      "0.20.x",
      "--report",
      String.raw`state\report.json`,
    ],
    harness.runtime,
  );

  expect(harness.migrationCalls[0]).toMatchObject({
    files: ["config/cssdoc.json"],
    reportPath: "state/report.json",
  });

  await runCli(["resolve-migration", String.raw`state\review.json`], harness.runtime);

  expect(harness.resolutionCalls[0]).toEqual({
    root: process.cwd(),
    resolutionPath: "state/review.json",
  });
});

test("migration commands print coded state errors as JSON", async () => {
  const harness = createHarness();
  harness.runtime.migrateConfig = () => {
    throw new MigrationStateError("report-invalid", "report.json", "Invalid report.");
  };
  await runCli(["migrate-config", "--source-version", "0.20.x", "--resume"], harness.runtime);

  expect(JSON.parse(harness.err.join(""))).toEqual({
    code: "report-invalid",
    path: "report.json",
    message: "Invalid report.",
  });
  expect(harness.exits.at(-1)).toBe(1);
});

test("resolve-migration prints coded state errors as JSON", async () => {
  const harness = createHarness();
  harness.runtime.recordResolution = () => {
    throw new MigrationStateError("report-missing", "report.json", "Missing report.");
  };
  await runCli(
    ["resolve-migration", "review.json", "--report", "report.json", "--journal", "journal.json"],
    harness.runtime,
  );

  expect(JSON.parse(harness.err.join(""))).toEqual({
    code: "report-missing",
    path: "report.json",
    message: "Missing report.",
  });
  expect(harness.exits.at(-1)).toBe(1);
});

test("migrate-config requires and forwards a source version and explicit paths", async () => {
  const harness = createHarness();
  await runCli(
    ["migrate-config", "cssdoc.json", "docs/cssdoc.jsonc", "--source-version", "0.20.x"],
    harness.runtime,
  );

  expect(harness.migrationCalls).toEqual([
    {
      root: process.cwd(),
      files: ["cssdoc.json", "docs/cssdoc.jsonc"],
      sourceVersion: "0.20.x",
      resume: false,
    },
  ]);
  expect(JSON.parse(harness.out[0] ?? "{}")).toMatchObject({
    reportVersion: 1,
    targetVersion: "1.0",
    files: [],
  });
  expect(harness.exits.at(-1)).toBe(0);
});

test("migrate-source forwards CSS paths to the journaled directive migrator", async () => {
  const harness = createHarness();
  await runCli(["migrate-source", "src/card.css", "--source-version", "0.20.x"], harness.runtime);

  expect(harness.sourceMigrationCalls).toEqual([
    {
      root: process.cwd(),
      files: ["src/card.css"],
      sourceVersion: "0.20.x",
      resume: false,
    },
  ]);
  expect(harness.exits.at(-1)).toBe(0);
});

test.each(["0.18.x", "0.19.x"] as const)(
  "migrate-source accepts historical version %s",
  async (sourceVersion) => {
    const harness = createHarness();
    await runCli(
      ["migrate-source", "src/card.css", "--source-version", sourceVersion],
      harness.runtime,
    );

    expect(harness.sourceMigrationCalls[0]?.sourceVersion).toBe(sourceVersion);
    expect(harness.exits.at(-1)).toBe(0);
  },
);

test("migrate-host-config forwards host and paths to the journaled host migrator", async () => {
  const harness = createHarness();
  await runCli(
    ["migrate-host-config", "eslint.config.json", "--host", "eslint", "--source-version", "0.20.x"],
    harness.runtime,
  );

  expect(harness.hostConfigMigrationCalls).toEqual([
    {
      root: process.cwd(),
      files: ["eslint.config.json"],
      host: "eslint",
      sourceVersion: "0.20.x",
      resume: false,
    },
  ]);
  expect(harness.exits.at(-1)).toBe(0);
});

test("migrate-config resumes without paths and fails when review remains", async () => {
  const harness = createHarness({
    migrationResult: {
      ...cleanMigrationResult(),
      report: {
        ...cleanMigrationResult().report,
        files: [
          {
            path: "cssdoc.json",
            status: "needs-review",
            beforeSha256: "0".repeat(64),
            afterSha256: "0".repeat(64),
            issues: [
              {
                id: "config-review",
                code: "ambiguous-legacy-syntax",
                reason: "Resolve the legacy setting.",
              },
            ],
          },
        ],
      },
    },
  });
  await runCli(["migrate-config", "--source-version", "0.20.x", "--resume"], harness.runtime);

  expect(harness.migrationCalls[0]).toMatchObject({
    root: process.cwd(),
    sourceVersion: "0.20.x",
    resume: true,
  });
  expect(harness.migrationCalls[0]).not.toHaveProperty("files");
  expect(harness.exits.at(-1)).toBe(1);
});

test("migrate-config reports runner failures and rejects implicit source versions", async () => {
  const failed = createHarness();
  failed.runtime.migrateConfig = () => {
    throw new Error("saved report is invalid");
  };
  await runCli(["migrate-config", "cssdoc.json", "--source-version", "0.20.x"], failed.runtime);

  expect(JSON.parse(failed.err.join(""))).toEqual({
    code: "migration-failed",
    message: "saved report is invalid",
  });
  expect(failed.exits.at(-1)).toBe(1);

  const missingVersion = createHarness();
  await runCli(["migrate-config", "cssdoc.json"], missingVersion.runtime);

  expect(missingVersion.err.join("")).toContain("required option '--source-version <version>'");
  expect(missingVersion.exits.at(-1)).toBe(1);

  const missingPaths = createHarness();
  await runCli(["migrate-config", "--source-version", "0.20.x"], missingPaths.runtime);

  expect(JSON.parse(missingPaths.err.join(""))).toEqual({
    code: "invalid-migration-input",
    message: "Provide at least one config path, or use --resume with saved migration state.",
  });
  expect(missingPaths.exits.at(-1)).toBe(1);
  expect(missingPaths.migrationCalls).toEqual([]);
});

test("Commander rejects missing globs and invalid option values", async () => {
  const missing = createHarness();
  await runCli(["lint"], missing.runtime);

  expect(missing.err.join("")).toContain("missing required argument 'globs'");
  expect(missing.exits.at(-1)).toBe(1);

  const invalidFormat = createHarness();
  await runCli(["lint", "a.css", "--format", "xml"], invalidFormat.runtime);

  expect(invalidFormat.err.join("")).toContain("Allowed choices are pretty, json, github");
  expect(invalidFormat.exits.at(-1)).toBe(1);

  const invalidWarnings = createHarness();
  await runCli(["lint", "a.css", "--max-warnings", "-2"], invalidWarnings.runtime);

  expect(invalidWarnings.err.join("")).toContain("greater than or equal to -1");
  expect(invalidWarnings.exits.at(-1)).toBe(1);

  const nonIntegerWarnings = createHarness();
  await runCli(["lint", "a.css", "--max-warnings", "1.5"], nonIntegerWarnings.runtime);

  expect(nonIntegerWarnings.err.join("")).toContain("must be an integer");
  expect(nonIntegerWarnings.exits.at(-1)).toBe(1);
});

test("unexpected errors from the lint runner propagate to the caller", async () => {
  const harness = createHarness();
  const failure = new Error("lint failed");
  harness.runtime.lint = () => {
    throw failure;
  };

  await expect(runCli(["lint", "a.css"], harness.runtime)).rejects.toBe(failure);
  expect(harness.exits).toEqual([]);
});

test.each(["pretty", "json"] as const)(
  "lint reports invalid config in %s format",
  async (format) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-invalid-config-"));
    try {
      writeFileSync(join(dir, "cssdoc.json"), '{"rules":{}}');
      writeFileSync(join(dir, "input.css"), ".button {}");
      const harness = createHarness();
      harness.runtime.lint = runLint;
      await runCli(["lint", join(dir, "input.css"), "--format", format], harness.runtime);
      const output = harness.err.join("");

      expect(output).toContain("cssdoc migrate-config");
      expect(output).not.toContain("    at ");

      const parsed: unknown = format === "json" ? JSON.parse(output) : { code: "invalid-config" };

      expect(parsed).toMatchObject({ code: "invalid-config" });
      expect(harness.out).toEqual([]);
      expect(harness.exits.at(-1)).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test.each([
  ["pretty", "missing.css"],
  ["pretty", "invalid.json"],
  ["json", "missing.css"],
  ["json", "invalid.json"],
] as const)("lint reports provider load failures in %s format for %s", async (format, provider) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-provider-failure-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        sources: ["input.css"],
        providers: [{ id: "ui", path: `./${provider}` }],
      }),
    );
    writeFileSync(join(dir, "input.css"), "/** @component button */ .button {}");
    if (provider === "invalid.json") writeFileSync(join(dir, provider), "[]");
    const harness = createHarness();
    harness.runtime.lint = runLint;
    await runCli(["lint", join(dir, "input.css"), "--format", format], harness.runtime);

    const output = harness.err.join("");

    expect(output).toContain(provider);
    expect(output).not.toContain("    at ");
    expect(output).toContain(
      format === "json" ? '{"code":"project-load-failed","message":' : provider,
    );
    expect(harness.out).toEqual([]);
    expect(harness.exits.at(-1)).toBe(1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lint accepts an ID-less provider while preserving ordinary JSON results", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-unnamed-provider-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        sources: ["input.css"],
        providers: [{ path: "./provider.css" }],
      }),
    );
    writeFileSync(join(dir, "input.css"), "/** @component button - Button. */ .button {}");
    writeFileSync(join(dir, "provider.css"), "/** @component card - Card. */ .card {}");
    const harness = createHarness();
    harness.runtime.lint = runLint;
    await runCli(["lint", join(dir, "input.css"), "--format", "json"], harness.runtime);

    expect(harness.err).toEqual([]);

    const expectedFile: unknown = expect.stringContaining("input.css");

    expect(JSON.parse(harness.out.join(""))).toEqual([{ file: expectedFile, violations: [] }]);
    expect(harness.exits.at(-1)).toBe(0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("interactive pretty output uses the prompt presenter", async () => {
  const result = runLint({ globs: ["dirty/*.css"], cwd: FIXTURES });
  const harness = createHarness({ stdoutIsTTY: true, result });
  await runCli(["lint", "dirty/*.css"], harness.runtime);

  expect(harness.out).toEqual([]);
  expect(harness.promptEvents.map(toPosixPath)).toContain("message:dirty/a.css");
  expect(harness.promptEvents.some((event) => event.startsWith("warn:8:0"))).toBe(true);
  expect(harness.promptEvents).toContain("info:1 problems (0 errors, 1 warnings)");
});

test("machine formats bypass interactive presentation even on a TTY", async () => {
  const harness = createHarness({ stdoutIsTTY: true, result: cleanResult("[]") });
  await runCli(["lint", "a.css", "--format", "json"], harness.runtime);

  expect(harness.out).toEqual(["[]\n"]);
  expect(harness.promptEvents).toEqual([]);
});

test("bare cssdoc runs the guided lint flow on a TTY", async () => {
  const harness = createHarness({
    stdinIsTTY: true,
    stdoutIsTTY: true,
    textValue: "styles/**/*.css",
    confirmValues: [true, true],
  });
  await runCli([], harness.runtime);

  expect(harness.lintCalls).toEqual([
    {
      globs: ["styles/**/*.css"],
      format: "pretty",
      fix: true,
      maxWarnings: 0,
    },
  ]);
  expect(harness.promptEvents).toEqual([
    "intro:cssdoc lint",
    "success:No problems found.",
    "outro:Lint complete.",
  ]);
});

test("guided lint cancellation uses exit code 130", async () => {
  const harness = createHarness({
    stdinIsTTY: true,
    stdoutIsTTY: true,
    textValue: Symbol("cancel"),
  });
  await runCli([], harness.runtime);

  expect(harness.lintCalls).toEqual([]);
  expect(harness.promptEvents).toEqual(["intro:cssdoc lint", "cancel:Lint cancelled."]);
  expect(harness.exits.at(-1)).toBe(130);
});

test.each([
  [Symbol("cancel fix"), false],
  [false, Symbol("cancel strict")],
])("guided lint cancels when a confirmation is cancelled", async (fix, strict) => {
  const harness = createHarness({
    stdinIsTTY: true,
    stdoutIsTTY: true,
    confirmValues: [fix, strict],
  });
  await runCli([], harness.runtime);

  expect(harness.lintCalls).toEqual([]);
  expect(harness.promptEvents).toEqual(["intro:cssdoc lint", "cancel:Lint cancelled."]);
  expect(harness.exits).toEqual([130]);
});

test("bare cssdoc prints help instead of prompting without a TTY", async () => {
  const harness = createHarness();
  await runCli([], harness.runtime);

  expect(harness.out.join("")).toContain("Usage: cssdoc [options] [command]");
  expect(harness.promptEvents).toEqual([]);
  expect(harness.exits.at(-1)).toBe(1);
});

test("completion command is registered in the Commander tree", () => {
  const harness = createHarness();
  const completion = createCssDocProgram(harness.runtime).commands.find(
    (command) => command.name() === "complete",
  );

  expect(completion).toBeDefined();
  expect(completion?.description()).toBe("Generate shell completion scripts");
  expect(completion?.registeredArguments[0]?.description).toContain(
    'choices: "zsh", "bash", "fish", "powershell"',
  );
});
