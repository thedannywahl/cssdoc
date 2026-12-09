import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { type } from "arktype";
import { parse as parseJsonc } from "jsonc-parser";
import { afterEach, expect, test } from "vite-plus/test";

const temporary: string[] = [];
const guard = resolve("scripts/quality/check-fallow-health-inputs.mts");
const binary = resolve("node_modules/.bin/fallow");
const config = {
  entry: ["index.ts"],
  health: { maxCyclomatic: 15, maxCognitive: 10, cyclomaticPolicy: "literal-membership" },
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

function runGuard(dir: string, overrides: NodeJS.ProcessEnv = {}) {
  return spawnSync(process.execPath, [guard], {
    cwd: dir,
    env: { ...env, ...overrides },
    encoding: "utf8",
  });
}

test("graph-only health accepts a checkout without coverage inputs", () => {
  expect(runGuard(fixture()).status).toBe(0);
});

test("graph-only health reports invalid JSONC with its location", () => {
  const dir = fixture();
  writeFileSync(join(dir, ".fallowrc.jsonc"), '{"health": [}');
  const result = runGuard(dir);

  expect(result.status).not.toBe(0);
  expect(result.stderr).toMatch(/Invalid \.fallowrc\.jsonc: .+ at offset \d+/u);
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

function health(dir: string, gated: boolean) {
  return spawnSync(
    binary,
    [
      "health",
      "--format",
      "json",
      "--quiet",
      "--no-cache",
      ...(gated
        ? ["--complexity", "--min-score", "85", "--min-severity", "moderate", "--summary"]
        : ["--report-only"]),
    ],
    { cwd: dir, env, encoding: "utf8" },
  );
}

test("migration orchestration can use providers without allowing loader imports across that boundary", () => {
  const dir = fixture();
  const { boundaries } = type({ boundaries: "unknown" }).assert(
    parseJsonc(readFileSync(resolve(".fallowrc.jsonc"), "utf8")),
  );
  writeFileSync(
    join(dir, ".fallowrc.jsonc"),
    JSON.stringify({
      ...config,
      entry: ["packages/config/src/index.ts"],
      boundaries,
    }),
  );
  const sources = {
    "packages/config/src/index.ts": 'import "./migration.ts";',
    "packages/config/src/migration.ts":
      'import { read } from "../../providers/src/index.ts"; read();',
    "packages/providers/src/index.ts": "export const read = () => 1;",
  };
  for (const [file, source] of Object.entries(sources)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), source);
  }
  const args = ["architecture", "--fail-on-issues", "--format", "json", "--quiet", "--no-cache"];
  const allowed = spawnSync(binary, args, { cwd: dir, env, encoding: "utf8" });

  expect(allowed.status).toBe(0);

  writeFileSync(
    join(dir, "packages/config/src/loader.ts"),
    sources["packages/config/src/migration.ts"],
  );
  writeFileSync(
    join(dir, "packages/config/src/index.ts"),
    'import "./migration.ts"; import "./loader.ts";',
  );
  const forbidden = spawnSync(binary, args, { cwd: dir, env, encoding: "utf8" });

  expect(forbidden.status).toBe(1);
  expect(
    type({ boundary_violations: "unknown[]" }).assert(JSON.parse(forbidden.stdout))
      .boundary_violations,
  ).toContainEqual(expect.objectContaining({ from_zone: "config", to_zone: "providers" }));
});

test.each([
  ["nested", false, true],
  ["combined", true, true],
  ["cyclomatic", true, false],
])(
  "the native policy keeps CRAP visible but rejects %s complexity even at grade A",
  (kind, cyclomaticExceeded, cognitiveExceeded) => {
    const dir = fixture();
    const flat = Array.from(
      { length: 8 },
      (_, index) => `if (value === ${index}) return ${index};`,
    );
    writeFileSync(
      join(dir, "index.ts"),
      `function flat(value: number) { ${flat.join("\n")} return -1; }\nflat(0);`,
    );
    const advisory = health(dir, false);

    expect(advisory.status).toBe(0);

    const initial = type({ findings: "unknown[]" }).assert(JSON.parse(advisory.stdout));

    expect(initial.findings).toContainEqual(
      expect.objectContaining({ name: "flat", exceeded: "crap", effective_severity: "warn" }),
    );
    expect(health(dir, true).status).toBe(0);

    let unsafe;
    if (kind === "nested") {
      unsafe =
        "if(value>0){if(value>1){if(value>2){if(value>3){if(value>4){if(value>5){return 1;}}}}}}";
    } else if (kind === "cyclomatic") {
      unsafe = `return ${Array.from({ length: 16 }, (_, index) => `value === ${index}`).join(" && ")};`;
    } else {
      unsafe = Array.from(
        { length: 16 },
        (_, index) => `if(value === ${index}) return ${index};`,
      ).join("\n");
    }
    writeFileSync(
      join(dir, "index.ts"),
      `function unsafe(value: number) {\n${unsafe}\nreturn -1;\n}\nunsafe(1);\n`,
    );
    const report = type({
      health_score: { grade: "string" },
      findings: type({ name: "string", cyclomatic: "number", cognitive: "number" }).array(),
    }).assert(JSON.parse(health(dir, false).stdout));

    expect(report.health_score.grade).toBe("A");

    const finding = report.findings.find((candidate) => candidate.name === "unsafe");

    expect(finding).toMatchObject({ effective_severity: "error" });
    expect(finding && finding.cyclomatic > 15).toBe(cyclomaticExceeded);
    expect(finding && finding.cognitive > 10).toBe(cognitiveExceeded);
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
  const report = type({
    health_score: { score: "number" },
    gate_outcomes: { "health-min-score": "unknown" },
  }).assert(JSON.parse(result.stdout));

  expect(report.health_score.score).toBeLessThan(85);
  expect(report.gate_outcomes["health-min-score"]).toMatchObject({
    status: "fail",
    enforced: true,
    threshold: 85,
  });
  expect(result.status).toBe(1);
});

test.each([
  ["complexity", 10, 12],
  ["max-depth", 3, 4],
  ["max-lines-per-function", 55, 60],
])(
  "the production-source Oxlint configuration enforces %s at its boundary",
  (rule, safeSize, unsafeSize) => {
    const dir = fixture();
    const sourceDir = join(dir, "packages/core/src");
    mkdirSync(sourceDir, { recursive: true });
    symlinkSync(resolve("node_modules"), join(dir, "node_modules"), "dir");
    writeFileSync(
      join(dir, "vite.config.ts"),
      `export { baseConfig as default } from ${JSON.stringify(resolve("vite.shared.ts"))};\n`,
    );
    const file = join(sourceDir, "probe.ts");
    const source = (size: number) => {
      let body;
      if (rule === "complexity") {
        body = Array.from(
          { length: size },
          (_, index) => `if (value === ${index}) return ${index};`,
        ).join("\n");
      } else if (rule === "max-depth") {
        body = `${"if (value > 0) {".repeat(size)}return value;${"}".repeat(size)}`;
      } else {
        body = [
          "let total = value;",
          ...Array.from({ length: size }, () => "total += value;"),
          "return total;",
        ].join("\n");
      }
      const fallback = rule === "max-lines-per-function" ? "" : "\nreturn -1;";
      return `/** Lint policy probe. */\nexport function probe(value: number): number {\n${body}${fallback}\n}\n`;
    };
    const lint = () =>
      spawnSync("vp", ["check", "--no-fmt", file], {
        cwd: dir,
        env,
        encoding: "utf8",
      });
    writeFileSync(file, source(safeSize));
    const safe = lint();

    expect(safe.status, `${safe.stdout}\n${safe.stderr}`).toBe(0);

    writeFileSync(file, source(unsafeSize));
    const unsafe = lint();

    expect(unsafe.status).toBe(1);
    expect(unsafe.stdout + unsafe.stderr).toContain(`eslint(${rule})`);
  },
  30_000,
);
