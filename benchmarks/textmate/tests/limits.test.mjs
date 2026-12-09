import { expect, test } from "vite-plus/test";

import { validateLimits } from "../limits.mjs";

test("accepts only the requested cgroup v2 CPU and memory limits", () => {
  expect(() => validateLimits("200000 100000\n", "2147483648\n", 2, 2_147_483_648)).not.toThrow();
  expect(() => validateLimits("max 100000", "2147483648", 2, 2_147_483_648)).toThrow("CPU");
  expect(() => validateLimits("100000 100000", "2147483648", 2, 2_147_483_648)).toThrow("CPU");
  expect(() => validateLimits("200000 100000", "max", 2, 2_147_483_648)).toThrow("memory");
});
