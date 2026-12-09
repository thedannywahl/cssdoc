import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const runner = fileURLToPath(new URL("../run.mjs", import.meta.url));

test("paired trials retain evidence and report missing grammar inputs as incomplete", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-textmate-"));
  const output = join(directory, "results.json");
  try {
    const result = spawnSync(process.execPath, [runner, output], { encoding: "utf8" });

    expect(result.status).toBe(1);

    const report = JSON.parse(readFileSync(output, "utf8"));

    expect(report.complete).toBe(false);
    expect(report.trials).toHaveLength(5);
    expect(report.trials.map(({ order }) => order)).toEqual([
      ["fork", "wasm"],
      ["wasm", "fork"],
      ["fork", "wasm"],
      ["wasm", "fork"],
      ["fork", "wasm"],
    ]);
    expect(
      report.trials.every(({ comparison }) => comparison.missing.includes("source.sassdoc")),
    ).toBe(true);
    expect(report.trials.every(({ comparison }) => comparison.mismatches.length === 0)).toBe(true);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 30_000);
