import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const [output, command, ...args] = process.argv.slice(2);
if (!output || !command) throw new Error("Provide an output path and command.");
const start = performance.now();
const child = spawnSync(command, args, { stdio: "inherit" });
writeFileSync(
  output,
  `${JSON.stringify(
    {
      command,
      args,
      wallMs: performance.now() - start,
      status: child.status,
      signal: child.signal,
      error: child.error?.message,
    },
    null,
    2,
  )}\n`,
  { flag: "wx" },
);
if (child.status !== 0) process.exitCode = 1;
