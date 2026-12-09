import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { validateLimits } from "../limits.mjs";

test("accepts only the requested cgroup v2 CPU and memory limits", () => {
  expect(() => validateLimits("200000 100000\n", "2147483648\n", 2, 2_147_483_648)).not.toThrow();
  expect(() => validateLimits("max 100000", "2147483648", 2, 2_147_483_648)).toThrow("CPU");
  expect(() => validateLimits("100000 100000", "2147483648", 2, 2_147_483_648)).toThrow("CPU");
  expect(() => validateLimits("200000 100000", "max", 2, 2_147_483_648)).toThrow("memory");
});

test("requires explicit positive resource limits before reading the cgroup", () => {
  const script = fileURLToPath(new URL("../limits.mjs", import.meta.url));
  for (const args of [[], ["0", "1024"], ["1", "0"]]) {
    const result = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Provide positive CPU and memory limits");
  }
});
