import process from "node:process";

import { CommanderError } from "@commander-js/extra-typings";

import { createCssDocProgram, defaultRuntime, type CliRuntime } from "./program.ts";

/** Parse and run CLI arguments, recording Commander exit codes in the runtime. */
export async function runCli(
  argv: readonly string[] = process.argv.slice(2),
  runtime: CliRuntime = defaultRuntime,
): Promise<void> {
  const program = createCssDocProgram(runtime);
  try {
    await program.parseAsync([...argv], { from: "user" });
  } catch (error) {
    if (error instanceof CommanderError) {
      runtime.setExitCode(error.exitCode);
      return;
    }
    throw error;
  }
}
