import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { arch, cpus, platform, release, totalmem } from "node:os";
import { resolve } from "node:path";
import { argv, env, execPath, stdout, version } from "node:process";

const output = argv[2];
if (!output) throw new Error("Provide an empty output directory.");
const directory = resolve(output);
mkdirSync(directory, { recursive: true });
if (readdirSync(directory).length > 0) throw new Error("Output directory must be empty.");

const compiler = "node_modules/typescript/bin/tsc";
const compilerVersion = spawnSync(execPath, [compiler, "--version"], { encoding: "utf8" });
if (compilerVersion.error) throw compilerVersion.error;
if (compilerVersion.status !== 0) throw new Error(compilerVersion.stderr);

const settings = ["default", "1", "2", "4"];
const samples = [];
let diagnostics;
for (let round = 0; round < 3; round++) {
  for (let offset = 0; offset < settings.length; offset++) {
    const setting = settings[(round + offset) % settings.length];
    const metricsPath = resolve(directory, `${setting}-${round + 1}.time`);
    const args = setting === "default" ? [] : ["--checkers", setting];
    const result = spawnSync(
      "/usr/bin/time",
      ["-f", "%e\t%U\t%S\t%M", "-o", metricsPath, execPath, compiler, "--noEmit", ...args],
      { encoding: "utf8", env: { ...env, LC_ALL: "C" } },
    );
    if (result.error) throw result.error;
    writeFileSync(
      resolve(directory, `${setting}-${round + 1}.diagnostics`),
      `${result.stdout}${result.stderr}`,
      { flag: "wx" },
    );
    if (result.status !== 0) {
      throw new Error(`Type-check failed for ${setting}: ${result.stderr}${result.stdout}`);
    }
    const currentDiagnostics = JSON.stringify([result.stdout, result.stderr]);
    if (diagnostics !== undefined && diagnostics !== currentDiagnostics) {
      throw new Error(`Diagnostics differ for ${setting}.`);
    }
    diagnostics = currentDiagnostics;
    const raw = readFileSync(metricsPath, "utf8").trim().split("\t");
    const values = raw.map(Number);
    if (
      raw.length !== 4 ||
      raw.some((value) => value.length === 0) ||
      values.some((value) => !Number.isFinite(value) || value < 0)
    ) {
      throw new Error(`Invalid timing output in ${metricsPath}.`);
    }
    const [wallSeconds, userSeconds, systemSeconds, peakRssKiB] = values;
    samples.push({
      setting,
      round: round + 1,
      wallSeconds,
      userSeconds,
      systemSeconds,
      peakRssKiB,
    });
  }
}

const metrics = ["wallSeconds", "userSeconds", "systemSeconds", "peakRssKiB"];
const medians = Object.fromEntries(
  settings.map((setting) => {
    const selected = samples.filter((sample) => sample.setting === setting);
    return [
      setting,
      Object.fromEntries(
        metrics.map((metric) => [
          metric,
          selected.map((sample) => sample[metric]).toSorted((a, b) => a - b)[1],
        ]),
      ),
    ];
  }),
);
const processors = cpus();
if (processors.length === 0) throw new Error("Cannot identify the benchmark CPU.");
const report = {
  node: version,
  compiler: compilerVersion.stdout.trim(),
  system: `${platform()} ${release()} ${arch()}`,
  cpu: processors[0].model,
  logicalCpus: processors.length,
  memoryBytes: totalmem(),
  cache: "Interleaved fresh processes; OS filesystem cache is not controlled.",
  medians,
  samples,
};
writeFileSync(resolve(directory, "report.json"), `${JSON.stringify(report, null, 2)}\n`, {
  flag: "wx",
});
stdout.write(`${JSON.stringify(medians, null, 2)}\n`);
