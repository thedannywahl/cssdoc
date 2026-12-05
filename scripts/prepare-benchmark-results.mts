import { mkdirSync, mkdtempSync } from "node:fs";
import { join, relative, resolve } from "node:path";

/** Ignored directory used to keep benchmark reports out of the workspace root. */
const reportDirectory = resolve(".bench-reports");
mkdirSync(reportDirectory, { recursive: true });

/** Unique report directory for one benchmark run. */
const runDirectory = mkdtempSync(join(reportDirectory, "run-"));
process.stdout.write(`${relative(process.cwd(), runDirectory)}\n`);
