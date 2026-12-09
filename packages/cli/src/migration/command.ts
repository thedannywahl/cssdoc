import process from "node:process";

import type { Command } from "@commander-js/extra-typings";
import { Option } from "@commander-js/extra-typings";
import type { MigrateConfigFilesOptions, MigrateConfigFilesResult } from "@cssdoc/config/migrate";

import { migrateCombined } from "./coordinator.ts";

/** Host operations needed by the combined migration command. */
interface MigrationCommandRuntime {
  writeOut: (message: string) => void;
  setExitCode: (code: number) => void;
  migrateConfig: (options: MigrateConfigFilesOptions) => MigrateConfigFilesResult;
  migrateSource: (options: MigrateConfigFilesOptions) => MigrateConfigFilesResult;
}

/** Register the explicit, phase-aware migration front door. */
export function registerCombinedMigrationCommand(
  program: Command,
  runtime: MigrationCommandRuntime,
  reportFailure: (error: unknown) => void,
): void {
  program
    .command("migrate")
    .description("Migrate selected config and CSS files in recovery-safe phases.")
    .addOption(
      new Option("--source-version <version>", "legacy version to migrate")
        .choices(["0.18.x", "0.19.x", "0.20.x"] as const)
        .makeOptionMandatory(),
    )
    .option("--config <path...>", "explicit project-relative config paths")
    .option("--source <glob...>", "explicit project-relative CSS source globs")
    .option("--resume", "resume the saved combined migration", false)
    .action((options) => {
      try {
        const result = migrateCombined(
          {
            root: process.cwd(),
            sourceVersion: options.sourceVersion,
            configs: options.config ?? [],
            sources: options.source ?? [],
            resume: options.resume,
          },
          runtime,
        );
        runtime.writeOut(`${JSON.stringify(result.report, null, 2)}\n`);
        if ("failure" in result) reportFailure(result.failure);
        else runtime.setExitCode(result.report.status === "completed" ? 0 : 1);
      } catch (error) {
        reportFailure(error);
      }
    });
}
