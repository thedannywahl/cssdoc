import { Command } from "@commander-js/extra-typings";
import { migrateConfigFiles, migrateCssDocDirectiveFiles } from "@cssdoc/config/migrate";
import { expect, test, vi } from "vite-plus/test";

import { registerCombinedMigrationCommand } from "../../src/migration/command.ts";
import { migrateCombined } from "../../src/migration/coordinator.ts";

vi.mock(import("../../src/migration/coordinator.ts"), () => ({
  migrateCombined: vi.fn<typeof migrateCombined>(),
}));

const phase = {
  status: "completed" as const,
  reportPath: "report.json",
  journalPath: "journal.json",
  changedFiles: 1,
  reviewFiles: 0,
};

function harness() {
  const program = new Command();
  const runtime = {
    migrateConfig: migrateConfigFiles,
    migrateSource: migrateCssDocDirectiveFiles,
    writeOut: vi.fn<(message: string) => void>(),
    setExitCode: vi.fn<(code: number) => void>(),
  };
  const reportFailure = vi.fn<(error: unknown) => void>();
  registerCombinedMigrationCommand(program, runtime, reportFailure);
  return { program, runtime, reportFailure };
}

test.each([
  ["completed", 0],
  ["needs-review", 1],
] as const)("prints the aggregate report and exits for %s", async (status, exitCode) => {
  const { program, runtime, reportFailure } = harness();
  const report = {
    sourceVersion: "0.20.x" as const,
    targetVersion: "1.0" as const,
    status,
    config: phase,
    source: phase,
  };
  vi.mocked(migrateCombined).mockReturnValueOnce({ report });

  await program.parseAsync(
    [
      "migrate",
      "--source-version",
      "0.20.x",
      "--config",
      "cssdoc.json",
      "--source",
      "src/*.css",
      "--resume",
    ],
    { from: "user" },
  );

  expect(migrateCombined).toHaveBeenLastCalledWith(
    {
      root: process.cwd(),
      sourceVersion: "0.20.x",
      configs: ["cssdoc.json"],
      sources: ["src/*.css"],
      resume: true,
    },
    runtime,
  );
  expect(JSON.parse(runtime.writeOut.mock.calls[0][0])).toEqual(report);
  expect(runtime.setExitCode).toHaveBeenCalledWith(exitCode);
  expect(reportFailure).not.toHaveBeenCalled();
});

test("reports a phase failure after emitting its aggregate outcome", async () => {
  const { program, runtime, reportFailure } = harness();
  const failure = new Error("source failed");
  const report = {
    sourceVersion: "0.20.x" as const,
    targetVersion: "1.0" as const,
    status: "failed" as const,
    config: phase,
    source: phase,
  };
  vi.mocked(migrateCombined).mockReturnValueOnce({ report, failure });

  await program.parseAsync(["migrate", "--source-version", "0.20.x"], { from: "user" });

  expect(JSON.parse(runtime.writeOut.mock.calls[0][0])).toEqual(report);
  expect(reportFailure).toHaveBeenCalledWith(failure);
  expect(runtime.setExitCode).not.toHaveBeenCalled();
});

test("reports preflight errors without emitting a success-shaped report", async () => {
  const { program, runtime, reportFailure } = harness();
  const failure = new Error("invalid selection");
  vi.mocked(migrateCombined).mockImplementationOnce(() => {
    throw failure;
  });

  await program.parseAsync(["migrate", "--source-version", "0.20.x"], { from: "user" });

  expect(reportFailure).toHaveBeenCalledWith(failure);
  expect(runtime.writeOut).not.toHaveBeenCalled();
});
