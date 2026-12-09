import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export function validateLimits(cpuMax, memoryMax, expectedCpus, expectedBytes) {
  const [quota, period] = cpuMax.trim().split(" ").map(Number);
  if (!Number.isFinite(quota) || !Number.isFinite(period) || quota / period !== expectedCpus) {
    throw new Error(`Unexpected cgroup CPU limit: ${cpuMax.trim()}`);
  }
  if (Number(memoryMax.trim()) !== expectedBytes) {
    throw new Error(`Unexpected cgroup memory limit: ${memoryMax.trim()}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const expectedCpus = Number(process.argv[2]);
  const expectedBytes = Number(process.argv[3]);
  if (
    !Number.isFinite(expectedCpus) ||
    expectedCpus <= 0 ||
    !Number.isSafeInteger(expectedBytes) ||
    expectedBytes <= 0
  ) {
    throw new Error("Provide positive CPU and memory limits.");
  }
  validateLimits(
    readFileSync("/sys/fs/cgroup/cpu.max", "utf8"),
    readFileSync("/sys/fs/cgroup/memory.max", "utf8"),
    expectedCpus,
    expectedBytes,
  );
}
