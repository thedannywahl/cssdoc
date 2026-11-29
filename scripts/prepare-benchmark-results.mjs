import { mkdirSync, mkdtempSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const reportDirectory = resolve(".bench-reports");
mkdirSync(reportDirectory, { recursive: true });

const runDirectory = mkdtempSync(join(reportDirectory, "run-"));
process.stdout.write(`${relative(process.cwd(), runDirectory)}\n`);
