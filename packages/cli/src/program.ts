import process from "node:process";

import tab from "@bomb.sh/tab/commander";
import * as clack from "@clack/prompts";
import { Command, InvalidArgumentError, Option } from "@commander-js/extra-typings";
import {
  migrateCssDocDirectiveFiles,
  migrateCssDocHostConfigFiles,
  migrateConfigFiles,
  type MigrateCssDocDirectiveFilesOptions,
  type MigrateCssDocHostConfigFilesOptions,
  type MigrateConfigFilesOptions,
  type MigrateConfigFilesResult,
} from "@cssdoc/config";
import { Command as CommanderCommand } from "commander";

import packageMetadata from "../package.json" with { type: "json" };
import { runLint, type LintCliOptions, type LintCliResult } from "./index.ts";

const { version } = packageMetadata;
/** Matches signed integer input for the warning-count option. */
const INTEGER = /^-?\d+$/u;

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

/** Runs lint and selects terminal or machine-readable output. */
function runLintAction(
  runtime: CliRuntime,
  globs: string[],
  options: Omit<LintCliOptions, "globs">,
): void {
  const result = runtime.lint({ globs, ...options });
  if (options.format === "pretty" && runtime.stdoutIsTTY) {
    presentInteractive(result, runtime.prompts);
  } else {
    writeLine((message) => runtime.writeOut(message), result.output);
  }
  runtime.setExitCode(result.exitCode);
}

/** Dispatches one migration to its matching journaled runner. */
function executeMigration(
  runtime: CliRuntime,
  files: string[],
  options: {
    sourceVersion: MigrateConfigFilesOptions["sourceVersion"];
    report?: string;
    journal?: string;
    resume: boolean;
    host?: MigrateCssDocHostConfigFilesOptions["host"];
  },
  kind: "config" | "source" | "host",
): MigrateConfigFilesResult {
  const migrationOptions = {
    root: process.cwd(),
    ...(files.length > 0 ? { files } : {}),
    sourceVersion: options.sourceVersion,
    ...(options.report ? { reportPath: options.report } : {}),
    ...(options.journal ? { journalPath: options.journal } : {}),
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

/** Validates the selected migration inputs and reports the versioned result as JSON. */
function runMigrationAction(
  runtime: CliRuntime,
  files: string[],
  options: {
    sourceVersion: MigrateConfigFilesOptions["sourceVersion"];
    report?: string;
    journal?: string;
    resume: boolean;
    host?: MigrateCssDocHostConfigFilesOptions["host"];
  },
  kind: "config" | "source" | "host" = "config",
): void {
  if (files.length === 0 && !options.resume) {
    const inputKind = kind === "source" ? "CSS source" : kind === "host" ? "host config" : "config";
    runtime.writeErr(
      `Provide at least one ${inputKind} path, or use --resume with saved migration state.\n`,
    );
    runtime.setExitCode(1);
    return;
  }
  try {
    const result = executeMigration(runtime, files, options, kind);
    writeLine((message) => runtime.writeOut(message), JSON.stringify(result.report, null, 2));
    runtime.setExitCode(result.report.files.some((file) => file.status === "needs-review") ? 1 : 0);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    writeLine((line) => runtime.writeErr(line), message);
    runtime.setExitCode(1);
  }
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

  runLintAction(runtime, [target.trim()], {
    format: "pretty",
    fix,
    maxWarnings: strict ? 0 : -1,
  });
  runtime.prompts.outro("Lint complete.");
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
    .action((globs, options) => {
      runLintAction(runtime, globs, {
        format: options.format,
        quiet: options.quiet,
        maxWarnings: options.maxWarnings,
        fix: options.fix,
      });
    });
}

/** Registers the explicit config migration command. */
function registerMigrationCommand(program: Command, runtime: CliRuntime): void {
  program
    .command("migrate-config")
    .description("Migrate legacy cssdoc config files to configVersion 1.")
    .argument("[files...]", "project-relative JSON config file paths")
    .addOption(
      new Option("--source-version <version>", "legacy config version to migrate")
        .choices(["0.20.x"] as const)
        .makeOptionMandatory(),
    )
    .option("--report <path>", "project-relative migration report path")
    .option("--journal <path>", "project-relative pending journal path")
    .option("--resume", "resume using an existing report or journal", false)
    .action((files, options) => {
      runMigrationAction(runtime, files, {
        sourceVersion: options.sourceVersion,
        report: options.report,
        journal: options.journal,
        resume: options.resume,
      });
    });
}

/** Registers the source-directive migration command. */
function registerSourceMigrationCommand(program: Command, runtime: CliRuntime): void {
  program
    .command("migrate-source")
    .description(
      "Migrate safe CSS rule IDs and prose tags; report ambiguous syntax in a journaled report.",
    )
    .argument("[files...]", "project-relative CSS file paths")
    .addOption(
      new Option("--source-version <version>", "legacy source version to migrate")
        .choices(["0.20.x"] as const)
        .makeOptionMandatory(),
    )
    .option("--report <path>", "project-relative migration report path")
    .option("--journal <path>", "project-relative pending journal path")
    .option("--resume", "resume using an existing report or journal", false)
    .action((files, options) => {
      runMigrationAction(
        runtime,
        files,
        {
          sourceVersion: options.sourceVersion,
          report: options.report,
          journal: options.journal,
          resume: options.resume,
        },
        "source",
      );
    });
}

/** Registers the ESLint and Stylelint host-config migration command. */
function registerHostConfigMigrationCommand(program: Command, runtime: CliRuntime): void {
  program
    .command("migrate-host-config")
    .description("Migrate static ESLint or Stylelint cssdoc rule options.")
    .argument("[files...]", "project-relative host config paths")
    .addOption(
      new Option("--host <host>", "host config format")
        .choices(["eslint", "stylelint"] as const)
        .makeOptionMandatory(),
    )
    .addOption(
      new Option("--source-version <version>", "legacy host config version to migrate")
        .choices(["0.20.x"] as const)
        .makeOptionMandatory(),
    )
    .option("--report <path>", "project-relative migration report path")
    .option("--journal <path>", "project-relative pending journal path")
    .option("--resume", "resume using an existing report or journal", false)
    .action((files, options) => {
      runMigrationAction(
        runtime,
        files,
        {
          sourceVersion: options.sourceVersion,
          report: options.report,
          journal: options.journal,
          resume: options.resume,
          host: options.host,
        },
        "host",
      );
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
  registerMigrationCommand(program, runtime);
  registerSourceMigrationCommand(program, runtime);
  registerHostConfigMigrationCommand(program, runtime);

  if (!(program instanceof CommanderCommand)) {
    throw new TypeError("Shell completion requires a Commander command");
  }
  tab(program, { completionCommandName: "complete" });
  return program;
}
