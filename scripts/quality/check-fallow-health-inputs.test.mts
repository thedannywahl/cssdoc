import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

const guard = resolve("scripts/quality/check-fallow-health-inputs.mts");
const temporary: string[] = [];
const env = { ...process.env };
delete env.FALLOW_COVERAGE;
delete env.FALLOW_COVERAGE_ROOT;

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fixture(config = '{"health":{"maxCyclomatic":15}}') {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-health-inputs-"));
  temporary.push(dir);
  writeFileSync(join(dir, ".fallowrc.jsonc"), config);
  return dir;
}

function runGuard(dir: string, overrides: NodeJS.ProcessEnv = {}) {
  return spawnSync(process.execPath, [guard], {
    cwd: dir,
    env: { ...env, ...overrides },
    encoding: "utf8",
  });
}

test.each([
  "{}",
  '{"health":null}',
  '{"health":{"coverage":null,"coverageRoot":null}}',
  '{ // Graph-only configuration.\n "health": {"maxCyclomatic":15,},}',
])("accepts graph-only JSONC configuration %s", (config) => {
  const result = runGuard(fixture(config));

  expect(result.status).toBe(0);
  expect(result.stderr).toBe("");
});

test("reports invalid JSONC with its location", () => {
  const result = runGuard(fixture('{"health": [}'));

  expect(result.status).not.toBe(0);
  expect(result.stderr).toMatch(/Invalid \.fallowrc\.jsonc: .+ at offset \d+/u);
});

test.each([
  { config: "[]", message: ".fallowrc.jsonc must contain an object." },
  { config: '{"health":[]}', message: "health configuration must be an object." },
])("rejects malformed configuration shapes: $config", ({ config, message }) => {
  const result = runGuard(fixture(config));

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain(message);
});

test.each(["coverage/coverage-final.json", ".nyc_output/coverage-final.json"])(
  "refuses implicit coverage at %s without modifying it",
  (file) => {
    const dir = fixture();
    const path = join(dir, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, "{}");
    const result = runGuard(dir);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(`auto-detected coverage at ${file}`);
    expect(readFileSync(path, "utf8")).toBe("{}");
  },
);

test.each(["FALLOW_COVERAGE", "FALLOW_COVERAGE_ROOT"])(
  "refuses the %s environment override",
  (name) => {
    const result = runGuard(fixture(), { [name]: "coverage.json" });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(`${name} to be unset`);
  },
);

test.each(["coverage", "coverageRoot"])("refuses the health.%s config override", (name) => {
  const result = runGuard(fixture(JSON.stringify({ health: { [name]: "coverage.json" } })));

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain(`health.${name} to be unset`);
});
