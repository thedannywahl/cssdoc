import { spawnSync } from "node:child_process";
import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import e18e from "@e18e/eslint-plugin";
import jsonPlugin from "@eslint/json";
import { ESLint } from "eslint";
import { type ParseError, parse as parseJsonc } from "jsonc-parser";
import { afterAll, expect, test, vi } from "vite-plus/test";

import docsConfig from "../../../docs/vite.config.ts";
import htmlConfig from "../../../emitters/html/vite.config.ts";
import stylelintConfig from "../../../plugins/stylelint/vite.config.ts";
import typedocConfig from "../../../plugins/typedoc/vite.config.ts";
import rootCoverageConfig from "../../../scripts/coverage/vitest.root-coverage.config.ts";
import vscodeConfig from "../../../servers/vscode/vite.config.ts";
import codemirrorConfig from "../../../syntaxes/cssdoc/codemirror/vite.config.ts";
import grammarConfig from "../../../syntaxes/cssdoc/tmlanguage/vite.config.ts";
import grammarkdownConfig from "../../../syntaxes/grammarkdown/tmlanguage/vite.config.ts";
import benchmarkConfig from "../../../vite.bench.config.ts";
import rootConfig from "../../../vite.config.ts";
import coverageConfig from "../../../vite.coverage.config.ts";
import { baseConfig } from "../../../vite.shared.ts";
import cliConfig from "../../cli/vite.config.ts";
import coreConfig from "../../core/vite.config.ts";
import indexConfig from "../../index/vite.config.ts";
import providersConfig from "../../providers/vite.config.ts";
import regexConfig from "../../regex/vite.config.ts";
import rulesConfig from "../../rules/vite.config.ts";
import configConfig from "../vite.config.ts";
import { createRootFixture, isObject, parseLintOutput } from "./toolchain-fixture.ts";

vi.setConfig({ testTimeout: 30_000 });

afterAll(() => vi.resetConfig());

test("root config coverage measures both files from outside the nested project", () => {
  expect(rootCoverageConfig.root).toBe(fileURLToPath(new URL("..", import.meta.url)));
  expect(rootCoverageConfig.test?.coverage?.allowExternal).toBe(true);
  expect(rootCoverageConfig.test?.coverage?.include).toContain(
    "../../vite.{config,coverage.config}.ts",
  );
});

test("coverage resolves workspace JavaScript exports to source without rewriting package metadata", () => {
  const aliases = coverageConfig.resolve?.alias;
  if (!Array.isArray(aliases)) throw new TypeError("Missing coverage source aliases");
  const entries: readonly unknown[] = aliases;
  const sourceFor = (name: string): string | undefined => {
    const alias = entries.find(
      (entry) => isObject(entry) && entry.find instanceof RegExp && entry.find.test(name),
    );
    return isObject(alias) && typeof alias.replacement === "string" ? alias.replacement : undefined;
  };

  const root = fileURLToPath(new URL("../../../", import.meta.url));

  expect(sourceFor("@cssdoc/index")).toBe(join(root, "packages/index/src/index.ts"));
  expect(sourceFor("@cssdoc/core/lite")).toBe(join(root, "packages/core/src/lite.ts"));
  expect(sourceFor("@cssdoc/index/package.json")).toBeUndefined();
  expect(sourceFor("@cssdoc/core/lite-extra")).toBeUndefined();
});

test.each([
  [null, "Invalid package manifest"],
  [{ name: "@probe", exports: [] }, "Invalid exports"],
  [{ name: "@probe", exports: { ".": 1 } }, "Unsupported export"],
  [{ name: "@probe", exports: { ".": "./dist/index.js" } }, "Unsupported export"],
  [{ name: "@probe", exports: { ".": "./dist/missing.mjs" } }, "Missing source"],
])("coverage rejects invalid package manifests", async (manifest, message) => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const fs = await importOriginal();
    return {
      ...fs,
      globSync: new Proxy(fs.globSync, { apply: () => ["packages/probe/package.json"] }),
      readFileSync: new Proxy(fs.readFileSync, {
        apply: (target, _thisArg, args: Parameters<typeof fs.readFileSync>) =>
          String(args[0]).endsWith(join("packages", "probe", "package.json"))
            ? JSON.stringify(manifest)
            : target(...args),
      }),
      existsSync: () => false,
    };
  });
  try {
    await expect(import("../../../vite.coverage.config.ts")).rejects.toThrow(message);
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("published packages declare the root Node.js requirement", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const rootManifest: unknown = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  if (!isObject(rootManifest) || !isObject(rootManifest.engines)) {
    throw new TypeError("Root package needs engines");
  }
  const manifests = globSync(
    [
      "packages/*/package.json",
      "emitters/*/package.json",
      "generators/*/package.json",
      "plugins/*/package.json",
      "syntaxes/*/*/package.json",
      "servers/*/package.json",
    ],
    { cwd: root },
  );
  for (const path of manifests) {
    const manifest: unknown = JSON.parse(readFileSync(join(root, path), "utf8"));
    if (!isObject(manifest)) throw new TypeError(`Invalid package manifest: ${path}`);
    if (manifest.private === true) continue;

    expect([path, manifest.engines]).toEqual([path, { node: rootManifest.engines.node }]);
  }
});

test("root lint fixtures use a gitignored temporary directory", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "ignore-check-");
  try {
    const result = spawnSync("git", ["check-ignore", "--no-index", directory], {
      cwd: root,
      encoding: "utf8",
    });

    expect(result.status).toBe(0);
    expect(dirname(directory)).toBe(join(root, ".test-tmp"));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Git checks out generated schemas and migration fixtures with LF on Windows", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "checkout-eol-");
  const output = join(directory, "checkout");
  const git = (...args: string[]) => {
    const result = spawnSync("git", ["-c", "core.autocrlf=true", ...args], {
      cwd: directory,
      encoding: "utf8",
    });
    if (result.status !== 0) throw new Error(result.stderr);
  };
  try {
    writeFileSync(join(directory, ".gitattributes"), readFileSync(join(root, ".gitattributes")));
    for (const file of ["schema.json", "migration.css", "snapshot.snap"]) {
      writeFileSync(join(directory, file), "first\nsecond\n");
    }
    mkdirSync(output);
    git("init", "-q");
    git("add", ".gitattributes", "schema.json", "migration.css", "snapshot.snap");
    git("checkout-index", "--all", "--prefix=checkout/");
    for (const file of ["schema.json", "migration.css", "snapshot.snap"]) {
      expect(readFileSync(join(output, file), "utf8")).toBe("first\nsecond\n");
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

interface MarkdownlintSdk {
  lint: (options: {
    strings: Record<string, string>;
    config: Record<string, unknown>;
  }) => Promise<unknown>;
}

function isMarkdownlintSdk(value: unknown): value is MarkdownlintSdk {
  return isObject(value) && typeof value.lint === "function";
}

function getStagedCommands(): string[] {
  const stagedConfig: unknown = rootConfig.staged;
  if (!isObject(stagedConfig)) throw new TypeError("Missing staged configuration");
  const commands: unknown = stagedConfig["*"];
  if (!Array.isArray(commands) || !commands.every((value: unknown) => typeof value === "string")) {
    throw new TypeError("Missing staged checks");
  }
  return commands;
}

function getMarkdownlintRules(docs: string): Record<string, unknown> {
  const errors: ParseError[] = [];
  const cli: unknown = parseJsonc(
    readFileSync(join(docs, ".markdownlint-cli2.jsonc"), "utf8"),
    errors,
  );
  if (errors.length > 0 || !isObject(cli) || !isObject(cli.config)) {
    throw new Error("Missing or malformed markdownlint configuration");
  }
  return cli.config;
}

test("every installed e18e rule has an explicit evaluated disposition", () => {
  const rules = baseConfig.lint?.rules;
  const installed = e18e.rules;
  if (!rules || !installed) throw new Error("Missing base or e18e lint rules");

  expect(
    Object.keys(rules)
      .filter((name) => name.startsWith("e18e/"))
      .map((name) => name.slice("e18e/".length))
      .sort(),
  ).toEqual(Object.keys(installed).sort());
});

function createE18eFixtures(directory: string): string[] {
  const positive = join(directory, "positive.mjs");
  const safe = join(directory, "safe.mjs");
  const isolated = join(directory, "isolated.test.mjs");
  writeFileSync(
    positive,
    [
      'import pad from "left-pad";',
      "export const padded = (value) => pad(value, 3);",
      "export const match = (value) => /^value/u.test(value);",
      "export const alias = (values) => values.reduce((result, value) => {",
      "  const previous = result;",
      "  return [...previous, value];",
      "}, []);",
      "export const nested = (values) => values.reduce(",
      "  ({ list }, value) => ({ list: [...list, value] }), { list: [] });",
      "export const loop = (values) => {",
      "  let result = [];",
      "  for (const value of values) result = [...result, value];",
      "  return result;",
      "};",
    ].join("\n"),
  );
  writeFileSync(
    safe,
    [
      'import { Linter } from "eslint";',
      "export const linter = () => new Linter();",
      "const pattern = /^value/u;",
      "export const match = (value) => pattern.test(value);",
      'export const fresh = (value) => new RegExp("value", "g").exec(value);',
      "export const removed = (values) => [...values].splice(0, 1);",
      "export const sparse = (values) => values.slice().sort();",
      "export const getter = (value) => Array.from({ length: 3 }, () => value.count);",
      "export const snapshot = (values, mapper) => [...values].map(mapper);",
      "export const found = (values) => !values.find((value) => value === undefined);",
      "export const key = (map, key) => {",
      "  const value = map.get(key) ?? [];",
      "  map.set(key, value);",
      "  return value;",
      "};",
    ].join("\n"),
  );
  writeFileSync(isolated, "export const match = (value) => /^value/u.test(value);");
  return [positive, safe, isolated];
}

function runE18eLint(root: string, cwd: string, files: string[]) {
  const result = spawnSync(
    "vp",
    ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", ...files],
    { cwd, encoding: "utf8" },
  );
  return { ...result, diagnostics: parseLintOutput(result.stdout).diagnostics };
}

test("e18e checks add root/package coverage while preserving semantic exceptions", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "e18e-check-");
  try {
    const files = createE18eFixtures(directory);
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const { status, stdout, stderr, diagnostics } = runE18eLint(root, cwd, files);

      expect([0, 1], `${stdout}\n${stderr}`).toContain(status);

      const additions = diagnostics.filter(({ code }) => code.startsWith("e18e("));

      expect(
        additions
          .toSorted((a, b) => a.code.localeCompare(b.code))
          .map(({ code, filename }) => [code, filename.endsWith("/positive.mjs")]),
      ).toEqual([
        ["e18e(ban-dependencies)", true],
        ["e18e(no-spread-in-reduce)", true],
        ["e18e(no-spread-in-reduce)", true],
        ["e18e(prefer-static-regex)", true],
      ]);
      expect(diagnostics).toContainEqual(
        expect.objectContaining({ code: "oxc(no-accumulating-spread)" }),
      );
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("every installed JSON rule has an explicit evaluated disposition", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const config: unknown = await new ESLint({ cwd: root }).calculateConfigForFile(
    join(root, "package.json"),
  );
  if (!isObject(config) || !isObject(config.rules)) throw new Error("Missing JSON lint rules");

  expect(
    Object.keys(config.rules)
      .filter((name) => name.startsWith("json/"))
      .map((name) => name.slice("json/".length))
      .sort(),
  ).toEqual(Object.keys(jsonPlugin.rules).sort());
});

test("JSON lint preserves dialects and detects duplicate keys and unsafe interchange values", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const eslint = new ESLint({ cwd: root });
  const invalid = [
    [String.raw`{"nested":{"target":1,"tar\u0067et":2}}`, "json/no-duplicate-keys"],
    ["9007199254740993", "json/no-unsafe-values"],
    ["-9007199254740993", "json/no-unsafe-values"],
    ["1e400", "json/no-unsafe-values"],
    ["1e-400", "json/no-unsafe-values"],
    ["5e-324", "json/no-unsafe-values"],
    [String.raw`{"value":"\ud800"}`, "json/no-unsafe-values"],
    [String.raw`{"\udc00":1}`, "json/no-unsafe-values"],
  ];
  await Promise.all(
    ["lint-probe.json", "docs/lint-probe.json"].flatMap((file) =>
      invalid.map(async ([text, ruleId]) => {
        const [result] = await eslint.lintText(text, { filePath: join(root, file) });

        expect(
          result?.messages.map((message) => [message.ruleId, message.severity]),
          `Unsafe JSON: ${file}`,
        ).toEqual([[ruleId, 2]]);
      }),
    ),
  );
  await Promise.all(
    [
      String.raw`{"nested":[{"key":1},{"key":2}],"big":"9007199254740993"}`,
      String.raw`{"":null,"cafe\u0301":1,"z":2,"a":3}`,
      String.raw`[9007199254740991,-9007199254740991,0.1,-0,0e-400,"\ud83d\udd25"]`,
      "42",
    ].map(async (text) => {
      const [result] = await eslint.lintText(text, { filePath: join(root, "lint-probe.json") });

      expect(result?.messages).toEqual([]);
    }),
  );
  const jsonc = '{\n// A supported config comment.\n"value": 1,\n}';
  await Promise.all(
    [
      "lint-probe.jsonc",
      ".vscode/settings.json",
      "servers/vscode/.vscode/tasks.json",
      "tsconfig.base.json",
      "docs/tsconfig.typedoc.json",
      "docs/.markdownlint-cli2.jsonc",
      "packages/config/tests/fixtures/cssdoc.json",
      "packages/config/tests/fixtures/base.cssdoc.json",
      "examples/tabs-rscss/cssdoc.json",
    ].map(async (file) => {
      const [result] = await eslint.lintText(jsonc, { filePath: join(root, file) });

      expect(result?.messages, `JSONC dialect: ${file}`).toEqual([]);

      const [duplicate] = await eslint.lintText('{"key":1,"key":2,}', {
        filePath: join(root, file),
      });

      expect(
        duplicate?.messages.map((message) => message.ruleId),
        `JSONC duplicate: ${file}`,
      ).toEqual(["json/no-duplicate-keys"]);
    }),
  );
  await Promise.all(
    [
      ["package.json", jsonc],
      ["docs/package.json", jsonc],
      ["lint-probe.json", '{"value":1,}'],
      ["lint-probe.jsonc", "{value:1}"],
    ].map(async ([file, text]) => {
      const [result] = await eslint.lintText(text, { filePath: join(root, file) });

      expect(result?.fatalErrorCount, `Invalid syntax: ${file}`).toBe(1);
    }),
  );
});

test("JSON lint ignores transient workspace fixtures but retains committed fixtures", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const eslint = new ESLint({ cwd: root });

  await expect(
    eslint.isPathIgnored(join(root, "scripts/editor/update-zed-registry.mts")),
  ).resolves.toBe(true);
  await expect(
    eslint.isPathIgnored(join(root, "servers/zed/target/.rustc_info.json")),
  ).resolves.toBe(true);
  await expect(
    eslint.isPathIgnored(join(root, ".coverage-reports/.tmp/coverage.json")),
  ).resolves.toBe(true);
  await expect(eslint.isPathIgnored(join(root, ".test-tmp/fixture/data.json"))).resolves.toBe(true);
  await expect(
    eslint.isPathIgnored(
      join(root, "packages/config/tests/.declaration-check-probe/tsconfig.json"),
    ),
  ).resolves.toBe(true);
  await expect(
    eslint.isPathIgnored(join(root, "packages/config/tests/model-shape-probe/tsconfig.json")),
  ).resolves.toBe(true);
  await expect(eslint.isPathIgnored(join(root, "docs/.vue-check-probe/data.json"))).resolves.toBe(
    true,
  );
  await expect(
    eslint.isPathIgnored(join(root, "packages/config/tests/fixtures/cssdoc.json")),
  ).resolves.toBe(false);
});

test("JSON task and staged gate fail on unsafe data without linting JavaScript", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "json-lint-check-"));
  const ignored = createRootFixture(root, "json-ignored-check-");
  try {
    const file = join(directory, "unsafe.json");
    const javascript = join(directory, "ignored.mjs");
    writeFileSync(file, '{"key":1,"key":2,"limit":9007199254740993}');
    writeFileSync(javascript, "not JavaScript!");
    writeFileSync(join(ignored, "unsafe.json"), '{"key":1,"key":2}');
    const failed = spawnSync("vp", ["run", "lint:json"], { cwd: root, encoding: "utf8" });

    expect(failed.status, `${failed.stdout}\n${failed.stderr}`).toBe(1);
    expect(failed.stdout).toContain("json/no-duplicate-keys");
    expect(failed.stdout).toContain("json/no-unsafe-values");

    const commands = getStagedCommands();
    const command = commands[0];
    if (!command?.startsWith("vp exec eslint ")) {
      throw new Error("Missing JSON lint gate before staged formatting");
    }
    const [executable, ...args] = command.split(" ");
    if (!executable) throw new Error("Missing staged JSON lint executable");
    const staged = spawnSync(executable, [...args, file, javascript], {
      cwd: root,
      encoding: "utf8",
    });

    expect(staged.status, `${staged.stdout}\n${staged.stderr}`).toBe(1);
    expect(staged.stdout).toContain("json/no-duplicate-keys");
    expect(staged.stdout).toContain("json/no-unsafe-values");

    writeFileSync(file, '{"key":1,"limit":"9007199254740993"}');
    const passed = spawnSync("vp", ["run", "lint:json"], { cwd: root, encoding: "utf8" });

    expect(passed.status, `${passed.stdout}\n${passed.stderr}`).toBe(0);

    const accepted = spawnSync(executable, [...args, file, javascript], {
      cwd: root,
      encoding: "utf8",
    });

    expect(accepted.status, `${accepted.stdout}\n${accepted.stderr}`).toBe(0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
    rmSync(ignored, { recursive: true, force: true });
  }
}, 120_000);

test("every installed docs Markdown rule has an explicit evaluated disposition", async () => {
  const docs = fileURLToPath(new URL("../../../docs/", import.meta.url));
  const require = createRequire(join(docs, "package.json"));
  const plugin: unknown = await import(require.resolve("@eslint/markdown"));
  if (!isObject(plugin) || !isObject(plugin.default) || !isObject(plugin.default.rules)) {
    throw new Error("Missing Markdown plugin rule metadata");
  }
  const config: unknown = await new ESLint({
    cwd: docs,
    overrideConfigFile: "eslint.config.mjs",
  }).calculateConfigForFile(join(docs, "next/guide/config.md"));
  if (!isObject(config) || !isObject(config.rules)) throw new Error("Missing Markdown lint rules");

  expect(
    Object.keys(config.rules)
      .filter((name) => name.startsWith("markdown/"))
      .map((name) => name.slice("markdown/".length))
      .sort(),
  ).toEqual(Object.keys(plugin.default.rules).sort());

  const schema: unknown = JSON.parse(
    readFileSync(
      join(dirname(require.resolve("markdownlint-cli2")), "schema/markdownlint-config-schema.json"),
      "utf8",
    ),
  );
  const rules = getMarkdownlintRules(docs);
  if (!isObject(schema) || !isObject(schema.properties)) {
    throw new Error("Missing markdownlint rule schema");
  }

  expect(
    Object.keys(rules)
      .filter((name) => name.startsWith("MD"))
      .sort(),
  ).toEqual(
    Object.keys(schema.properties)
      .filter((name) => name.startsWith("MD"))
      .sort(),
  );
});

test("docs Markdown lint preserves VitePress syntax and validates static content", async () => {
  const docs = fileURLToPath(new URL("../../../docs/", import.meta.url));
  const eslint = new ESLint({ cwd: docs, overrideConfigFile: "eslint.config.mjs" });
  const filePath = join(docs, "next/guide/write/authoring.md");
  const valid = [
    "---",
    "title: Guide",
    "---",
    '# Guide <Badge text="beta" />',
    "",
    "::: tip",
    "A custom container.",
    ":::",
    "",
    "<LiveExample />",
    "",
    "```ts {1}",
    "export const value = 1;",
    "```",
    "",
    "## Usage",
    "",
    "[Usage](#usage)",
    "",
    "| Name | Value |",
    "| --- | --- |",
    "| a | b |",
  ].join("\n");
  const [result] = await eslint.lintText(valid, { filePath });

  expect(result?.messages).toEqual([]);

  const invalid: Array<[string, string, number]> = [
    ["[missing][undefined]", "markdown/no-missing-label-refs", 2],
    ["# Guide\n\n[broken](#missing)", "markdown/no-missing-link-fragments", 2],
    ["![alt]()", "markdown/no-empty-images", 2],
    ["```\ntext\n```", "markdown/fenced-code-language", 1],
    ["| a | b |\n| --- | --- |\n| c | d | e |", "markdown/table-column-count", 2],
  ];
  await Promise.all(
    invalid.map(async ([text, ruleId, severity]) => {
      const [diagnostic] = await eslint.lintText(text, { filePath });

      expect(diagnostic?.messages.map((message) => [message.ruleId, message.severity])).toEqual([
        [ruleId, severity],
      ]);
    }),
  );
  await Promise.all(
    ["next/reference/specification/grammar.md", "next/reference/project/lint.md"].map(
      async (file) => {
        const [dynamic] = await eslint.lintText("[generated](#runtime-anchor)", {
          filePath: join(docs, file),
        });

        expect(dynamic?.messages).toEqual([]);
      },
    ),
  );

  await expect(
    eslint.isPathIgnored(join(docs, "next/api/packages/classes/Generated.md")),
  ).resolves.toBe(true);
  await expect(eslint.isPathIgnored(join(docs, "current/guide/config.md"))).resolves.toBe(true);
  await expect(eslint.isPathIgnored(join(docs, "archive/0.20/guide/config.md"))).resolves.toBe(
    true,
  );
  await expect(eslint.isPathIgnored(join(docs, "scripts/copy-schema.mts"))).resolves.toBe(true);

  const root = dirname(docs);
  const fromRoot = new ESLint({
    cwd: root,
    overrideConfigFile: join(docs, "eslint.config.mjs"),
  });

  await expect(fromRoot.isPathIgnored(join(root, "README.md"))).resolves.toBe(true);

  const [rootResult] = await fromRoot.lintText("[missing][undefined]", { filePath });

  expect(rootResult?.messages.map((message) => message.ruleId)).toEqual([
    "markdown/no-missing-label-refs",
  ]);
});

test("docs Markdown lint ignores frozen sources from the workspace root", async () => {
  const docs = fileURLToPath(new URL("../../../docs/", import.meta.url));
  const fromRoot = new ESLint({
    cwd: dirname(docs),
    overrideConfigFile: join(docs, "eslint.config.mjs"),
  });
  await Promise.all(
    [
      "current/guide/config.md",
      "archive/0.20/guide/config.md",
      "releases/0.20.1/docs/guide/config.md",
      "next/api/packages/classes/Generated.md",
    ].map(async (file) => {
      await expect(fromRoot.isPathIgnored(join(docs, file))).resolves.toBe(true);
    }),
  );
});

test("supplemental Markdown checks catch formatter-surviving gaps without banning valid syntax", async () => {
  const docs = fileURLToPath(new URL("../../../docs/", import.meta.url));
  const root = dirname(docs);
  const require = createRequire(join(docs, "package.json"));
  const sdk: unknown = await import(require.resolve("markdownlint-cli2/markdownlint/promise"));
  if (!isMarkdownlintSdk(sdk)) {
    throw new Error("Missing markdownlint SDK");
  }
  const rules = getMarkdownlintRules(docs);
  const { lint } = sdk;
  const cases: Array<[string, string]> = [
    ["MD038", "Use ` padded`."],
    ["MD039", "[ padded ](url)"],
    [
      "MD041",
      "---\ntitle: Browser title\n---\n<script setup>\nconst x = 1;\n</script>\n\n## Heading",
    ],
    ["MD046", "```text\nfenced\n```\n\n    indented"],
  ];
  const directory = mkdtempSync(join(docs, ".markdown-coverage-check-"));
  try {
    for (const [rule, text] of cases) writeFileSync(join(directory, `${rule}.md`), text);
    const formatted = spawnSync("vp", ["fmt", directory], { cwd: root, encoding: "utf8" });

    expect(formatted.status, `${formatted.stdout}\n${formatted.stderr}`).toBe(0);

    await Promise.all(
      cases.map(async ([rule]) => {
        const result: unknown = await lint({
          strings: { probe: readFileSync(join(directory, `${rule}.md`), "utf8") },
          config: rules,
        });
        if (!isObject(result) || !Array.isArray(result.probe)) {
          throw new Error("Missing supplemental Markdown diagnostics");
        }
        const names = result.probe.map((error: unknown) => {
          if (
            !isObject(error) ||
            !Array.isArray(error.ruleNames) ||
            typeof error.ruleNames[0] !== "string" ||
            error.severity !== "warning"
          ) {
            throw new Error("Malformed or non-advisory supplemental Markdown diagnostic");
          }
          return error.ruleNames[0];
        });

        expect([...new Set(names)], `Formatter-surviving ${rule}`).toEqual([rule]);
      }),
    );
    await Promise.all(
      [
        "Heading\n===\n\nSubheading\n---\n\n### Details",
        "- first list\n\n* separate list",
        "***\n\n---",
        "Use ``literal `backticks` ``.",
        "[Descriptive](url)",
        "---\ntitle: Browser title\n---\n<script setup>\nconst x = 1;\n</script>\n\n# Heading",
        "---\nlayout: home\n---",
        "    indented",
        "```ts {1}\nconst x = 1;\n```",
      ].map(async (text) => {
        const result: unknown = await lint({ strings: { valid: text }, config: rules });
        if (!isObject(result)) throw new Error("Missing supplemental Markdown results");

        expect(result.valid, `Valid Markdown: ${text}`).toEqual([]);
      }),
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("docs Markdown task reports syntax errors and supplemental Markdown warnings", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const docs = join(root, "docs");
  const directory = mkdtempSync(join(docs, ".markdown-lint-check-"));
  try {
    const file = join(directory, "example.md");
    writeFileSync(file, "[missing][undefined]\n");
    const failed = spawnSync("vp", ["run", "docs:lint"], { cwd: root, encoding: "utf8" });

    expect(failed.status, `${failed.stdout}\n${failed.stderr}`).toBe(1);
    expect(failed.stdout).toContain("markdown/no-missing-label-refs");

    const command = getStagedCommands()[0];
    if (!command?.startsWith("vp exec eslint --config docs/eslint.config.mjs ")) {
      throw new Error("Missing Markdown lint gate before staged formatting");
    }
    const [executable, ...args] = command.split(" ");
    if (!executable) throw new Error("Missing staged Markdown lint executable");
    const staged = spawnSync(executable, [...args, file, join(root, "README.md")], {
      cwd: root,
      encoding: "utf8",
    });

    expect(staged.status, `${staged.stdout}\n${staged.stderr}`).toBe(1);
    expect(staged.stdout).toContain("markdown/no-missing-label-refs");

    writeFileSync(file, "[here](https://example.com)\n\nUse ` padded`.\n");
    const advisory = spawnSync("vp", ["run", "docs:lint"], { cwd: root, encoding: "utf8" });

    expect(advisory.status, `${advisory.stdout}\n${advisory.stderr}`).toBe(0);
    expect(`${advisory.stdout}\n${advisory.stderr}`).toContain("MD059");
    expect(`${advisory.stdout}\n${advisory.stderr}`).toContain("MD038");

    writeFileSync(file, "[Documentation](https://example.com)\n");
    const passed = spawnSync("vp", ["run", "docs:lint"], { cwd: root, encoding: "utf8" });

    expect(passed.status, `${passed.stdout}\n${passed.stderr}`).toBe(0);
    expect(`${passed.stdout}\n${passed.stderr}`).not.toContain("MD059");
    expect(`${passed.stdout}\n${passed.stderr}`).not.toContain("MD038");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the TypeScript catalog matches the compiler revision targeted by Vite+'s tsrs", () => {
  const require = createRequire(import.meta.url);
  const viteRequire = createRequire(require.resolve("vite-plus/package.json"));
  const typescript: unknown = require("typescript/package.json");
  const tsrs: unknown = viteRequire("tsrs/package.json");
  if (
    !isObject(typescript) ||
    typeof typescript.version !== "string" ||
    typeof typescript.gitHead !== "string" ||
    !isObject(tsrs) ||
    !isObject(tsrs.tsrs) ||
    typeof tsrs.tsrs.typescriptVersion !== "string" ||
    typeof tsrs.tsrs.typescriptCommit !== "string"
  ) {
    throw new Error("Unexpected TypeScript or tsrs package metadata");
  }

  expect(typescript.version).toBe(tsrs.tsrs.typescriptVersion);
  expect(typescript.gitHead).toBe(tsrs.tsrs.typescriptCommit);
});

test("merged Vite configs retain package-specific pack settings and tasks", () => {
  expect(htmlConfig).toMatchObject({
    pack: { deps: { resolveDepSubpath: true }, dts: true, exports: true },
    run: {
      tasks: {
        build: "vp pack",
        dev: { command: "vp pack --watch", cache: false },
        test: "vp test",
        check: "vp check",
        "type-check": "tsc --noEmit",
        publint: "publint",
        attw: "node ../../scripts/package/check-package-types.mts",
      },
    },
  });
  expect(cliConfig).toMatchObject({
    lint: { options: { typeAware: true, typeCheck: true } },
    pack: {
      deps: { resolveDepSubpath: true },
      dts: true,
      entry: ["src/index.ts", "src/cli.ts"],
      exports: false,
    },
    run: { tasks: { build: "vp pack", "type-check": "tsc --noEmit" } },
  });
  expect(grammarConfig).toMatchObject({
    pack: { deps: { resolveDepSubpath: true }, dts: true, exports: false },
    run: {
      tasks: {
        generate: { command: "vp run -t build && node scripts/generate.mts", cache: false },
      },
    },
  });
  expect(codemirrorConfig).toMatchObject({
    pack: { deps: { resolveDepSubpath: true }, dts: true, exports: false },
    run: { tasks: { attw: "node ../../../scripts/package/check-package-types.mts" } },
  });
  expect(regexConfig.pack).toEqual({ entry: "src/index.ts", dts: true });
  expect(docsConfig).not.toHaveProperty("pack");
  expect(docsConfig.run?.tasks).not.toHaveProperty("build");
});

test("merged configs retain required artifact and publishing boundaries", () => {
  expect(coreConfig).toMatchObject({
    root: dirname(fileURLToPath(new URL("../../core/vite.config.ts", import.meta.url))),
    pack: {
      entry: ["src/index.ts", "src/lite.ts", "src/prose.ts", "src/schema.ts", "src/selectors.ts"],
    },
  });
  expect(coreConfig.run?.tasks?.build).toContain("sync-model-schema.mts");
  expect(configConfig.pack).toMatchObject({ entry: ["src/index.ts", "src/migrate.ts"] });
  expect(indexConfig.pack).toMatchObject({ entry: ["src/index.ts", "src/output.ts"] });
  expect(rulesConfig.pack).toMatchObject({
    entry: ["src/index.ts", "src/docs.ts"],
    dts: true,
  });
  expect(providersConfig).toMatchObject({
    pack: {
      entry: ["src/index.ts", "src/highlighting.ts"],
      exports: false,
    },
  });
  expect(stylelintConfig.lint?.ignorePatterns).toContain("src/index.d.ts");
  expect(typedocConfig.run?.tasks?.["type-check"]).toContain("typescript/bin/tsc");
  expect(grammarkdownConfig).toMatchObject({
    pack: { exports: false },
    run: { tasks: { generate: { cache: false } } },
  });
  expect(vscodeConfig.run?.tasks?.package).toMatchObject({ cache: false });
  expect(vscodeConfig.run?.tasks?.["package:preview"]).toMatchObject({ cache: false });
  expect(benchmarkConfig.test?.experimental).toMatchObject({ viteModuleRunner: false });
  expect(benchmarkConfig.test?.benchmark?.exclude).toEqual(rootConfig.test?.exclude);
  expect(benchmarkConfig.test?.coverage).toEqual(rootConfig.test?.coverage);
});

function taskPlanSteps(task: string, key: string): unknown[] {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const result = spawnSync("vp", ["run", "--dry-run", "--json", task], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || `Task plan exited ${String(result.status)}`);
  }
  const output: unknown = JSON.parse(result.stdout);
  if (!isObject(output) || !isObject(output.plan)) throw new TypeError("Missing task plan");
  const entry = output.plan[key];
  if (!isObject(entry) || !Array.isArray(entry.steps)) {
    throw new TypeError(`Missing task steps for ${task}`);
  }
  return entry.steps as unknown[];
}

test.each([
  ["@cssdoc/tmlanguage", "syntaxes/cssdoc/tmlanguage", ["packages/regex", "packages/spec"]],
  ["@cssdoc/grammarkdown-tmlanguage", "syntaxes/grammarkdown/tmlanguage", ["packages/regex"]],
])("%s generation builds its workspace dependencies first", (name, path, dependencies) => {
  const [build, script] = taskPlanSteps(`${name}#generate`, `${path}#generate`);
  if (!isObject(build) || !isObject(build.plan) || !isObject(script)) {
    throw new TypeError("Missing generation build or script");
  }
  const ownBuild = build.plan[`${path}#build`];
  if (!isObject(ownBuild)) throw new TypeError("Missing grammar build");

  expect(ownBuild.dependsOn).toEqual(
    expect.arrayContaining(dependencies.map((dep) => `${dep}#build`)),
  );
  expect(script.args).toContain("scripts/generate.mts");
});

test.each([
  ["bench", ["vp run build"], "scripts/benchmark/prepare-benchmark-results.mts"],
  [
    "fallow:health:measured",
    ["vp run test:coverage", "vp run coverage:ratchet"],
    "scripts/quality/check-fallow-health-inputs.mts",
  ],
])("%s expands prerequisites before its shell command", (task, prerequisites, shellEntry) => {
  const steps = taskPlanSteps(task, task);

  expect(
    steps.slice(0, -1).map((step) => (isObject(step) ? step.expandedFrom : undefined)),
  ).toEqual(prerequisites);

  const shell = steps.at(-1);
  if (!isObject(shell) || !Array.isArray(shell.args)) throw new TypeError("Missing shell command");

  expect(shell.args.at(-1)).toContain(shellEntry);
});
