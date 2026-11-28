import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

const temporary = [];
const guard = resolve("scripts/check-fallow-health-inputs.mjs");
const binary = resolve("node_modules/.bin/fallow");
const config = {
  entry: ["index.ts"],
  health: { maxCyclomatic: 20, maxCognitive: 15 },
  rules: {
    "complexity-cyclomatic": "error",
    "complexity-cognitive": "error",
    "complexity-crap": "warn",
  },
};
const env = { ...process.env };
delete env.FALLOW_COVERAGE;
delete env.FALLOW_COVERAGE_ROOT;

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fixture(healthOptions = config.health) {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-fallow-health-"));
  temporary.push(dir);
  writeFileSync(join(dir, ".fallowrc.jsonc"), JSON.stringify({ ...config, health: healthOptions }));
  writeFileSync(join(dir, "package.json"), '{"name":"health-fixture","private":true}');
  return dir;
}

function runGuard(dir, overrides = {}) {
  return spawnSync(process.execPath, [guard], {
    cwd: dir,
    env: { ...env, ...overrides },
    encoding: "utf8",
  });
}

test("graph-only health accepts a checkout without coverage inputs", () => {
  expect(runGuard(fixture()).status).toBe(0);
});

test.each(["coverage/coverage-final.json", ".nyc_output/coverage-final.json"])(
  "graph-only health refuses implicit coverage at %s without modifying it",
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
  "graph-only health refuses the %s environment override",
  (name) => {
    const result = runGuard(fixture(), { [name]: "coverage.json" });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(`${name} to be unset`);
  },
);

test.each(["coverage", "coverageRoot"])(
  "graph-only health refuses the health.%s config override",
  (name) => {
    const result = runGuard(fixture({ ...config.health, [name]: "coverage.json" }));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(`health.${name} to be unset`);
  },
);

function health(dir, gated) {
  return spawnSync(
    binary,
    [
      "health",
      "--format",
      "json",
      "--quiet",
      "--no-cache",
      ...(gated
        ? ["--complexity", "--min-score", "85", "--min-severity", "moderate"]
        : ["--report-only"]),
    ],
    { cwd: dir, env, encoding: "utf8" },
  );
}

test.each([
  ["nested", false, true],
  ["combined", true, true],
  ["cyclomatic", true, false],
])(
  "the native policy keeps CRAP visible but rejects %s complexity even at grade A",
  (kind, cyclomaticExceeded, cognitiveExceeded) => {
    const dir = fixture();
    const flat = Array.from(
      { length: 13 },
      (_, index) => `if (value === ${index}) return ${index};`,
    );
    writeFileSync(
      join(dir, "index.ts"),
      `function flat(value: number) { ${flat.join("\n")} return -1; }\nflat(0);`,
    );
    const advisory = health(dir, false);
    expect(advisory.status).toBe(0);
    const initial = JSON.parse(advisory.stdout);
    expect(initial.findings).toContainEqual(
      expect.objectContaining({ name: "flat", exceeded: "crap", effective_severity: "warn" }),
    );
    expect(health(dir, true).status).toBe(0);

    let unsafe;
    if (kind === "nested") {
      unsafe =
        "if(value>0){if(value>1){if(value>2){if(value>3){if(value>4){if(value>5){return 1;}}}}}}";
    } else if (kind === "cyclomatic") {
      unsafe = `return ${Array.from({ length: 21 }, (_, index) => `value === ${index}`).join(" && ")};`;
    } else {
      unsafe = Array.from(
        { length: 21 },
        (_, index) => `if(value === ${index}) return ${index};`,
      ).join("\n");
    }
    writeFileSync(
      join(dir, "index.ts"),
      `function unsafe(value: number) {\n${unsafe}\nreturn -1;\n}\nunsafe(1);\n`,
    );
    const report = JSON.parse(health(dir, false).stdout);
    expect(report.health_score.grade).toBe("A");
    const finding = report.findings.find((candidate) => candidate.name === "unsafe");
    expect(finding).toMatchObject({ effective_severity: "error" });
    expect(finding.cyclomatic > 20).toBe(cyclomaticExceeded);
    expect(finding.cognitive > 15).toBe(cognitiveExceeded);
    expect(health(dir, true).status).toBe(1);
  },
);

test("the native score gate independently rejects a project below 85", () => {
  const dir = fixture();
  const branches = Array.from(
    { length: 100 },
    (_, index) => `if (value === ${index}) return ${index};`,
  );
  writeFileSync(
    join(dir, "index.ts"),
    `function large(value: number) {\n${branches.join("\n")}\nreturn -1;\n}\nlarge(0);`,
  );
  const result = spawnSync(
    binary,
    ["health", "--min-score", "85", "--format", "json", "--quiet", "--no-cache"],
    { cwd: dir, env, encoding: "utf8" },
  );
  const report = JSON.parse(result.stdout);
  expect(report.health_score.score).toBeLessThan(85);
  expect(report.gate_outcomes["health-min-score"]).toMatchObject({
    status: "fail",
    enforced: true,
    threshold: 85,
  });
  expect(result.status).toBe(1);
});

test.each([
  ["complexity", 19, 21],
  ["max-depth", 4, 5],
])(
  "the actual workspace Oxlint configuration enforces %s at its boundary",
  (rule, safeSize, unsafeSize) => {
    const dir = mkdtempSync(join(resolve("scripts"), ".fallow-lint-fixture-"));
    temporary.push(dir);
    const file = join(dir, "probe.ts");
    const source = (size) => {
      const body =
        rule === "complexity"
          ? Array.from(
              { length: size },
              (_, index) => `if (value === ${index}) return ${index};`,
            ).join("\n")
          : `${"if (value > 0) {".repeat(size)}return value;${"}".repeat(size)}`;
      return `/** Lint policy probe. */\nexport function probe(value: number): number {\n${body}\nreturn -1;\n}\n`;
    };
    const lint = () =>
      spawnSync("vp", ["check", "--no-fmt", file], {
        cwd: resolve("."),
        env,
        encoding: "utf8",
      });
    writeFileSync(file, source(safeSize));
    const safe = lint();
    expect(safe.status).toBe(0);
    writeFileSync(file, source(unsafeSize));
    const unsafe = lint();
    expect(unsafe.status).toBe(1);
    expect(unsafe.stdout + unsafe.stderr).toContain(`eslint(${rule})`);
  },
  30_000,
);
