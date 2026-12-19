import process from "node:process";

import tab from "@bomb.sh/tab/commander";
import * as clack from "@clack/prompts";
import { Command, InvalidArgumentError, Option } from "@commander-js/extra-typings";
import { CssDocConfigError } from "@cssdoc/config";
import {
  MigrationStateError,
  migrateCssDocDirectiveFiles,
  migrateCssDocHostConfigFiles,
  migrateConfigFiles,
  recordMigrationResolution,
  type MigrateCssDocDirectiveFilesOptions,
  type MigrateCssDocHostConfigFilesOptions,
  type MigrateConfigFilesOptions,
  type MigrateConfigFilesResult,
  type RecordMigrationResolutionOptions,
  type CssDocConfigMigrationReport,
} from "@cssdoc/config/migrate";
import { Command as CommanderCommand } from "commander";

import packageMetadata from "../package.json" with { type: "json" };
import {
  CssDocProjectLoadError,
  CssDocInputError,
  runLint,
  type LintCliOptions,
  type LintCliResult,
} from "./index.ts";
import { registerCombinedMigrationCommand } from "./migration/command.ts";

const { version } = packageMetadata;
/** Matches signed integer input for the warning-count option. */
const INTEGER = /^-?\d+$/u;
/** Supported journaled migration entry points. */
type MigrationKind = "config" | "source" | "host";
/** Shared inputs accepted by every migration action. */
interface MigrationOptions {
  sourceVersion: MigrateConfigFilesOptions["sourceVersion"];
  report?: string;
  journal?: string;
  resume: boolean;
  host?: MigrateCssDocHostConfigFilesOptions["host"];
}
/** Command help and input labels for each migration runner. */
const MIGRATION_COMMANDS = {
  config: {
    name: "migrate-config",
    description: "Migrate legacy cssdoc config files to configVersion 1.",
    paths: "project-relative JSON config file paths",
    version: "legacy config version to migrate",
    input: "config",
  },
  source: {
    name: "migrate-source",
    description: "Migrate safe CSS doc syntax; report unresolved changes in a journaled report.",
    paths: "project-relative CSS file paths",
    version: "legacy source version to migrate",
    input: "CSS source",
  },
  host: {
    name: "migrate-host-config",
    description: "Migrate static ESLint or Stylelint cssdoc rule options.",
    paths: "project-relative host config paths",
    version: "legacy host config version to migrate",
    input: "host config",
  },
};

/** Abstracts prompt and console operations for interactive CLI flows. */
interface PromptAdapter {
  intro: (message: string) => void;
  outro: (message: string) => void;
  cancel: (message: string) => void;
  text: (options: clack.TextOptions) => Promise<string | symbol>;
  confirm: (options: clack.ConfirmOptions) => Promise<boolean | symbol>;
  isCancel: (value: unknown) => value is symbol;
  log: Pick<typeof clack.log, "error" | "info" | "message" | "success" | "warn">;
}

/** Host I/O, prompts, and lint implementation used by the command-line interface. */
export interface CliRuntime {
  stdinIsTTY: boolean;
  stdoutIsTTY: boolean;
  writeOut: (message: string) => void;
  writeErr: (message: string) => void;
  setExitCode: (exitCode: number) => void;
  prompts: PromptAdapter;
  lint: (options: LintCliOptions) => LintCliResult;
  migrateConfig: (options: MigrateConfigFilesOptions) => MigrateConfigFilesResult;
  migrateSource: (options: MigrateCssDocDirectiveFilesOptions) => MigrateConfigFilesResult;
  migrateHostConfig: (options: MigrateCssDocHostConfigFilesOptions) => MigrateConfigFilesResult;
  recordResolution: (options: RecordMigrationResolutionOptions) => CssDocConfigMigrationReport;
}

/** Checks whether a Node stream is attached to a terminal. */
function isTerminal(stream: { readonly isTTY?: boolean }): boolean {
  return stream.isTTY === true;
}

/** Default Node host for the command-line program. */
export const defaultRuntime: CliRuntime = {
  stdinIsTTY: isTerminal(process.stdin),
  stdoutIsTTY: isTerminal(process.stdout),
  writeOut: (message) => process.stdout.write(message),
  writeErr: (message) => process.stderr.write(message),
  setExitCode: (exitCode) => {
    process.exitCode = exitCode;
  },
  prompts: {
    intro: (message) => clack.intro(message),
    outro: (message) => clack.outro(message),
    cancel: (message) => clack.cancel(message),
    text: (options) => clack.text(options),
    confirm: (options) => clack.confirm(options),
    isCancel: clack.isCancel,
    log: clack.log,
  },
  lint: runLint,
  migrateConfig: migrateConfigFiles,
  migrateSource: migrateCssDocDirectiveFiles,
  migrateHostConfig: migrateCssDocHostConfigFiles,
  recordResolution: recordMigrationResolution,
};

/** Parses the warning threshold, allowing only integers of at least -1. */
function parseMaxWarnings(value: string): number {
  if (INTEGER.exec(value) === null) {
    throw new InvalidArgumentError("must be an integer greater than or equal to -1");
  }
  const parsed = Number(value);
  if (parsed < -1) {
    throw new InvalidArgumentError("must be an integer greater than or equal to -1");
  }
  return parsed;
}

/** Writes a non-empty message with one trailing newline. */
function writeLine(write: (message: string) => void, message: string): void {
  if (message) write(`${message}\n`);
}

/** Displays one violation through the interactive prompt logger. */
function presentViolation(
  violation: LintCliResult["results"][number]["violations"][number],
  prompts: PromptAdapter,
): void {
  const message = `${violation.line}:0  [${violation.rule}] ${violation.message}`;
  if (violation.severity === "error") prompts.log.error(message);
  else prompts.log.warn(message);
}

/** Displays a filename and its violations through the prompt logger. */
function presentFile(
  file: string,
  violations: LintCliResult["results"][number]["violations"],
  prompts: PromptAdapter,
): void {
  if (violations.length === 0) return;
  prompts.log.message(file);
  for (const violation of violations) presentViolation(violation, prompts);
}

/** Displays all lint results and counts in the interactive terminal format. */
function presentInteractive(result: LintCliResult, prompts: PromptAdapter): void {
  if (result.errorCount === 0 && result.warningCount === 0) {
    prompts.log.success("No problems found.");
    return;
  }

  for (const { file, violations } of result.results) presentFile(file, violations, prompts);

  const total = result.errorCount + result.warningCount;
  prompts.log.info(
    `${total} problems (${result.errorCount} errors, ${result.warningCount} warnings)`,
  );
}

/** Formats expected configuration and project failures without printing their stacks. */
function lintFailureMessage(
  error: CssDocConfigError | CssDocProjectLoadError | CssDocInputError,
  format: LintCliOptions["format"],
): string {
  if (format !== "json") return error.message;
  const code =
    error instanceof CssDocConfigError
      ? "invalid-config"
      : error instanceof CssDocInputError
        ? "invalid-input"
        : "project-load-failed";
  return JSON.stringify({ code, message: error.message });
}

/** Runs lint and selects terminal or machine-readable output. */
function runLintAction(
  runtime: CliRuntime,
  globs: string[],
  options: Omit<LintCliOptions, "globs">,
): boolean {
  let result: LintCliResult;
  try {
    result = runtime.lint({ globs, ...options });
  } catch (error) {
    if (
      !(error instanceof CssDocConfigError) &&
      !(error instanceof CssDocProjectLoadError) &&
      !(error instanceof CssDocInputError)
    ) {
      throw error;
    }
    writeLine((line) => runtime.writeErr(line), lintFailureMessage(error, options.format));
    runtime.setExitCode(1);
    return false;
  }
  if (options.format === "pretty" && runtime.stdoutIsTTY) {
    presentInteractive(result, runtime.prompts);
  } else {
    writeLine((message) => runtime.writeOut(message), result.output);
  }
  runtime.setExitCode(result.exitCode);
  return true;
}

/** Dispatches one migration to its matching journaled runner. */
function executeMigration(
  runtime: CliRuntime,
  files: string[],
  options: MigrationOptions,
  kind: MigrationKind,
): MigrateConfigFilesResult {
  const migrationOptions = {
    root: process.cwd(),
    ...(files.length > 0 ? { files: files.map((file) => posixMigrationPath(file)) } : {}),
    sourceVersion: options.sourceVersion,
    ...(options.report ? { reportPath: posixMigrationPath(options.report) } : {}),
    ...(options.journal ? { journalPath: posixMigrationPath(options.journal) } : {}),
    resume: options.resume,
  };
  if (kind === "host") {
    if (options.host === undefined) {
      throw new TypeError("A host must be selected for host-config migration.");
    }
    return runtime.migrateHostConfig({ ...migrationOptions, host: options.host });
  }
  return (kind === "config" ? runtime.migrateConfig : runtime.migrateSource)(migrationOptions);
}

/** Normalizes CLI paths to the migration model's portable separator. */
function posixMigrationPath(path: string): string {
  return path.replaceAll("\\", "/");
}

/** Validates the selected migration inputs and reports the versioned result as JSON. */
function runMigrationAction(
  runtime: CliRuntime,
  files: string[],
  options: MigrationOptions,
  kind: MigrationKind,
): void {
  if (files.length === 0 && !options.resume) {
    const inputKind = MIGRATION_COMMANDS[kind].input;
    writeLine(
      (line) => runtime.writeErr(line),
      JSON.stringify({
        code: "invalid-migration-input",
        message: `Provide at least one ${inputKind} path, or use --resume with saved migration state.`,
      }),
    );
    runtime.setExitCode(1);
    return;
  }
  try {
    const result = executeMigration(runtime, files, options, kind);
    writeMigrationReport(runtime, result.report);
  } catch (error) {
    reportMigrationFailure(runtime, error);
  }
}

/** Writes a migration report and sets its review exit status. */
function writeMigrationReport(runtime: CliRuntime, report: CssDocConfigMigrationReport): void {
  writeLine((message) => runtime.writeOut(message), JSON.stringify(report, null, 2));
  runtime.setExitCode(report.files.some((file) => file.status === "needs-review") ? 1 : 0);
}

/** Writes a structured migration failure to standard error. */
function reportMigrationFailure(runtime: CliRuntime, error: unknown): void {
  const failure =
    error instanceof MigrationStateError
      ? { code: error.code, path: error.path, message: error.message }
      : {
          code: "migration-failed",
          message: error instanceof Error ? error.message : String(error),
        };
  writeLine((line) => runtime.writeErr(line), JSON.stringify(failure));
  runtime.setExitCode(1);
}

/** Runs the interactive prompt sequence for a terminal-only lint invocation. */
async function runGuidedLint(runtime: CliRuntime): Promise<void> {
  if (!runtime.stdinIsTTY || !runtime.stdoutIsTTY) return;

  runtime.prompts.intro("cssdoc lint");
  const target = await runtime.prompts.text({
    message: "Which CSS path or glob should be linted?",
    placeholder: "**/*.css",
    defaultValue: "**/*.css",
    validate: (value) => (value?.trim() ? undefined : "Enter a CSS path or glob."),
  });
  if (runtime.prompts.isCancel(target)) {
    runtime.prompts.cancel("Lint cancelled.");
    runtime.setExitCode(130);
    return;
  }

  const fix = await runtime.prompts.confirm({
    message: "Apply safe fixes?",
    initialValue: false,
  });
  if (runtime.prompts.isCancel(fix)) {
    runtime.prompts.cancel("Lint cancelled.");
    runtime.setExitCode(130);
    return;
  }

  const strict = await runtime.prompts.confirm({
    message: "Fail when warnings are reported?",
    initialValue: false,
  });
  if (runtime.prompts.isCancel(strict)) {
    runtime.prompts.cancel("Lint cancelled.");
    runtime.setExitCode(130);
    return;
  }

  const completed = runLintAction(runtime, [target.trim()], {
    format: "pretty",
    fix,
    maxWarnings: strict ? 0 : -1,
  });
  if (completed) runtime.prompts.outro("Lint complete.");
}

/** Registers lint options and their runtime handler. */
function registerLintCommand(program: Command, runtime: CliRuntime): void {
  program
    .command("lint")
    .description("Lint CSS documentation comments.")
    .argument("<globs...>", "CSS files or glob patterns")
    .addOption(
      new Option("--format <format>", "output format")
        .choices(["pretty", "json", "github"] as const)
        .default("pretty"),
    )
    .option("--quiet", "suppress warning-severity violations", false)
    .option(
      "--max-warnings <count>",
      "fail when more than this many warnings are reported",
      parseMaxWarnings,
      -1,
    )
    .option("--fix", "apply safe deterministic fixes", false)
    .option("--no-ignore", "include Git-ignored inputs (except node_modules)")
    .option("--no-resolve-interpolations", "skip parser-backed JavaScript interpolation resolution")
    .action((globs, options) => {
      runLintAction(runtime, globs, {
        format: options.format,
        quiet: options.quiet,
        maxWarnings: options.maxWarnings,
        fix: options.fix,
        ignore: options.ignore,
        resolveInterpolations: options.resolveInterpolations,
      });
    });
}

/** Registers the shared migration flags without losing the host command's required option. */
function registerMigrationCommand(
  program: Command,
  runtime: CliRuntime,
  kind: MigrationKind,
): void {
  const definition = MIGRATION_COMMANDS[kind];
  const command = program
    .command(definition.name)
    .description(definition.description)
    .argument("[files...]", definition.paths)
    .addOption(
      new Option("--source-version <version>", definition.version)
        .choices(["0.18.x", "0.19.x", "0.20.x"] as const)
        .makeOptionMandatory(),
    )
    .option("--report <path>", "project-relative migration report path")
    .option("--journal <path>", "project-relative pending journal path")
    .option("--resume", "resume using an existing report or journal", false);
  if (kind === "host") {
    command
      .addOption(
        new Option("--host <host>", "host config format")
          .choices(["eslint", "stylelint"] as const)
          .makeOptionMandatory(),
      )
      .action((files, options) => runMigrationAction(runtime, files, options, kind));
  } else command.action((files, options) => runMigrationAction(runtime, files, options, kind));
}

/** Registers the command for recording a reviewed migration report. */
function registerResolutionCommand(program: Command, runtime: CliRuntime): void {
  program
    .command("resolve-migration")
    .description("Record reviewed migration issues and updated ranges.")
    .argument("<resolution>", "project-relative JSON resolution file")
    .option("--report <path>", "project-relative migration report path")
    .option("--journal <path>", "project-relative migration journal path")
    .action((resolutionPath, options) => {
      try {
        const report = runtime.recordResolution({
          root: process.cwd(),
          resolutionPath: posixMigrationPath(resolutionPath),
          ...(options.report ? { reportPath: posixMigrationPath(options.report) } : {}),
          ...(options.journal ? { journalPath: posixMigrationPath(options.journal) } : {}),
        });
        writeMigrationReport(runtime, report);
      } catch (error) {
        reportMigrationFailure(runtime, error);
      }
    });
}

/** Create the command-line program with an optional host runtime. */
export function createCssDocProgram(runtime: CliRuntime = defaultRuntime): Command {
  const program = new Command("cssdoc")
    .description("Lint and migrate CSS documentation.")
    .version(version)
    .showHelpAfterError()
    .showSuggestionAfterError()
    .exitOverride()
    .configureOutput({
      writeOut: (message) => runtime.writeOut(message),
      writeErr: (message) => runtime.writeErr(message),
    });

  program.action(async () => {
    if (!runtime.stdinIsTTY || !runtime.stdoutIsTTY) {
      program.outputHelp();
      runtime.setExitCode(1);
      return;
    }
    await runGuidedLint(runtime);
  });
  registerLintCommand(program, runtime);
  registerCombinedMigrationCommand(program, runtime, (error) =>
    reportMigrationFailure(runtime, error),
  );
  for (const kind of ["config", "source", "host"] as const) {
    registerMigrationCommand(program, runtime, kind);
  }
  registerResolutionCommand(program, runtime);

  if (!(program instanceof CommanderCommand)) {
    throw new TypeError("Shell completion requires a Commander command");
  }
  tab(program, { completionCommandName: "complete" });
  return program;
}
