import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { env } from "node:process";
import { fileURLToPath } from "node:url";

import { getPackagesSync } from "@manypkg/get-packages";
import { type } from "arktype";
import type { CheckOutput } from "fallow/types";

import { candidateClosure } from "../../../scripts/package/smoke-consumer.mts";
import { CandidateManifest } from "../../../scripts/release/packed-manifest.mts";

/** Checkout whose candidates are under test. */
const root = fileURLToPath(new URL("../../../", import.meta.url));
/** Packages whose runtime closures must be installed. */
const names = ["@cssdoc/cli", "@cssdoc/eslint-plugin", "@cssdoc/stylelint-plugin"];
/** Fields used to identify a dependency finding. */
const Finding = type({ package_name: "string", path: "string" });
/** Validated subset of the pinned Fallow dead-code output. */
const Report = type({
  kind: "'dead-code'",
  unused_dependencies: Finding.array(),
  unused_dev_dependencies: Finding.array(),
  unused_files: type({ path: "string" }).array(),
  unlisted_dependencies: "unknown[]",
});
/** Fallow's typed finding fields consumed by this fixture. */
type Findings = Pick<CheckOutput, "kind"> & {
  unused_dependencies: Array<
    Pick<CheckOutput["unused_dependencies"][number], "package_name" | "path">
  >;
  unused_dev_dependencies: Array<
    Pick<CheckOutput["unused_dev_dependencies"][number], "package_name" | "path">
  >;
  unused_files: Array<Pick<CheckOutput["unused_files"][number], "path">>;
  unlisted_dependencies: unknown[];
};
/** CLI diagnostics used by the positive and negative controls. */
const CliOutput = type({ violations: type({ rule: "string" }).array() }).array();
/** Fallow's preflight result for an isolated project. */
const Doctor = type({ kind: "'doctor'", status: "'pass' | 'warn' | 'fail'" });
/** Built-in plugins detected for a consumer. */
const PluginList = type({ plugins: type({ name: "string" }).array() });
/** Plugin activation and seeded-path evidence. */
const PluginCheck = type({
  plugins: type({
    name: "string",
    active: "boolean",
    manifest_rules: type({
      matched: type({
        path: "string",
        seeded: type({ path: "string", path_exists: "boolean" }).array(),
      }).array(),
    }).array(),
  }).array(),
});
/** CSS whose inheritance depends on the fixture provider. */
const css = `/** @component child - Child.
 * @extends provider(ui)::component:base
 */ .child { color: red; }\n`;
/** CSS exported by the fixture provider package. */
const provider = "/** @component base - Provider base. */ .base { color: red; }\n";
/** Consumer configuration with a package-only provider reference. */
const config = {
  configVersion: 1,
  sources: ["input.css"],
  providers: [{ id: "ui", path: "@fixture/provider/model.css" }],
};
/** Config filenames supported by cssdoc. */
const patterns = ["**/cssdoc.json", "**/cssdoc.jsonc"];
/** Experimental descriptor; this isn't a recommended consumer configuration. */
const descriptor = {
  name: "cssdoc",
  detection: {
    type: "any",
    conditions: patterns.map((pattern) => ({ type: "fileExists", pattern })),
  },
  configPatterns: patterns,
  manifestEntries: patterns.map((manifests) => ({
    manifests,
    entries: [{ path: `\${providers[*].path}` }],
  })),
};

/** Run without a shell; report unexpected failures including stderr. */
function command(cwd: string, executable: string, args: string[], expected = [0]): string {
  const result = spawnSync(executable, args, {
    cwd,
    encoding: "utf8",
    timeout: 300_000,
    maxBuffer: 16 * 1024 * 1024,
    env: { ...env, NODE_PATH: "", NODE_OPTIONS: "" },
  });
  if (result.error) throw result.error;
  assert.ok(
    result.status !== null && expected.includes(result.status),
    `${executable} ${args.join(" ")} exited ${String(result.status)}: ${result.stderr}\n${result.stdout}`,
  );
  return result.stdout;
}

/** Write fixture data, keeping JSON and JSONC inputs explicit. */
function json(path: string, value: unknown): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

/** Verify all candidate dependencies resolve inside the isolated installation to the packed bytes. */
function verifyCandidates(
  consumer: string,
  candidates: Map<string, { path: string; version: string }>,
): void {
  const visited = new Set<string>();
  const visit = (name: string, from: NodeJS.Require): void => {
    const manifestPath = realpathSync(from.resolve(`${name}/package.json`));
    const path = relative(realpathSync(consumer), manifestPath);
    assert.ok(path !== ".." && !path.startsWith(`..${sep}`), `${name} escaped the installation`);
    if (visited.has(manifestPath)) return;
    visited.add(manifestPath);
    const actual = CandidateManifest.assert(JSON.parse(readFileSync(manifestPath, "utf8")));
    const expected = candidates.get(name);
    assert.ok(expected, `Unpacked dependency ${name}`);
    assert.equal(actual.version, expected.version);
    const source = readFileSync(join(expected.path, "dist/index.mjs"));
    const installed = readFileSync(join(dirname(manifestPath), "dist/index.mjs"));
    assert.equal(
      createHash("sha256").update(installed).digest("hex"),
      createHash("sha256").update(source).digest("hex"),
    );
    const next = createRequire(manifestPath);
    for (const dependency of Object.keys({
      ...actual.dependencies,
      ...actual.optionalDependencies,
    })) {
      if (dependency.startsWith("@cssdoc/")) visit(dependency, next);
    }
  };
  const from = createRequire(join(consumer, "package.json"));
  for (const name of names) visit(name, from);
  const model = realpathSync(from.resolve("@fixture/provider/model.css"));
  assert.ok(!relative(realpathSync(consumer), model).startsWith(`..${sep}`));
  assert.equal(readFileSync(model, "utf8"), provider);
}

/** Run the candidate CLI and assert an observable diagnostic or a clean result. */
function lint(consumer: string, file: string, expected?: string): void {
  const stdout = command(
    consumer,
    join(consumer, "node_modules/.bin/cssdoc"),
    ["lint", file, "--format", "json", "--max-warnings", "0"],
    [expected ? 1 : 0],
  );
  const violations = CliOutput.assert(JSON.parse(stdout)).flatMap((row) => row.violations);
  if (expected) {
    assert.ok(
      violations.some((item) => item.rule === expected),
      expected,
    );
  } else {
    assert.deepEqual(violations, []);
  }
}

/** Scan with or without the prototype, removing the auto-discovered plugin from baseline runs. */
function scan(
  consumer: string,
  prototype = false,
  production = false,
  fallow = join(consumer, "node_modules/.bin/fallow"),
): Findings {
  const plugin = join(consumer, "fallow-plugin-cssdoc.jsonc");
  if (prototype) json(plugin, descriptor);
  else rmSync(plugin, { force: true });
  json(
    join(consumer, ".fallowrc.json"),
    prototype ? { plugins: ["./fallow-plugin-cssdoc.jsonc"] } : {},
  );
  const stdout = command(
    consumer,
    fallow,
    [
      "dead-code",
      "--format",
      "json",
      "--quiet",
      "--no-cache",
      ...(production ? ["--production"] : []),
    ],
    [0, 1],
  );
  return Report.assert(JSON.parse(stdout));
}

/** Check one dependency's reported status without accepting unrelated findings as evidence. */
function hasDependency(report: Findings, name: string, path = "package.json"): boolean {
  return [...report.unused_dependencies, ...report.unused_dev_dependencies].some(
    (item) => item.package_name === name && item.path === path,
  );
}

/** Confirm plugin activation and the exact manifest-relative seed. */
function checkPlugin(consumer: string, expectedPath: string, exists: boolean): void {
  const stdout = command(consumer, join(consumer, "node_modules/.bin/fallow"), [
    "plugin-check",
    "--format",
    "json",
    "--quiet",
  ]);
  const plugin = PluginCheck.assert(JSON.parse(stdout)).plugins.find(
    (item) => item.name === "cssdoc",
  );
  assert.ok(plugin?.active);
  assert.ok(
    plugin.manifest_rules.every((rule) =>
      rule.matched.every((match) => !match.path.endsWith("cssdoc.backup.json")),
    ),
  );
  const seeds = plugin.manifest_rules.flatMap((rule) =>
    rule.matched.flatMap((match) => match.seeded),
  );
  assert.ok(seeds.some((seed) => seed.path === expectedPath && seed.path_exists === exists));
}

/** Build and pack the precise candidate closure into a temporary consumer. */
function prepare(directory: string): { consumer: string; version: string } {
  const workspaces = getPackagesSync(root).packages.map((pkg) => ({
    path: pkg.dir,
    manifest: CandidateManifest.assert(pkg.packageJson),
  }));
  const selected = candidateClosure(workspaces, names);
  command(root, "vp", ["run", ...names.flatMap((name) => ["--filter", `${name}...`]), "build"]);
  const archives = join(directory, "archives");
  const consumer = join(directory, "consumer");
  mkdirSync(archives);
  mkdirSync(consumer);
  const overrides: Record<string, string> = {};
  const candidates = new Map<string, { path: string; version: string }>();
  for (const workspace of workspaces.filter(({ manifest }) => selected.includes(manifest.name))) {
    const { name, version } = workspace.manifest;
    const archive = join(archives, `${name.slice(1).replace("/", "-")}-${version}.tgz`);
    command(workspace.path, "vp", ["pm", "pack", "--out", archive]);
    overrides[name] = `file:${archive}`;
    candidates.set(name, { path: workspace.path, version });
  }
  const version = candidates.get("@cssdoc/cli")?.version;
  assert.ok(version);
  for (const name of ["provider", "unused"]) {
    const path = join(directory, name);
    mkdirSync(path);
    json(join(path, "package.json"), {
      name: `@fixture/${name}`,
      version: "1.0.0",
      exports: { "./model.css": "./model.css" },
    });
    writeFileSync(join(path, "model.css"), provider);
    overrides[`@fixture/${name}`] = `file:${path}`;
  }
  const manifest = {
    name: "cssdoc-fallow-consumer",
    private: true,
    type: "module",
    scripts: { lint: "cssdoc lint input.css", "lint:unused": "fallow dead-code" },
    dependencies: {
      "@cssdoc/cli": version,
      "@fixture/provider": "1.0.0",
      "@fixture/unused": "1.0.0",
    },
    devDependencies: {
      fallow: "3.53.0",
      "vite-plus": "1.10.0",
      eslint: "10.16.0",
      "@eslint/css": "2.0.1",
      stylelint: "18.0.0",
      "@cssdoc/eslint-plugin": version,
      "@cssdoc/stylelint-plugin": version,
    },
  };
  json(join(consumer, "package.json"), manifest);
  json(join(consumer, "pnpm-workspace.yaml"), {
    packages: [],
    overrides,
    linkWorkspacePackages: false,
    preferWorkspacePackages: false,
  });
  command(consumer, "vp", ["install", "--ignore-scripts", "--no-frozen-lockfile"]);
  verifyCandidates(consumer, candidates);
  return { consumer, version };
}

/** Confirm the installed scanner can analyze the fixture. */
function preflight(consumer: string): void {
  const path = (name: string) => join(consumer, name);
  assert.equal(
    command(consumer, path("node_modules/.bin/fallow"), ["--version"]).split("\n")[0],
    "fallow 3.53.0",
  );
  const doctor = Doctor.assert(
    JSON.parse(
      command(consumer, path("node_modules/.bin/fallow"), [
        "doctor",
        "--format",
        "json",
        "--quiet",
      ]),
    ),
  );
  assert.notEqual(doctor.status, "fail");
  const plugins = PluginList.assert(
    JSON.parse(
      command(consumer, path("node_modules/.bin/fallow"), [
        "list",
        "--plugins",
        "--format",
        "json",
        "--quiet",
      ]),
    ),
  );
  assert.ok(plugins.plugins.some((item) => item.name === "pnpm"));
}

/** Exercise positive and negative consumer controls against both discovery modes. */
function exercise(consumer: string): void {
  const path = (name: string) => join(consumer, name);
  preflight(consumer);
  const original: unknown = JSON.parse(readFileSync(path("package.json"), "utf8"));
  const Manifest = type({
    "[string]": "unknown",
    scripts: "Record<string, string>",
  });
  const manifest = Manifest.assert(original);
  json(path("cssdoc.json"), config);
  json(path("cssdoc.backup.json"), {
    ...config,
    providers: [{ id: "unused", path: "@fixture/unused/model.css" }],
  });
  writeFileSync(
    path("input.css"),
    "/** @component child - Child. */ .child { color: red; } .child--missing { color: blue; }\n",
  );
  lint(consumer, "input.css", "undocumented-surface");
  writeFileSync(path("input.css"), css);
  lint(consumer, "input.css");
  command(consumer, "vp", ["run", "lint"]);
  for (const filename of ["cssdoc.json", "cssdoc.jsonc"]) {
    if (filename.endsWith("jsonc")) {
      unlinkSync(path("cssdoc.json"));
      writeFileSync(path(filename), `// JSONC consumer\n${JSON.stringify(config, null, 2)}\n`);
      lint(consumer, "input.css");
    }
    for (const enabled of [false, true]) {
      const report = scan(consumer, enabled);
      assert.ok(hasDependency(report, "@fixture/provider"));
      assert.ok(hasDependency(report, "@fixture/unused"));
      assert.ok(!hasDependency(report, "@cssdoc/cli"));
      assert.deepEqual(report.unlisted_dependencies, []);
      if (enabled) checkPlugin(consumer, "@fixture/provider/model.css", false);
    }
  }
  unlinkSync(path("cssdoc.jsonc"));
  json(path("cssdoc.json"), { ...config, providers: [] });
  lint(consumer, "input.css", "reference-not-found");
  assert.ok(hasDependency(scan(consumer), "@fixture/provider"));
  for (const enabled of [false, true]) {
    assert.ok(hasDependency(scan(consumer, enabled, true), "@cssdoc/cli"));
  }
  json(path("package.json"), { ...manifest, scripts: { "lint:unused": "fallow dead-code" } });
  for (const enabled of [false, true]) {
    assert.ok(hasDependency(scan(consumer, enabled), "@cssdoc/cli"));
  }
  json(path("fallow-plugin-cssdoc.jsonc"), { ...descriptor, toolingDependencies: ["@cssdoc/cli"] });
  const broad = Report.assert(
    JSON.parse(
      command(
        consumer,
        path("node_modules/.bin/fallow"),
        ["dead-code", "--format", "json", "--quiet", "--no-cache"],
        [0, 1],
      ),
    ),
  );
  assert.ok(!hasDependency(broad, "@cssdoc/cli"));
  json(path("cssdoc.json"), config);
  writeFileSync(
    path("vite.config.ts"),
    'import { defineConfig } from "vite-plus"; export default defineConfig({ run: { tasks: { "lint:css": { command: "cssdoc lint input.css --format json", cache: false } } } });\n',
  );
  command(consumer, "vp", ["run", "lint:css"]);
  for (const enabled of [false, true]) {
    assert.ok(!hasDependency(scan(consumer, enabled), "@cssdoc/cli"));
  }
  unlinkSync(path("vite.config.ts"));
  json(path("package.json"), manifest);
  exerciseLocalAndAdapters(consumer);
}

/** Check relative provider seeding and the existing linter adapters. */
function exerciseLocalAndAdapters(consumer: string): void {
  const path = (name: string) => join(consumer, name);
  mkdirSync(path("nested"));
  writeFileSync(path("nested/provider.css"), provider);
  writeFileSync(path("nested/input.css"), css);
  json(path("nested/cssdoc.json"), {
    ...config,
    providers: [{ id: "ui", path: "./provider.css" }],
  });
  lint(consumer, "nested/input.css");
  assert.ok(scan(consumer).unused_files.some((item) => item.path === "nested/provider.css"));
  assert.ok(!scan(consumer, true).unused_files.some((item) => item.path === "nested/provider.css"));
  checkPlugin(consumer, "nested/provider.css", true);
  json(path("nested/cssdoc.json"), { ...config, providers: [] });
  assert.ok(scan(consumer, true).unused_files.some((item) => item.path === "nested/provider.css"));
  rmSync(path("nested"), { recursive: true });

  for (const enabled of [false, true]) {
    assert.ok(hasDependency(scan(consumer, enabled), "@cssdoc/eslint-plugin"));
    assert.ok(hasDependency(scan(consumer, enabled), "@cssdoc/stylelint-plugin"));
  }
  writeFileSync(
    path("eslint.config.mjs"),
    'import cssdoc from "@cssdoc/eslint-plugin"; export default [...cssdoc.configs.recommended];\n',
  );
  command(consumer, path("node_modules/.bin/eslint"), ["input.css"]);
  for (const enabled of [false, true]) {
    assert.ok(!hasDependency(scan(consumer, enabled), "@cssdoc/eslint-plugin"));
  }
  unlinkSync(path("eslint.config.mjs"));
  writeFileSync(
    path("stylelint.config.mjs"),
    'export default { plugins: ["@cssdoc/stylelint-plugin"], rules: { "cssdoc/valid-doc-comments": true } };\n',
  );
  command(consumer, path("node_modules/.bin/stylelint"), ["input.css"]);
  for (const enabled of [false, true]) {
    const report = scan(consumer, enabled);
    assert.ok(!hasDependency(report, "@cssdoc/stylelint-plugin"));
    assert.ok(hasDependency(report, "@cssdoc/eslint-plugin"));
  }
}

/** Ensure one workspace's real import never credits a sibling's unused dependency. */
function exerciseWorkspaces(directory: string, consumer: string): void {
  const workspace = join(directory, "workspaces");
  const a = join(workspace, "apps/a");
  const b = join(workspace, "apps/b");
  mkdirSync(a, { recursive: true });
  mkdirSync(b, { recursive: true });
  json(join(workspace, "package.json"), { name: "fixture-workspaces", private: true });
  json(join(workspace, "pnpm-workspace.yaml"), {
    packages: ["apps/*"],
    overrides: {
      "@fixture/provider": `file:${join(directory, "provider")}`,
      "@fixture/unused": `file:${join(directory, "unused")}`,
    },
  });
  const dependencies = { "@fixture/provider": "1.0.0", "@fixture/unused": "1.0.0" };
  json(join(a, "package.json"), { name: "fixture-a", private: true, dependencies });
  json(join(b, "package.json"), { name: "fixture-b", private: true, dependencies });
  json(join(a, "cssdoc.json"), config);
  writeFileSync(join(a, "input.css"), css);
  writeFileSync(join(b, "input.css"), "/** @component other - Other. */ .other { color: red; }\n");
  command(workspace, "vp", ["install", "--ignore-scripts", "--no-frozen-lockfile"]);
  const output = command(a, join(consumer, "node_modules/.bin/cssdoc"), [
    "lint",
    "input.css",
    "--format",
    "json",
    "--max-warnings",
    "0",
  ]);
  assert.deepEqual(
    CliOutput.assert(JSON.parse(output)).flatMap((row) => row.violations),
    [],
  );
  const fallow = join(consumer, "node_modules/.bin/fallow");
  const doctor = Doctor.assert(
    JSON.parse(command(workspace, fallow, ["doctor", "--format", "json", "--quiet"])),
  );
  assert.notEqual(doctor.status, "fail");
  for (const enabled of [false, true]) {
    const report = scan(workspace, enabled, false, fallow);
    for (const owner of ["apps/a/package.json", "apps/b/package.json"]) {
      assert.ok(hasDependency(report, "@fixture/provider", owner));
      assert.ok(hasDependency(report, "@fixture/unused", owner));
    }
  }
  json(join(a, "package.json"), {
    name: "fixture-a",
    private: true,
    main: "index.mjs",
    dependencies,
  });
  writeFileSync(join(a, "index.mjs"), 'import "@fixture/provider/model.css";\n');
  for (const enabled of [false, true]) {
    const report = scan(workspace, enabled, false, fallow);
    assert.ok(!hasDependency(report, "@fixture/provider", "apps/a/package.json"));
    assert.ok(hasDependency(report, "@fixture/provider", "apps/b/package.json"));
    assert.ok(hasDependency(report, "@fixture/unused", "apps/a/package.json"));
    assert.ok(hasDependency(report, "@fixture/unused", "apps/b/package.json"));
  }
}

/** Run an isolated, installed consumer against the current candidate and pinned Fallow. */
export function fallowConsumer(): void {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-fallow-consumer-"));
  try {
    const { consumer, version } = prepare(directory);
    exercise(consumer);
    exerciseWorkspaces(directory, consumer);
    console.log(`Fallow 3.53.0 consumer matrix passed against @cssdoc ${version}.`);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) fallowConsumer();
