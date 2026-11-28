import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const reportDirectory = resolve(".bench-reports");
mkdirSync(reportDirectory, { recursive: true });

for (const entry of readdirSync(reportDirectory, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith(".json")) {
    rmSync(join(reportDirectory, entry.name));
  }
}
