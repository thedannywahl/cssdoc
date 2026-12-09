import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const worker = fileURLToPath(new URL("../worker.mjs", import.meta.url));

test("both tokenizer workers return comparable per-line results", () => {
  const results = ["fork", "wasm"].map((engine) => {
    const result = spawnSync(process.execPath, [worker, engine], {
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
    });

    if (result.status !== 0) throw new Error(result.stderr);

    return JSON.parse(result.stdout);
  });

  expect(results[0].corpusHash).toBe(results[1].corpusHash);
  expect(results[0].missing).toEqual([]);
  expect(results[1].missing).toEqual([]);
  expect(results[0].scopes).toEqual(results[1].scopes);
  expect(results[0].binary).toEqual(results[1].binary);

  for (const result of results) {
    expect(result.timings.warm.scopes).toHaveLength(5);
    expect(result.timings.warm.binary).toHaveLength(5);
  }
}, 30_000);

test("a worker rejects an unknown engine", () => {
  const result = spawnSync(process.execPath, [worker, "unknown"], { encoding: "utf8" });

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("Expected engine");
});
