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

test("records a failure to start the timed command", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-timing-"));
  const output = join(directory, "timing.json");
  try {
    const result = spawnSync(process.execPath, [timer, output, join(directory, "missing")]);
    const timing = JSON.parse(readFileSync(output, "utf8"));

    expect(result.status).toBe(1);
    expect(timing.status).toBeNull();
    expect(timing.error).toContain("ENOENT");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("requires a command and output path", () => {
  const result = spawnSync(process.execPath, [timer], { encoding: "utf8" });

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("Provide an output path and command");
});
