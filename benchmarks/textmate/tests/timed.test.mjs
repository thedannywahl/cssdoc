import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const timer = fileURLToPath(new URL("../timed.mjs", import.meta.url));

test.each([0, 7])("records the command result when it exits %i", (status) => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-timing-"));
  const output = join(directory, "timing.json");
  try {
    const result = spawnSync(process.execPath, [
      timer,
      output,
      process.execPath,
      "-e",
      `process.exit(${status})`,
    ]);
    const timing = JSON.parse(readFileSync(output, "utf8"));

    expect(result.status).toBe(status === 0 ? 0 : 1);
    expect(timing.status).toBe(status);
    expect(timing.wallMs).toBeGreaterThan(0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
