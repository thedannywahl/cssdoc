import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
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
import vscodeConfig from "../../../servers/vscode/vite.config.ts";
import codemirrorConfig from "../../../syntaxes/cssdoc/codemirror/vite.config.ts";
import grammarConfig from "../../../syntaxes/cssdoc/tmlanguage/vite.config.ts";
import grammarkdownConfig from "../../../syntaxes/grammarkdown/tmlanguage/vite.config.ts";
import tsdocConfig from "../../../tsdoc.json" with { type: "json" };
import benchmarkConfig from "../../../vite.bench.config.ts";
import rootConfig from "../../../vite.config.ts";
import { baseConfig } from "../../../vite.shared.ts";
import cliConfig from "../../cli/vite.config.ts";
import coreConfig from "../../core/vite.config.ts";
import providersConfig from "../../providers/vite.config.ts";
import regexConfig from "../../regex/vite.config.ts";
import { CSSDOC_TAG_NAMES, CSSDOC_TAGS } from "../../spec/src/index.ts";

vi.setConfig({ testTimeout: 30_000 });

afterAll(() => vi.resetConfig());

function createRootFixture(root: string, prefix: string): string {
  const directory = join(root, ".test-tmp");
  mkdirSync(directory, { recursive: true });
  return mkdtempSync(join(directory, prefix));
}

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

interface LintDiagnostic {
  code: string;
  severity: string;
  filename: string;
  message: string;
  help?: string;
  labels: Array<{ span: { line: number } }>;
}

interface MarkdownlintSdk {
  lint: (options: {
    strings: Record<string, string>;
    config: Record<string, unknown>;
  }) => Promise<unknown>;
}

function isMarkdownlintSdk(value: unknown): value is MarkdownlintSdk {
  return isObject(value) && typeof value.lint === "function";
}

function isObject(value: unknown): value is Record<string, unknown> {
  return (typeof value === "object" && value !== null) || typeof value === "function";
}

function isLintDiagnostic(diagnostic: unknown): diagnostic is LintDiagnostic {
  if (
    !isObject(diagnostic) ||
    typeof diagnostic.code !== "string" ||
    typeof diagnostic.severity !== "string" ||
    typeof diagnostic.filename !== "string" ||
    typeof diagnostic.message !== "string" ||
    (diagnostic.help !== undefined && typeof diagnostic.help !== "string") ||
    !Array.isArray(diagnostic.labels)
  ) {
    return false;
  }
  return diagnostic.labels.every(
    (label: unknown) =>
      isObject(label) && isObject(label.span) && typeof label.span.line === "number",
  );
}

function parseLintOutput(json: string): { diagnostics: LintDiagnostic[] } {
  const value: unknown = JSON.parse(json);
  if (
    !isObject(value) ||
    !Array.isArray(value.diagnostics) ||
    !value.diagnostics.every(isLintDiagnostic)
  ) {
    throw new Error("Unexpected lint JSON output");
  }
  return { diagnostics: value.diagnostics };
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
  await expect(eslint.isPathIgnored(join(root, "scripts/update-zed-registry.mts"))).resolves.toBe(
    true,
  );
  await expect(
    eslint.isPathIgnored(join(root, "servers/zed/target/.rustc_info.json")),
  ).resolves.toBe(true);
  await expect(
    eslint.isPathIgnored(join(root, ".coverage-reports/.tmp/coverage.json")),
  ).resolves.toBe(true);
});

test("JSON task and staged gate fail on unsafe data without linting JavaScript", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "json-lint-check-");
  try {
    const file = join(directory, "unsafe.json");
    const javascript = join(directory, "ignored.mjs");
    writeFileSync(file, '{"key":1,"key":2,"limit":9007199254740993}');
    writeFileSync(javascript, "not JavaScript!");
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
  }
});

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
  const filePath = join(docs, "next/guide/config.md");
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
    ["next/guide/grammar.md", "next/guide/lint-reference.md"].map(async (file) => {
      const [dynamic] = await eslint.lintText("[generated](#runtime-anchor)", {
        filePath: join(docs, file),
      });
      expect(dynamic?.messages).toEqual([]);
    }),
  );
  await expect(eslint.isPathIgnored(join(docs, "reference/classes/Generated.md"))).resolves.toBe(
    true,
  );
  await expect(eslint.isPathIgnored(join(docs, "src/guide/config.md"))).resolves.toBe(true);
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
      "src/guide/config.md",
      "archive/0.20/guide/config.md",
      "releases/0.20.1/docs/guide/config.md",
      "next/reference/classes/Generated.md",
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
        attw: "node ../../scripts/check-package-types.mts",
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
    run: { tasks: { generate: { command: "node scripts/generate.mts", cache: false } } },
  });
  expect(codemirrorConfig).toMatchObject({
    pack: { deps: { resolveDepSubpath: true }, dts: true, exports: false },
    run: { tasks: { attw: "node ../../../scripts/check-package-types.mts" } },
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
  expect(vscodeConfig).toMatchObject({
    run: {
      tasks: {
        "publish:vsce": { cache: { untrackedEnv: ["VSCE_PAT"] } },
        "publish:ovsx": { cache: { untrackedEnv: ["OVSX_PAT"] } },
      },
    },
  });
  expect(benchmarkConfig.test?.experimental).toMatchObject({ viteModuleRunner: false });
  expect(benchmarkConfig.test?.coverage).toEqual(rootConfig.test?.coverage);
});

test("JSDoc lint accepts cssdoc tags but still reports unknown tags", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-jsdoc-"));
  try {
    const file = join(directory, "tags.test.ts");
    const tags = [...CSSDOC_TAG_NAMES, "param", "unknownCssdocTag"]
      .map((tag) => ` * @${tag} example`)
      .join("\n");
    writeFileSync(file, `/**\n${tags}\n */\nexport const example = 1;\n`);

    for (const workspace of ["../../../", "../../../servers/vscode/"]) {
      const cwd = fileURLToPath(new URL(workspace, import.meta.url));
      const lint = spawnSync("vp", ["lint", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect([0, 1]).toContain(lint.status);
      const output = lint.stdout;
      const result = parseLintOutput(output);
      expect(
        result.diagnostics
          .filter((diagnostic) => diagnostic.code === "jsdoc(check-tag-names)")
          .map((diagnostic) => diagnostic.help),
      ).toEqual(["`@unknownCssdocTag` is invalid tag name."]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("unassigned CSS imports are allowed while other side-effect imports warn", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-imports-"));
  try {
    const file = join(directory, "imports.test.js");
    writeFileSync(
      file,
      'import "normalize.css";\nimport "./custom.css";\nimport "./nested/site.css";\nimport "./setup.js";\n',
    );
    for (const workspace of ["../../../", "../../../servers/vscode/"]) {
      const cwd = fileURLToPath(new URL(workspace, import.meta.url));
      const lint = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(lint.status).toBe(0);
      const result = parseLintOutput(lint.stdout);
      expect(
        result.diagnostics
          .filter((diagnostic) => diagnostic.code === "import(no-unassigned-import)")
          .map((diagnostic) => [diagnostic.severity, diagnostic.labels[0].span.line]),
      ).toEqual([["warning", 4]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("style fixes preserve explicit Vitest imports, strict assertions, and catalog order", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "style-check-");
  try {
    const file = join(directory, "style.test.ts");
    writeFileSync(
      file,
      [
        'import { expect, test } from "vite-plus/test";',
        "",
        'test("checks a catalog", () => {',
        "  const catalog = { zebra: 1, alpha: 2 };",
        "  let actual = false;",
        "  if (catalog.zebra)",
        "    actual = true;",
        "  expect(actual).toBe(true);",
        "  expect(false).toBe(false);",
        "});",
        "",
      ].join("\n"),
    );
    const lint = (...args: string[]) =>
      spawnSync("vp", ["lint", "--no-ignore", "--format", "json", ...args, file], {
        cwd: root,
        encoding: "utf8",
      });
    const before = lint();
    expect(before.status, `${before.stdout}\n${before.stderr}`).toBe(0);
    const diagnostics = parseLintOutput(before.stdout);
    expect(diagnostics.diagnostics.map(({ code }) => code)).toContain("eslint(curly)");
    expect(lint("--fix").status).toBe(0);
    const after = parseLintOutput(lint().stdout);
    expect(after.diagnostics.map(({ code }) => code)).not.toContain("eslint(curly)");
    const fixed = readFileSync(file, "utf8");
    expect(fixed).toContain('from "vite-plus/test"');
    expect(fixed).toContain("expect(actual).toBe(true)");
    expect(fixed).toContain("expect(false).toBe(false)");
    expect(fixed).toContain("{ zebra: 1, alpha: 2 }");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("style lint allows literal security fixtures but checks production strings", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "style-check-");
  try {
    const source = 'const template = "${value}";\nconst url = "javascript:alert(1)";\n';
    const diagnostics = (name: string) => {
      const file = join(directory, name);
      writeFileSync(file, source);
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd: root,
        encoding: "utf8",
      });
      const output = parseLintOutput(result.stdout);
      return output.diagnostics.map(({ code }) => code);
    };
    const fixture = diagnostics("literal.test.js");
    const production = diagnostics("literal.js");
    for (const rule of ["eslint(no-template-curly-in-string)", "eslint(no-script-url)"]) {
      expect(fixture).not.toContain(rule);
      expect(production).toContain(rule);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("restriction lint preserves repository conventions and checks unsafe forms", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "restriction-check-");
  try {
    const diagnostics = (name: string, source: string) => {
      const file = join(directory, name);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, source);
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd: root,
        encoding: "utf8",
      });
      const output = parseLintOutput(result.stdout);
      return output.diagnostics.map(({ code }) => code);
    };
    const production = diagnostics(
      "sample.js",
      [
        "function reassign(value) { value = 1; return value; }",
        "function caller() { return hoisted(); }",
        "function hoisted() { return 1; }",
        "const earlier = later;",
        "const later = 2;",
        "const discarded = void 0;",
        "console.log(reassign(earlier), discarded, process.env.CSSDOC_TEST);",
        "export default reassign;",
      ].join("\n"),
    );
    for (const rule of [
      "eslint(no-param-reassign)",
      "eslint(no-use-before-define)",
      "eslint(no-void)",
      "eslint(no-console)",
      "node(no-process-env)",
    ]) {
      expect(production).toContain(rule);
    }
    expect(production.filter((rule) => rule === "eslint(no-use-before-define)")).toHaveLength(1);
    expect(production).not.toContain("import(no-default-export)");
    const allowed = diagnostics("allowed.js", 'console.error("error");\nvoid Promise.resolve();\n');
    expect(allowed).not.toContain("eslint(no-console)");
    expect(allowed).not.toContain("eslint(no-void)");
    const fixture = diagnostics(
      "example.test.js",
      [
        'import { expect, test } from "vite-plus/test";',
        'test("uses supported patterns", () => {',
        "  let count = 0;",
        "  count++;",
        "  expect(undefined).toBeUndefined();",
        "  expect(count).toBe(1);",
        "  console.log(process.env.CSSDOC_TEST);",
        "});",
      ].join("\n"),
    );
    for (const rule of [
      "eslint(no-undefined)",
      "eslint(no-plusplus)",
      "eslint(no-console)",
      "node(no-process-env)",
      "vitest(require-test-timeout)",
    ]) {
      expect(fixture).not.toContain(rule);
    }
    const script = diagnostics(
      "scripts/build.mts",
      'await Promise.resolve();\nconsole.log("done");',
    );
    expect(script).not.toContain("node(no-top-level-await)");
    expect(script).not.toContain("eslint(no-console)");
    expect(diagnostics("ambient.d.ts", 'declare module "example" {}')).not.toContain(
      "import(unambiguous)",
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers native import.meta path properties", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "import-meta-check-");
  try {
    const file = join(directory, "paths.mjs");
    writeFileSync(
      file,
      [
        'import { fileURLToPath } from "node:url";',
        "const legacy = fileURLToPath(import.meta.url);",
        "const modern = import.meta.filename;",
        "const relative = fileURLToPath(new URL('..', import.meta.url));",
        "console.error(legacy, modern, relative);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-import-meta-properties)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers flat for flattening arrays", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "array-flat-check-");
  try {
    const file = join(directory, "arrays.mjs");
    writeFileSync(
      file,
      [
        "const values = [[1], [2]];",
        "const legacy = values.flatMap((value) => value);",
        "const flat = values.flat();",
        "const mapped = values.flatMap((value) => value.map((number) => number + 1));",
        "console.error(legacy, flat, mapped);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-array-flat)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers sets for repeated membership checks", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "set-has-check-");
  try {
    const file = join(directory, "membership.mjs");
    writeFileSync(
      file,
      [
        "const values = ['one', 'two'];",
        "function unsafe(value) { return values.includes(value); }",
        "const set = new Set(['one', 'two']);",
        "function safe(value) { return set.has(value); }",
        "console.error(unsafe('one'), safe('two'));",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-set-has)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers replaceAll for global replacements", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "replace-all-check-");
  try {
    const file = join(directory, "replace.mjs");
    writeFileSync(
      file,
      [
        "const legacy = 'banana'.replace(/a/gu, 'o');",
        "const modern = 'banana'.replaceAll('a', 'o');",
        "const first = 'banana'.replace('a', 'o');",
        "console.error(legacy, modern, first);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-string-replace-all)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint flags callback references that receive extra iterator arguments", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "callback-check-");
  try {
    const file = join(directory, "callbacks.mjs");
    writeFileSync(
      file,
      [
        "const input = ['10', '10'];",
        "const unsafe = input.map(parseInt);",
        "const safe = input.map((value) => parseInt(value, 10));",
        "console.error(unsafe, safe);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(no-array-callback-reference)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers Unicode code point APIs", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "code-point-check-");
  try {
    const file = join(directory, "unicode.mjs");
    writeFileSync(
      file,
      [
        "const legacy = String.fromCharCode(65);",
        "const modern = String.fromCodePoint(65);",
        "const code = modern.charCodeAt(0);",
        "const point = modern.codePointAt(0);",
        "console.error(legacy, modern, code, point);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-code-point)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["warning", 1],
        ["warning", 3],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("import lint flags anonymous default exports", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "default-export-check-");
  try {
    const unsafe = join(directory, "unsafe.mjs");
    const safe = join(directory, "safe.mjs");
    writeFileSync(unsafe, "export default { name: 'card' };\n");
    writeFileSync(safe, "const card = { name: 'card' };\nexport default card;\n");
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", unsafe, safe], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "import(no-anonymous-default-export)")
          .map(({ severity, filename }) => [severity, filename.endsWith("unsafe.mjs")]),
      ).toEqual([["warning", true]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("promise lint checks rejection handlers and prefers await, including for VS Code", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const vscode = fileURLToPath(new URL("../../../servers/vscode/", import.meta.url));
  const directory = createRootFixture(root, "promise-catch-check-");
  try {
    const file = join(directory, "promises.mjs");
    const extension = join(vscode, "src/index.ts");
    writeFileSync(
      file,
      [
        "const work = Promise.resolve(1);",
        "void work.then((value) => value, (error) => console.error(error));",
        "void work.catch((error) => console.error(error));",
        "async function read() {",
        "  try { console.error(await work); } catch (error) { console.error(error); }",
        "}",
        "void read();",
      ].join("\n"),
    );
    for (const cwd of [root, vscode]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file, extension], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "promise(prefer-catch)")
          .map(({ severity, filename, labels }) => [
            severity,
            filename.endsWith("promises.mjs"),
            labels[0].span.line,
          ]),
      ).toEqual([["warning", true, 2]]);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "promise(prefer-await-to-then)")
          .map(({ severity, filename, labels }) => [
            severity,
            filename.endsWith("promises.mjs"),
            labels[0].span.line,
          ]),
      ).toEqual([
        ["warning", true, 2],
        ["warning", true, 3],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Vitest lint flags ambiguous truthiness assertions", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "boolean-matchers-check-");
  try {
    const file = join(directory, "assertions.test.ts");
    writeFileSync(
      file,
      [
        'import { expect, test } from "vite-plus/test";',
        'test("checks booleans", () => {',
        "  expect(true).toBeTruthy();",
        "  expect(false).toBe(false);",
        "});",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "vitest(prefer-strict-boolean-matchers)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 3]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("JSDoc lint requires documented types in JavaScript but not TypeScript", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "jsdoc-types-check-");
  try {
    const javascript = join(directory, "example.mjs");
    const typescript = join(directory, "example.ts");
    writeFileSync(
      javascript,
      [
        "/** @param value - Input.\n * @returns Output.\n * @throws On invalid input. */",
        "function unsafe(value) { return value; }",
        "/** @param {string} value - Input.\n * @returns {string} Output.\n * @throws {TypeError} On invalid input. */",
        "function safe(value) { return value; }",
        "console.error(unsafe('a'), safe('b'));",
      ].join("\n"),
    );
    writeFileSync(
      typescript,
      "/** @param value - Input.\n * @returns Output.\n * @throws On invalid input. */\nfunction typed(value: string) { return value; }\nconsole.error(typed('a'));\n",
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--no-ignore", "--format", "json", javascript, typescript],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "jsdoc(require-param-type)")
          .map(({ severity, filename, labels }) => [
            severity,
            filename.endsWith("example.mjs"),
            labels[0].span.line,
          ]),
      ).toEqual([["warning", true, 1]]);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "jsdoc(require-returns-type)")
          .map(({ severity, filename, labels }) => [
            severity,
            filename.endsWith("example.mjs"),
            labels[0].span.line,
          ]),
      ).toEqual([["warning", true, 2]]);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "jsdoc(require-throws-type)")
          .map(({ severity, filename, labels }) => [
            severity,
            filename.endsWith("example.mjs"),
            labels[0].span.line,
          ]),
      ).toEqual([["warning", true, 3]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Vitest lint prefers resolves for asynchronous assertions", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "expect-resolves-check-");
  try {
    const file = join(directory, "async.test.ts");
    writeFileSync(
      file,
      [
        'import { expect, test } from "vite-plus/test";',
        'test("checks resolutions", async () => {',
        "  expect(await Promise.resolve(1)).toBe(1);",
        "  await expect(Promise.resolve(1)).resolves.toBe(1);",
        "});",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "vitest(prefer-expect-resolves)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 3]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Vitest lint consistently uses test inside and outside describe", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "test-name-check-");
  try {
    const file = join(directory, "names.test.ts");
    writeFileSync(
      file,
      [
        'import { describe, expect, it, test } from "vite-plus/test";',
        'it("legacy", () => { expect(true).toBe(true); });',
        'test("modern", () => { expect(true).toBe(true); });',
        'describe("nested", () => {',
        '  it("legacy", () => { expect(true).toBe(true); });',
        '  test("modern", () => { expect(true).toBe(true); });',
        "});",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "vitest(consistent-test-it)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["warning", 2],
        ["warning", 5],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("import lint uses top-level type imports only when every import is a type", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "type-specifier-check-");
  try {
    writeFileSync(
      join(directory, "dependency.ts"),
      "export interface Item { name: string; }\nexport const value = 1;\n",
    );
    const file = join(directory, "imports.ts");
    writeFileSync(
      file,
      [
        'import { type Item } from "./dependency.ts";',
        'import type { Item as TopLevel } from "./dependency.ts";',
        'import { value, type Item as Mixed } from "./dependency.ts";',
        "const items: [Item, TopLevel, Mixed] = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];",
        "console.error(items, value);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      // The type-only inline import also violates no-import-type-side-effects.
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "import(consistent-type-specifier-style)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("promise lint prefers withResolvers over executor constructors", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "promise-constructor-check-");
  try {
    const file = join(directory, "promises.mjs");
    writeFileSync(
      file,
      [
        "const legacy = new Promise((resolve) => resolve(1));",
        "const modern = Promise.withResolvers();",
        "modern.resolve(1);",
        "console.error(legacy, modern.promise);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "promise(avoid-new)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("model schema inference rejects drift in optional nested model fields", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/model-shape-"));
  try {
    const file = join(directory, "model.ts");
    const tsconfig = join(directory, "tsconfig.json");
    writeFileSync(
      tsconfig,
      JSON.stringify({
        extends: "../../../../tsconfig.base.json",
        files: [file, join(root, "packages/core/src/schema.ts")],
        include: [],
      }),
    );
    const source = 'import type {} from "../../../core/src/model.ts";\n';
    writeFileSync(file, source);
    const compile = () =>
      spawnSync(
        "node",
        [join(root, "node_modules/typescript/bin/tsc"), "--pretty", "false", "-p", tsconfig],
        { cwd: root, encoding: "utf8" },
      );
    const baseline = compile();
    expect(baseline.status, `${baseline.stdout}\n${baseline.stderr}`).toBe(0);
    writeFileSync(
      file,
      `${source}declare module "../../../core/src/model.ts" {
  interface CssModifier { unvalidatedOptionalField?: string; }
}
`,
    );
    const drift = compile();
    expect(drift.status, `${drift.stdout}\n${drift.stderr}`).toBe(2);
    expect(drift.stdout).toContain("packages/core/src/schema.ts");
    expect(drift.stdout).toContain("is not assignable to type 'never[]'");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint flags redundant assertions and distinguishes non-null from unknown narrowing", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/assertions-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "assertions.ts");
    writeFileSync(
      file,
      [
        "export function redundant(value: string): string { return value as string; }",
        "export function narrow(value: unknown): string { return value as string; }",
        "export function guarded(value: string | undefined): string {",
        '  if (value === undefined) throw new Error("Missing value");',
        "  return value!;",
        "}",
        "export function explicit(value: string | undefined): string { return value as string; }",
        "export function nonNull(value: string | undefined): string { return value!; }",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-unsafe-type-assertion)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["error", 2],
        ["error", 7],
      ]);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-unnecessary-type-assertion)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["warning", 1],
        ["warning", 5],
      ]);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(
            ({ code }) => code === "typescript(non-nullable-type-assertion-style)",
          )
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 7]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers TypeError for a failed type check without changing operational errors", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "error-type-check-");
  try {
    const file = join(directory, "errors.mjs");
    writeFileSync(
      file,
      [
        "export function legacy(value) {",
        '  if (typeof value !== "string") throw new Error("Expected text");',
        "}",
        "export function modern(value) {",
        '  if (typeof value !== "string") throw new TypeError("Expected text");',
        "}",
        'export function operational() { throw new Error("Request failed"); }',
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-type-error)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers at for end-relative access but leaves ordinary indices alone", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "array-at-check-");
  try {
    const file = join(directory, "arrays.mjs");
    writeFileSync(
      file,
      [
        "const values = [1, 2, 3];",
        "console.error(values[values.length - 1]);",
        "console.error(values.at(-1), values[0]);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-at)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers structuredClone for copying but permits JSON serialization", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "clone-check-");
  try {
    const file = join(directory, "clone.mjs");
    writeFileSync(
      file,
      [
        "const original = { value: 1 };",
        "console.error(JSON.parse(JSON.stringify(original)));",
        "console.error(structuredClone(original));",
        "const serialized = JSON.stringify(original);",
        "console.error(JSON.parse(serialized));",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-structured-clone)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers Number for decimal coercion but permits explicit nondecimal parsing", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "number-coercion-check-");
  try {
    const file = join(directory, "numbers.mjs");
    writeFileSync(
      file,
      [
        'console.error(Number.parseInt("42", 10));',
        'console.error(Number("42"));',
        'console.error(Number.parseInt("ff", 16));',
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-number-coercion)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint checks search results against the documented minus-one sentinel", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "search-index-check-");
  try {
    const file = join(directory, "search.mjs");
    writeFileSync(
      file,
      [
        'const index = "example".indexOf("x");',
        "console.error(index < 0);",
        "console.error(index === -1, index !== -1);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(consistent-existence-index-check)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint hoists independent production functions but preserves closures and test-local helpers", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "function-scope-check-");
  try {
    const file = join(directory, "scope.mjs");
    const fixture = join(directory, "scope.test.mjs");
    const source = [
      "function factory(prefix) {",
      "  const independent = (value) => String(value);",
      "  const captured = (value) => `${prefix}${value}`;",
      "  return { independent, captured };",
      "}",
      'console.error(factory("prefix"));',
    ].join("\n");
    writeFileSync(file, source);
    writeFileSync(fixture, source);
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file, fixture], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(consistent-function-scoping)")
          .map(({ severity, filename, labels }) => [
            severity,
            filename.endsWith("scope.mjs"),
            labels[0].span.line,
          ]),
      ).toEqual([["warning", true, 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint keeps public members implicit while preserving constructor parameter properties", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/accessibility-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "members.ts");
    writeFileSync(
      file,
      [
        "export class Members {",
        "  constructor(public value: string) {}",
        "  public redundant(): string { return this.value; }",
        "  implicit(): string { return this.value; }",
        "  protected inherited(): string { return this.value; }",
        "}",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(explicit-member-accessibility)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 3]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers function-property contracts and the compiler rejects narrower callbacks", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/variance-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "contracts.ts");
    writeFileSync(
      file,
      [
        "type Method = { read(value: string | number): void };",
        "type Property = { read: (value: string | number) => void };",
        "function narrow(value: string): void { console.error(value); }",
        "export const permissive: Method = { read: narrow };",
        "export const checked: Property = { read: narrow };",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      const { diagnostics } = parseLintOutput(result.stdout);
      expect(
        diagnostics
          .filter(({ code }) => code === "typescript(method-signature-style)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
      expect(
        diagnostics
          .filter(({ code }) => code === "typescript(TS2322)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["error", 5]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint requires async promise declarations without wrapping arrow forwarders", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/async-declarations-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "async.ts");
    writeFileSync(
      file,
      [
        "export function legacy(): Promise<number> { return Promise.resolve(1); }",
        "export async function modern(): Promise<number> { return Promise.resolve(1); }",
        "export const forward = (): Promise<number> => Promise.resolve(1);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(promise-function-async)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers exec for single regex matches but preserves global match arrays", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/regex-execution-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "execution.ts");
    writeFileSync(
      file,
      [
        'console.error("x".match(new RegExp("(x)", "u")));',
        'console.error(new RegExp("(x)", "u").exec("x"));',
        'console.error("xx".match(new RegExp("x", "gu")));',
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(prefer-regexp-exec)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers raw templates for literal backslashes but preserves character escapes", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "raw-string-check-");
  try {
    const file = join(directory, "strings.mjs");
    writeFileSync(
      file,
      [
        String.raw`console.error("\\d+");`,
        "console.error(String.raw`\\d+`);",
        String.raw`console.error("line\nnext");`,
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-string-raw)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint requires explicit collection lengths without rewriting meaningful thresholds", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "collection-length-check-");
  try {
    const file = join(directory, "lengths.mjs");
    writeFileSync(
      file,
      [
        "const items = [1];",
        'if (items.length) console.error("present");',
        'if (items.length > 0) console.error("present");',
        'if (items.length > 1) console.error("multiple");',
        "const unique = new Set(items);",
        'if (!unique.size) console.error("empty");',
        'if (unique.size === 0) console.error("empty");',
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(explicit-length-check)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["warning", 2],
        ["warning", 6],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint combines lonely guards but preserves blocks with intervening side effects", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "lonely-guard-check-");
  try {
    const file = join(directory, "guards.mjs");
    writeFileSync(
      file,
      [
        "function nested(a, b) {",
        '  if (a) { if (b) console.error("both"); }',
        "}",
        "function combined(a, b) {",
        '  if (a && b) console.error("both");',
        "}",
        "function sideEffects(a, b) {",
        '  if (a) { console.error("a"); if (b) console.error("both"); }',
        "}",
        "nested(true, false); combined(true, false); sideEffects(true, false);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(no-lonely-if)")
          .map(({ severity }) => severity),
      ).toEqual(["warning"]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint groups adjacent collection writes but preserves interleaved observations", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "collection-writes-check-");
  try {
    const file = join(directory, "writes.mjs");
    writeFileSync(
      file,
      [
        "const separate = [];",
        "separate.push(1); separate.push(2);",
        "const grouped = [];",
        "grouped.push(1, 2);",
        "const observed = [];",
        "observed.push(1); console.error(observed.length); observed.push(2);",
        "console.error(separate, grouped, observed);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-single-call)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers logical fallbacks without conflating empty values and nullish values", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "logical-fallback-check-");
  try {
    const file = join(directory, "fallbacks.mjs");
    writeFileSync(
      file,
      [
        'const value = "";',
        'console.error(value ? value : "fallback");',
        'console.error(value || "fallback");',
        'console.error(value ?? "fallback");',
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(
            ({ code }) => code === "unicorn(prefer-logical-operator-over-ternary)",
          )
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers ESM while preserving the extension CommonJS parser shim", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const vscode = fileURLToPath(new URL("../../../servers/vscode/", import.meta.url));
  const directory = createRootFixture(root, "module-check-");
  try {
    const legacy = join(directory, "legacy.mjs");
    const modern = join(directory, "modern.mjs");
    const shim = join(vscode, "src/shims/css-tree.ts");
    writeFileSync(legacy, 'const fs = require("node:fs");\nconsole.error(fs);\n');
    writeFileSync(modern, 'import { readFile } from "node:fs";\nconsole.error(readFile);\n');
    for (const cwd of [root, vscode]) {
      const result = spawnSync(
        "vp",
        ["lint", "--no-ignore", "--format", "json", legacy, modern, shim],
        { cwd, encoding: "utf8" },
      );
      // The ESM fixture also correctly rejects the undefined CommonJS require global.
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-module)")
          .map(({ severity, filename }) => [severity, filename.endsWith("legacy.mjs")]),
      ).toEqual([["warning", true]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint prefers exitCode so command output can drain before termination", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "exit-code-check-");
  try {
    const file = join(directory, "exit.mjs");
    writeFileSync(file, "process.exit(1);\nprocess.exitCode = 1;\n");
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(no-process-exit)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint spreads iterable copies but preserves mapped and array-like conversions", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "iterable-copy-check-");
  try {
    const file = join(directory, "copies.mjs");
    writeFileSync(
      file,
      [
        "const values = new Set([1, 2]);",
        "console.error(Array.from(values));",
        "console.error([...values]);",
        "console.error(Array.from(values, (value) => value * 2));",
        "console.error(Array.from({ length: 2 }));",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(prefer-spread)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint rejects accidental switch fallthrough", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "fallthrough-check-");
  try {
    const file = join(directory, "switches.mjs");
    writeFileSync(
      file,
      [
        "function broken(value) {",
        "  switch (value) {",
        '    case 1: console.error("one");',
        '    case 2: return "two";',
        '    default: return "other";',
        "  }",
        "}",
        "function intentional(value) {",
        "  switch (value) {",
        '    case 1: console.error("one");',
        "      // falls through",
        '    case 2: return "two";',
        '    default: return "other";',
        "  }",
        "}",
        "console.error(broken(1), intentional(1));",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "eslint(no-fallthrough)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["error", 4]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint rejects recursive accessors", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "accessor-check-");
  try {
    const file = join(directory, "accessors.mjs");
    writeFileSync(
      file,
      [
        "class Broken { get value() { return this.value; } }",
        "class Safe { get value() { return this.backing; } }",
        "console.error(new Broken(), new Safe());",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(no-accessor-recursion)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["error", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint rejects filling arrays with shared references", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "array-fill-check-");
  try {
    const file = join(directory, "arrays.mjs");
    writeFileSync(
      file,
      [
        "const unsafe = Array(3).fill({});",
        "const safe = Array.from({ length: 3 }, () => ({}));",
        "const primitives = Array(3).fill(0);",
        "console.error(unsafe, safe, primitives);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(no-array-fill-with-reference-type)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["error", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("selected nursery rules check control flow, imports, and Node ESM globals", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "nursery-check-");
  try {
    writeFileSync(join(directory, "exports.js"), "export const present = 1;\n");
    const file = join(directory, "sample.mjs");
    writeFileSync(
      file,
      [
        'import { missing } from "./exports.js";',
        "function deadStore() { let value = 1; value = 2; return value; }",
        "function first(items) { for (const item of items) return item; }",
        "console.error(process.version, missing, deadStore(), first([]), unknownName, require);",
      ].join("\n"),
    );
    const valid = join(directory, "valid.mjs");
    writeFileSync(
      valid,
      [
        'import { present } from "./exports.js";',
        "function sum(items) { let total = 0; for (const item of items) total += item; return total; }",
        "console.error(process.version, present, sum([1]));",
      ].join("\n"),
    );
    for (const workspace of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file, valid], {
        cwd: workspace,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      const output = parseLintOutput(result.stdout);
      const sample = output.diagnostics.filter(({ filename }) => filename.endsWith("sample.mjs"));
      for (const code of ["eslint(no-unreachable-loop)", "eslint(no-useless-assignment)"]) {
        expect(sample.filter((diagnostic) => diagnostic.code === code)).toMatchObject([
          { severity: "error" },
        ]);
      }
      expect(sample.filter(({ code }) => code === "import(named)")).toMatchObject([
        { severity: "warning" },
      ]);
      const undefinedNames = sample.filter(({ code }) => code === "eslint(no-undef)");
      expect(undefinedNames.every(({ severity }) => severity === "error")).toBe(true);
      expect(undefinedNames.map(({ message }) => message).sort()).toEqual([
        "'require' is not defined.",
        "'unknownName' is not defined.",
      ]);
      expect(
        output.diagnostics.filter(
          ({ filename, code }) =>
            filename.endsWith("valid.mjs") &&
            [
              "eslint(no-unreachable-loop)",
              "eslint(no-useless-assignment)",
              "import(named)",
              "eslint(no-undef)",
            ].includes(code),
        ),
      ).toEqual([]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint rejects floating and misused promises", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "promises.ts");
    writeFileSync(
      file,
      [
        "async function work() { return 1; }",
        "work();",
        "void work();",
        "const handler: () => void = () => Promise.resolve(1);",
        "handler();",
      ].join("\n"),
    );
    const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
      cwd: root,
      encoding: "utf8",
    });
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
    const output = parseLintOutput(result.stdout);
    expect(
      output.diagnostics
        .filter(({ code }) => code === "typescript(no-floating-promises)")
        .map(({ severity, labels }) => [severity, labels[0].span.line]),
    ).toEqual([["error", 2]]);
    expect(
      output.diagnostics
        .filter(({ code }) => code === "typescript(no-misused-promises)")
        .map(({ severity, labels }) => [severity, labels[0].span.line]),
    ).toEqual([["error", 4]]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint detects unsafe boundaries", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "unsafe.ts");
    writeFileSync(
      file,
      [
        'const value = JSON.parse("{}");',
        "const assigned: string = value;",
        "function take(input: string) { return input; }",
        "take(value);",
        "value.run();",
        "const member = value.name;",
        String.raw`function returned(): string { return JSON.parse("\"\""); }`,
        "console.error(assigned, member, returned());",
      ].join("\n"),
    );
    const rules = [
      "no-unsafe-assignment",
      "no-unsafe-argument",
      "no-unsafe-call",
      "no-unsafe-member-access",
      "no-unsafe-return",
    ];
    const safe = join(directory, "safe.ts");
    writeFileSync(safe, 'const value: unknown = JSON.parse("{}");\nconsole.error(value);\n');
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const configured = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file, safe], {
        cwd,
        encoding: "utf8",
      });
      expect(configured.status, `${configured.stdout}\n${configured.stderr}`).toBe(1);
      for (const rule of rules) {
        const diagnostics = parseLintOutput(configured.stdout).diagnostics.filter(
          ({ code }) => code === `typescript(${rule})`,
        );
        expect(
          diagnostics.some(
            ({ severity, filename }) => severity === "error" && filename.endsWith("unsafe.ts"),
          ),
        ).toBe(true);
        expect(diagnostics.some(({ filename }) => filename.endsWith("/safe.ts"))).toBe(false);
      }
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("TypeScript lint rejects the unsafe Function type", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    const file = join(directory, "functions.ts");
    writeFileSync(
      file,
      [
        "let unsafe: Function;",
        "let safe: (value: string) => void;",
        "console.error(unsafe, safe);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-unsafe-function-type)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["error", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint rejects unsafe enum assignments and comparisons", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "enums.ts");
    writeFileSync(
      file,
      [
        "enum Status { Ready, Done }",
        "function unsafe(value: number) { const status: Status = value; return status; }",
        "function safe() { const status: Status = Status.Ready; return status; }",
        'enum Mode { Ready = "ready", Done = "done" }',
        "function unsafeComparison(mode: Mode, value: string) { return mode === value; }",
        "function safeComparison(mode: Mode) { return mode === Mode.Ready; }",
        'console.error(unsafe(0), safe(), unsafeComparison(Mode.Ready, "ready"), safeComparison(Mode.Ready));',
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-unsafe-enum-assignment)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["error", 2]]);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-unsafe-enum-comparison)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["error", 5]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint requires comparators for non-string array sorts", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "sort.ts");
    writeFileSync(
      file,
      [
        "const numbers = [10, 2];",
        "numbers.sort();",
        "numbers.toSorted((a, b) => a - b);",
        '["b", "a"].sort();',
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(require-array-sort-compare)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint flags deprecated APIs", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "deprecated.ts");
    writeFileSync(
      file,
      [
        "/** @deprecated Use modern instead. */",
        "function old() { return 1; }",
        "function modern() { return 1; }",
        "console.error(old(), modern());",
        "interface Example {",
        "  /** @deprecated */ rootUri: string;",
        "  /** @deprecated */ configurationSection: string;",
        "}",
        "function local(value: Example) { console.error(value.rootUri, value.configurationSection); }",
        "local({ rootUri: '', configurationSection: '' });",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-deprecated)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["warning", 4],
        ["warning", 9],
        ["warning", 9],
        ["warning", 10],
        ["warning", 10],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint flags confusing void expressions but allows concise callbacks", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "void.ts");
    writeFileSync(
      file,
      [
        "function work(): void {}",
        "const result = work();",
        "const callback = () => work();",
        "work();",
        "console.error(result, callback);",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-confusing-void-expression)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint flags inconsistent return paths", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "returns.ts");
    writeFileSync(
      file,
      [
        "function unsafe(flag: boolean) { if (flag) return 1; }",
        "function safe(flag: boolean) { if (flag) return 1; return undefined; }",
        "console.error(unsafe(true), safe(false));",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(consistent-return)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint flags unsafe template interpolations", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "templates.ts");
    writeFileSync(
      file,
      [
        "function render(value: Date, optional: string | undefined, count: number) {",
        "  const unsafe = `${value} ${optional}`;",
        "  console.error(unsafe);",
        "  return `${value.toISOString()} ${optional ?? 'missing'} ${count}`;",
        "}",
        "console.error(render(new Date(), undefined, 1));",
      ].join("\n"),
    );
    const javascript = join(directory, "templates.mjs");
    writeFileSync(javascript, "const value = new Date();\nconsole.error(`${value}`);\n");
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--no-ignore", "--format", "json", file, javascript],
        {
          cwd,
          encoding: "utf8",
        },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(restrict-template-expressions)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["error", 2],
        ["error", 2],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type-aware lint prefers nullish defaults without changing falsy primitive defaults", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "defaults.ts");
    writeFileSync(
      file,
      [
        "function render(value: { name: string } | undefined, label: string | undefined) {",
        "  const legacy = value || { name: 'default' };",
        "  const modern = value ?? { name: 'default' };",
        "  const nonempty = label || 'default';",
        "  return [legacy, modern, nonempty];",
        "}",
        "console.error(render(undefined, ''));",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(prefer-nullish-coalescing)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("type import lint requires type-only imports", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(join(directory, "dependency.ts"), "export interface Item { name: string; }\n");
    const file = join(directory, "imports.ts");
    writeFileSync(
      file,
      [
        'import { Item } from "./dependency.ts";',
        'import { type Item as InlineItem } from "./dependency.ts";',
        'import type { Item as TypeItem } from "./dependency.ts";',
        "export type Example = Item | InlineItem | TypeItem;",
        "export function inferred() { return 1; }",
        "export function declared(): number { return 1; }",
      ].join("\n"),
    );
    const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
      cwd: root,
      encoding: "utf8",
    });
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
    const output = parseLintOutput(result.stdout);
    expect(output.diagnostics).toContainEqual(
      expect.objectContaining({ code: "typescript(consistent-type-imports)", severity: "error" }),
    );
    expect(
      output.diagnostics
        .filter(({ code }) => code === "typescript(no-import-type-side-effects)")
        .map(({ severity, labels }) => [severity, labels[0].span.line]),
    ).toEqual([["error", 2]]);
    expect(
      output.diagnostics
        .filter(({ code }) => code === "typescript(explicit-module-boundary-types)")
        .map(({ severity, labels }) => [severity, labels[0].span.line]),
    ).toEqual([["error", 5]]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("switch lint requires cases or an intentional fallback", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: join(root, "tsconfig.base.json"), include: ["*.ts"] }),
    );
    const file = join(directory, "switches.ts");
    writeFileSync(
      file,
      [
        'type State = "open" | "closed";',
        'function incomplete(state: State) { switch (state) { case "open": return 1; } }',
        'function fallback(state: State) { switch (state) { case "open": return 1; default: return 0; } }',
        'function complete(state: State) { switch (state) { case "open": return 1; case "closed": return 0; } }',
        'console.error(incomplete("open"), fallback("open"), complete("open"));',
      ].join("\n"),
    );
    const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
      cwd: root,
      encoding: "utf8",
    });
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
    const output = parseLintOutput(result.stdout);
    expect(
      output.diagnostics
        .filter(({ code }) => code === "typescript(switch-exhaustiveness-check)")
        .map(({ severity, labels }) => [severity, labels[0].span.line]),
    ).toEqual([["error", 2]]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("TypeScript lint rejects require calls and explicit any", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    const file = join(directory, "imports.ts");
    writeFileSync(
      file,
      'const fs = require("node:fs");\nconst value: any = 1;\nconsole.error(fs, value);\n',
    );
    const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
      cwd: root,
      encoding: "utf8",
    });
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
    expect(parseLintOutput(result.stdout).diagnostics).toContainEqual(
      expect.objectContaining({ code: "typescript(no-require-imports)", severity: "error" }),
    );
    expect(parseLintOutput(result.stdout).diagnostics).toContainEqual(
      expect.objectContaining({ code: "typescript(no-explicit-any)", severity: "error" }),
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("TypeScript suppression comments require safe alternatives", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/type-aware-check-"));
  try {
    const file = join(directory, "comments.ts");
    writeFileSync(
      file,
      [
        "// @ts-ignore",
        "const ignored: string = 1;",
        "// @ts-expect-error -- exercise the invalid assignment",
        "const expected: string = 1;",
        "console.error(ignored, expected);",
      ].join("\n"),
    );
    const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
      cwd: root,
      encoding: "utf8",
    });
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
    const diagnostics = parseLintOutput(result.stdout).diagnostics.filter(
      ({ code }) => code === "typescript(ban-ts-comment)",
    );
    expect(diagnostics.map(({ severity, labels }) => [severity, labels[0].span.line])).toEqual([
      ["error", 1],
    ]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Vue lint runs only for the documentation site in root and package runs", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const site = join(root, "docs");
  const siteDirectory = mkdtempSync(join(site, ".vue-lint-check-"));
  const otherDirectory = mkdtempSync(join(root, "packages/config/tests/vue-lint-check-"));
  try {
    const source = [
      '<script setup lang="ts">',
      "const { label } = defineProps<{ label: string }>();",
      "console.error(label);",
      "</script>",
    ].join("\n");
    const siteFile = join(siteDirectory, "sample.vue");
    const safeFile = join(siteDirectory, "safe.vue");
    const otherFile = join(otherDirectory, "sample.vue");
    writeFileSync(siteFile, source);
    writeFileSync(
      safeFile,
      [
        '<script setup lang="ts">',
        "const props = defineProps<{ label: string; value: string }>();",
        "console.error(props.label, props.value);",
        "</script>",
      ].join("\n"),
    );
    writeFileSync(otherFile, source);
    for (const cwd of [root, site]) {
      const result = spawnSync(
        "vp",
        ["lint", "--no-ignore", "--format", "json", siteFile, safeFile],
        {
          cwd,
          encoding: "utf8",
        },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      const { diagnostics } = parseLintOutput(result.stdout);
      expect(diagnostics).toContainEqual(
        expect.objectContaining({
          code: "vue(define-props-destructuring)",
          severity: "warning",
        }),
      );
      expect(
        diagnostics.filter(
          ({ code, filename }) => code.startsWith("vue(") && filename.endsWith("/safe.vue"),
        ),
      ).toEqual([]);
    }
    const other = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", otherFile], {
      cwd: root,
      encoding: "utf8",
    });
    expect(other.status, `${other.stdout}\n${other.stderr}`).toBe(0);
    expect(
      parseLintOutput(other.stdout).diagnostics.filter(({ code }) => code.startsWith("vue(")),
    ).toEqual([]);
  } finally {
    rmSync(siteDirectory, { recursive: true, force: true });
    rmSync(otherDirectory, { recursive: true, force: true });
  }
});

test("Node imports use the node: protocol in root and package lint runs", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "node-protocol-check-");
  try {
    const file = join(directory, "imports.mjs");
    writeFileSync(
      file,
      'import fs from "fs";\nimport path from "node:path";\nconsole.error(fs, path);\n',
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      const diagnostics = parseLintOutput(result.stdout).diagnostics.filter(
        ({ code }) => code === "unicorn(prefer-node-protocol)",
      );
      expect(diagnostics.map(({ severity, labels }) => [severity, labels[0].span.line])).toEqual([
        ["error", 1],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("regexp lint detects dangerous native patterns in root and package runs", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "regexp-check-");
  try {
    const file = join(directory, "patterns.mjs");
    writeFileSync(
      file,
      [
        "export const literal = /(a+)+$/u;",
        'export const constructor = new RegExp("(a+)+$", "u");',
        "export const moving = /a+$/u;",
        "export const duplicate = /(?:cat|cat)/u;",
        "export const safe = /^a+$/u;",
      ].join("\n"),
    );
    for (const workspace of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd: workspace,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      const output = parseLintOutput(result.stdout);
      const backtracking = output.diagnostics.filter(
        ({ code }) => code === "regexp(no-super-linear-backtracking)",
      );
      expect(
        backtracking
          .toSorted((a, b) => a.labels[0].span.line - b.labels[0].span.line)
          .map(({ labels, severity }) => [labels[0].span.line, severity]),
      ).toEqual([
        [1, "error"],
        [2, "error"],
      ]);
      expect(
        output.diagnostics.some(
          ({ code, severity, labels }) =>
            code === "regexp(no-super-linear-move)" &&
            severity === "warning" &&
            labels[0].span.line === 3,
        ),
      ).toBe(true);
      expect(
        output.diagnostics.some(
          ({ code, severity, labels }) =>
            code === "regexp(no-dupe-disjunctions)" &&
            severity === "warning" &&
            labels[0].span.line === 4,
        ),
      ).toBe(true);
      expect(
        output.diagnostics.filter(
          ({ code, labels }) => code.startsWith("regexp(") && labels[0].span.line === 5,
        ),
      ).toEqual([]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("TSDoc definitions follow the cssdoc vocabulary", () => {
  const require = createRequire(import.meta.url);
  const pluginRequire = createRequire(require.resolve("eslint-plugin-tsdoc"));
  const tsdoc: unknown = pluginRequire("@microsoft/tsdoc");
  if (
    !isObject(tsdoc) ||
    !isObject(tsdoc.StandardTags) ||
    !Array.isArray(tsdoc.StandardTags.allDefinitions) ||
    !tsdoc.StandardTags.allDefinitions.every(
      (definition: unknown): definition is { tagName: string } =>
        isObject(definition) && typeof definition.tagName === "string",
    )
  ) {
    throw new Error("Unexpected TSDoc standard tag definitions");
  }
  const standardTags = new Set(
    tsdoc.StandardTags.allDefinitions.map((definition) => definition.tagName.toLowerCase()),
  );
  const definitions = CSSDOC_TAGS.filter(
    (tag) => !standardTags.has(`@${tag.name}`.toLowerCase()),
  ).map((tag) => ({
    tagName: `@${tag.name}`,
    syntaxKind: tag.kind === "record" ? "block" : tag.kind,
    ...(tag.allowMultiple ? { allowMultiple: true } : {}),
  }));
  expect(tsdocConfig.tagDefinitions).toEqual([
    { tagName: "@module", syntaxKind: "block" },
    ...definitions,
  ]);
});

test("lint permits workspace filename conventions but rejects snake-case module names", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.filename-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const files = [
      "kebab-case.test.ts",
      "camelCase.test.ts",
      "PascalCase.test.ts",
      "snake_case.test.ts",
      "index.ts",
    ].map((name) => join(directory, name));
    for (const file of files) writeFileSync(file, "export const value: number = 1;\n");
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        [
          "lint",
          "--config",
          join(root, "vite.config.ts"),
          "--no-ignore",
          "--format",
          "json",
          ...files,
        ],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(filename-case)")
          .map(({ severity, filename }) => [severity, filename.endsWith("snake_case.test.ts")]),
      ).toEqual([["warning", true]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint keeps declarations separate without splitting destructuring or loop initializers", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.declaration-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "declarations.test.ts");
    writeFileSync(
      file,
      [
        "const first = 1, second = 2;",
        "const third = 3;",
        "const fourth = 4;",
        "const [left, right] = [first, second];",
        "export function loop(): number {",
        "  let total = 0;",
        "  for (let start = 0, end = 3; start < end; start++, end--) total += start;",
        "  return total + third + fourth + left + right;",
        "}",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "eslint(one-var)")
          .map(({ labels }) => labels[0].span.line),
      ).toEqual([1]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint permits regex contracts consistently across native and JavaScript checks", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.regex-contract-check-"));
  try {
    const file = join(directory, "contracts.mjs");
    writeFileSync(
      file,
      [
        "const utf16 = /./;",
        String.raw`const controls = /[\0-\x1F]/u;`,
        'const captures = /(a)/u.exec("a");',
        String.raw`console.error(utf16.test("x"), controls.test("\u0000"), captures?.[1]);`,
      ].join("\n"),
    );
    const incompatible = new Set([
      "eslint(require-unicode-regexp)",
      "eslint(prefer-named-capture-group)",
      "eslint(no-control-regex)",
      "regexp(require-unicode-regexp)",
      "regexp(require-unicode-sets-regexp)",
      "regexp(prefer-named-capture-group)",
      "regexp(no-control-character)",
    ]);
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout).diagnostics.filter(({ code }) => incompatible.has(code)),
      ).toEqual([]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("root and docs lint enforce the same Vue correctness rules", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const docs = join(root, "docs");
  const directory = mkdtempSync(join(docs, ".vue-check-"));
  try {
    const file = join(directory, "computed.vue");
    writeFileSync(
      file,
      [
        '<script setup lang="ts">',
        'import { computed } from "vue";',
        "const invalid = computed(async () => 1);",
        "const valid = computed(() => 1);",
        "</script>",
        "<template><div>{{ invalid }} {{ valid }}</div></template>",
      ].join("\n"),
    );
    for (const cwd of [root, docs]) {
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd,
        encoding: "utf8",
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code.startsWith("vue("))
          .map(({ code, severity, labels }) => [code, severity, labels[0].span.line]),
      ).toEqual([["vue(no-async-in-computed-properties)", "error", 3]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint checks JSX semantics without imposing a framework or breaking focus contracts", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.jsx-check-"));
  try {
    const file = join(directory, "semantics.test.jsx");
    writeFileSync(
      file,
      [
        'export const MissingAlt = () => <img src="example.png" />;',
        'export const BadRole = () => <div role="bogus">Content</div>;',
        'export const BadAria = () => <div aria-live="urgent">Content</div>;',
        'export const Decorative = () => <img src="example.png" alt="" />;',
        'export const Named = () => <button aria-label="Save" />;',
        'export const Dialog = () => <dialog aria-label="Settings"><input aria-label="Name" autoFocus /></dialog>;',
        'export const Scrollable = () => <div style={{ overflow: "auto" }} tabIndex={0}>Content</div>;',
        'export const List = () => <ul role="list"><li role="listitem">Item</li></ul>;',
        'const Widget = () => <input aria-label="Name" />;',
        "export const Custom = () => <Widget autoFocus />;",
      ].join("\n"),
    );
    const fixtureDirectory = join(directory, "tests/fixtures");
    mkdirSync(fixtureDirectory, { recursive: true });
    const fixture = join(fixtureDirectory, "consumer.jsx");
    writeFileSync(fixture, 'export const Fixture = () => <img src="example.png" />;\n');
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        [
          "lint",
          "--config",
          join(root, "vite.config.ts"),
          "--no-ignore",
          "--format",
          "json",
          file,
          fixture,
        ],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code.startsWith("jsx-a11y("))
          .toSorted((a, b) => a.labels[0].span.line - b.labels[0].span.line)
          .map(({ code, severity, labels, filename }) => [
            code,
            severity,
            labels[0].span.line,
            filename.endsWith("semantics.test.jsx"),
          ]),
      ).toEqual([
        ["jsx-a11y(alt-text)", "error", 1, true],
        ["jsx-a11y(aria-role)", "error", 2, true],
        ["jsx-a11y(aria-proptypes)", "error", 3, true],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createSeverityFixtures(directory: string): string[] {
  writeFileSync(
    join(directory, "tsconfig.json"),
    JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
  );
  const templates = join(directory, "templates.test.ts");
  writeFileSync(
    templates,
    [
      "export function object(value: { id: string }): string { return `${value}`; }",
      "export function missing(value: string | undefined): string { return `${value}`; }",
      "export function symbol(value: symbol): string { return `${value}`; }",
      "export function primitive(value: string | number | boolean): string { return `${value}`; }",
      "export function url(value: URL): string { return `${value}`; }",
      "export function error(value: Error): string { return `${value}`; }",
      "export function parameters(value: URLSearchParams): string { return `${value}`; }",
      "export function explicit(value: symbol | null): string { return `${String(value)}`; }",
      "export function serialized(value: object): string { return `${JSON.stringify(value)}`; }",
      "export function lookalike(): string { class URL {} const value = new URL(); return `${value}`; }",
    ].join("\n"),
  );
  const execution = join(directory, "execution.mjs");
  writeFileSync(
    execution,
    [
      'setTimeout("console.error(1)", 0);',
      "setTimeout(() => console.error(1), 0);",
      'const dynamic = new Function("return 1");',
      "const fixed = () => 1;",
      "const scheduler = { setTimeout(name) { console.error(name); } };",
      'scheduler.setTimeout("job");',
      "function shadowed() { class Function {} return new Function(); }",
      "console.error(dynamic(), fixed(), shadowed());",
    ].join("\n"),
  );
  const exports = join(directory, "exports.cjs");
  writeFileSync(
    exports,
    [
      "exports = { value: 1 };",
      "exports.value = 2;",
      "module.exports = exports = { value: 3 };",
      "exports = module.exports = { value: 4 };",
    ].join("\n"),
  );
  return [templates, execution, exports];
}

function runSeverityLint(root: string, cwd: string, files: string[]) {
  const result = spawnSync(
    "vp",
    ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", ...files],
    { cwd, encoding: "utf8" },
  );
  return { ...result, diagnostics: parseLintOutput(result.stdout).diagnostics };
}

test("lint treats dynamic execution, lost exports, and invalid interpolation as errors", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.severity-check-"));
  try {
    const files = createSeverityFixtures(directory);
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const { status, stdout, stderr, diagnostics } = runSeverityLint(root, cwd, files);
      expect(status, `${stdout}\n${stderr}`).toBe(1);
      const checked = new Set([
        "typescript(restrict-template-expressions)",
        "eslint(no-implied-eval)",
        "eslint(no-new-func)",
        "node(no-exports-assign)",
      ]);
      expect(
        diagnostics
          .filter(({ code }) => checked.has(code))
          .toSorted(
            (a, b) => a.code.localeCompare(b.code) || a.labels[0].span.line - b.labels[0].span.line,
          )
          .map(({ code, severity, labels }) => [code, severity, labels[0].span.line]),
      ).toEqual([
        ["eslint(no-implied-eval)", "error", 1],
        ["eslint(no-new-func)", "error", 3],
        ["node(no-exports-assign)", "error", 1],
        ["typescript(restrict-template-expressions)", "error", 1],
        ["typescript(restrict-template-expressions)", "error", 2],
        ["typescript(restrict-template-expressions)", "error", 3],
        ["typescript(restrict-template-expressions)", "error", 10],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint avoids redundant switch blocks while preserving lexical case scope", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.switch-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "scope.test.ts");
    writeFileSync(
      file,
      [
        "export function scoped(value: number): number {",
        "  switch (value) {",
        "    case 0: return 0;",
        "    case 1: { const result = value + 1; return result; }",
        "    default: { return 2; }",
        "  }",
        "}",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      const { diagnostics } = parseLintOutput(result.stdout);
      expect(
        diagnostics
          .filter(({ code }) => code === "unicorn(switch-case-braces)")
          .map(({ labels }) => labels[0].span.line),
      ).toEqual([5]);
      expect(diagnostics.filter(({ code }) => code === "eslint(no-case-declarations)")).toEqual([]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint checks Oxc correctness without rejecting valid numeric and ownership contracts", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.oxc-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "checks.test.ts");
    writeFileSync(
      file,
      [
        "export function sparse(): number[] { return new Array<number>(3).map(() => 1); }",
        "export function filled(): number[] { return new Array<number>(3).fill(0).map(() => 1); }",
        'export function replace(text: string): string { return text.replaceAll(/x/, "y"); }',
        'export function safeReplace(text: string): string { return text.replaceAll(/x/g, "y"); }',
        "export function matches(text: string): IterableIterator<RegExpExecArray> { return text.matchAll(/x/); }",
        "export function safeMatches(text: string): IterableIterator<RegExpExecArray> { return text.matchAll(/x/g); }",
        "export function radix(value: number): string { return value.toString(64); }",
        "export function safeRadix(value: number): string { return value.toString(16); }",
        "export function precision(value: number): string[] { return [value.toFixed(100), value.toExponential(100), value.toPrecision(100)]; }",
        "export function clamp(value: number): number { return Math.min(Math.max(value, 100), 0); }",
        "export function safeClamp(value: number): number { return Math.min(Math.max(value, 0), 100); }",
        "export const enum Mode { On = 1 }",
        "export enum RuntimeMode { On = 1 }",
        "export function erase(value: number): number { return value * 0; }",
        "export function compare(a: string | number, b: string | number): boolean { return a === b || a < b; }",
        "export function receiver(this: { value: number }): number { return this.value; }",
        "export function copied(items: readonly { value: number }[]): Array<{ value: number; active: boolean }> { return items.map(item => ({ ...item, active: true })); }",
        "export function branching(check: () => boolean, effect: () => void): number { if (check()) { effect(); return 1; } else { effect(); return 2; } }",
        "export function flags(value: number, mask: number): number { return value & mask; }",
        "export function recurse(depth: number, marker: string): number { return depth === 0 ? 0 : recurse(depth - 1, marker); }",
        "export function accumulating(items: readonly number[]): number[] { return items.reduce<number[]>((acc, item) => [...acc, item], []); }",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code.startsWith("oxc("))
          .sort((a, b) => a.labels[0].span.line - b.labels[0].span.line)
          .map(({ code, severity, labels }) => [labels[0].span.line, code, severity]),
      ).toEqual([
        [1, "oxc(uninvoked-array-callback)", "error"],
        [3, "oxc(bad-replace-all-arg)", "error"],
        [5, "oxc(bad-match-all-arg)", "error"],
        [10, "oxc(bad-min-max-func)", "error"],
        [12, "oxc(no-const-enum)", "error"],
        [20, "oxc(only-used-in-recursion)", "warning"],
        [21, "oxc(no-accumulating-spread)", "warning"],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint narrows unknown conditions while preserving known truthiness and return values", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.condition-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "conditions.test.ts");
    writeFileSync(
      file,
      [
        'export function untrusted(value: unknown): string { return value ? "yes" : "no"; }',
        'export function text(value: string | undefined): string { return value ? "yes" : "no"; }',
        'export function number(value: number | undefined): string { return value ? "yes" : "no"; }',
        'export function flag(value: boolean | undefined): string { return value ? "yes" : "no"; }',
        "export function optional(value: { name: string } | undefined): string | undefined { return value && value.name; }",
        "export function nullable(value: { name: string } | null): string | null { return value && value.name; }",
        "export function falsy(value: string | undefined): string | undefined { return value && value.toUpperCase(); }",
        "export function explicit(value: unknown): boolean { return typeof value === 'string' && value.length > 0; }",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      const { diagnostics } = parseLintOutput(result.stdout);
      expect(
        diagnostics
          .filter(({ code }) => code === "typescript(strict-boolean-expressions)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
      expect(
        diagnostics
          .filter(({ code }) => code === "typescript(prefer-optional-chain)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint distinguishes redundant iterator arrays from explicit snapshots", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.iterator-check-"));
  try {
    const file = join(directory, "iterators.mjs");
    writeFileSync(
      file,
      [
        "const values = [1, 2];",
        "const redundant = new Set(values.values().toArray());",
        "const direct = new Set(values.values());",
        "const snapshot = values.values().toArray();",
        "console.error(redundant, direct, snapshot.some((value) => value === 1));",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "unicorn(no-useless-iterator-to-array)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 2]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint validates statically resolved regex constructor patterns", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.regexp-constructor-check-"));
  try {
    const file = join(directory, "constructors.mjs");
    writeFileSync(
      file,
      [
        'const invalid = "(";',
        'console.error(new RegExp(invalid, "u"));',
        'const empty = "[]";',
        'console.error(new RegExp(empty, "u"));',
        'const misleading = "[á]";',
        'console.error(new RegExp(misleading, "u"));',
        'console.error(new RegExp("[a-z]+", "u"));',
        "console.error(/[]/u);",
        "console.error(/[a\u0301]/u);",
        'console.error(new RegExp("(", "u"));',
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      const { diagnostics } = parseLintOutput(result.stdout);
      expect(
        diagnostics
          .filter(({ code }) =>
            [
              "regexp(no-invalid-regexp)",
              "regexp(no-empty-character-class)",
              "regexp(no-misleading-unicode-character)",
            ].includes(code),
          )
          .map(({ code, severity, labels }) => [code, severity, labels[0].span.line])
          .toSorted((a, b) => String(a[0]).localeCompare(String(b[0]))),
      ).toEqual([
        ["regexp(no-empty-character-class)", "error", 3],
        ["regexp(no-empty-character-class)", "error", 8],
        ["regexp(no-invalid-regexp)", "error", 1],
        ["regexp(no-invalid-regexp)", "error", 10],
        ["regexp(no-misleading-unicode-character)", "error", 5],
        ["regexp(no-misleading-unicode-character)", "error", 9],
      ]);
      expect(
        diagnostics.filter(({ code }) =>
          [
            "eslint(no-empty-character-class)",
            "eslint(no-invalid-regexp)",
            "eslint(no-misleading-character-class)",
          ].includes(code),
        ),
      ).toEqual([]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint normalizes literal spelling, catch names, and DOM data attributes", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.literal-style-check-"));
  try {
    const file = join(directory, "spelling.mjs");
    writeFileSync(
      file,
      [
        String.raw`try { console.error(0x1f, "\u00af"); } catch (failure) { console.error(failure); }`,
        String.raw`try { console.error(0x1F, "\u00AF"); } catch (error) { console.error(error); }`,
        'export function legacy(node) { node.removeAttribute("data-ready"); }',
        "export function modern(node) { delete node.dataset.ready; }",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) =>
            [
              "unicorn(escape-case)",
              "unicorn(catch-error-name)",
              "unicorn(prefer-dom-node-dataset)",
            ].includes(code),
          )
          .map(({ code, severity, labels }) => [code, severity, labels[0].span.line])
          .toSorted((a, b) => String(a[0]).localeCompare(String(b[0]))),
      ).toEqual([
        ["unicorn(catch-error-name)", "warning", 1],
        ["unicorn(escape-case)", "warning", 1],
        ["unicorn(prefer-dom-node-dataset)", "warning", 3],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint uses suffixes for simple array types and generics for complex array types", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.array-type-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "arrays.ts");
    writeFileSync(
      file,
      [
        "export type SimpleGeneric = Array<string>;",
        "export type ComplexSuffix = { value: string }[];",
        "export type Simple = string[];",
        "export type Complex = Array<{ value: string }>;",
        "export type ReadonlySimple = readonly string[];",
        "export type ReadonlyComplex = ReadonlyArray<{ value: string }>;",
        "export type Tuple = Array<[number, string]>;",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(array-type)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["warning", 1],
        ["warning", 2],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint simplifies strict Boolean comparisons but preserves nullable and unknown guards", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.boolean-comparison-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "booleans.ts");
    writeFileSync(
      file,
      [
        "export function redundant(value: boolean): boolean { return value === true; }",
        "export function optional(value: boolean | undefined): boolean { return value === true; }",
        "export function untrusted(value: unknown): boolean { return value === true; }",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../cli/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(
            ({ code }) => code === "typescript(no-unnecessary-boolean-literal-compare)",
          )
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint rejects broad empty-object types but permits objects, unknown, and non-null intersections", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.empty-object-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "types.ts");
    writeFileSync(
      file,
      [
        "export type Broad = {};",
        "export interface Empty {}",
        "export type ObjectValue = object;",
        "export type UnknownValue = unknown;",
        "export type Defined<T> = T & {};",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../../docs/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-empty-object-type)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([
        ["error", 1],
        ["error", 2],
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("lint rejects unrelated generic parameters but preserves input-output relationships", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/config/tests/.generic-parameter-check-"));
  try {
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../../../../tsconfig.base.json", include: ["*.ts"] }),
    );
    const file = join(directory, "generics.ts");
    writeFileSync(
      file,
      [
        "export function unrelated<T extends string>(value: T): string { return value; }",
        "export function identity<T>(value: T): T { return value; }",
      ].join("\n"),
    );
    for (const cwd of [root, fileURLToPath(new URL("../../core/", import.meta.url))]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(
        parseLintOutput(result.stdout)
          .diagnostics.filter(({ code }) => code === "typescript(no-unnecessary-type-parameters)")
          .map(({ severity, labels }) => [severity, labels[0].span.line]),
      ).toEqual([["warning", 1]]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("workspace lint rejects unsafe assertions but accepts guarded narrowing", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  for (const name of ["core", "index", "providers", "config"]) {
    const workspace = join(root, "packages", name);
    const directory = mkdtempSync(join(workspace, "tests/.unsafe-assertion-check-"));
    try {
      const file = join(directory, "assertions.ts");
      writeFileSync(
        join(directory, "tsconfig.json"),
        JSON.stringify({
          extends: "../../../../tsconfig.base.json",
          include: ["*.ts"],
        }),
      );
      writeFileSync(
        file,
        [
          "function unsafe(value: unknown): string {",
          "  return value as string;",
          "}",
          "function safe(value: unknown): string {",
          '  if (typeof value !== "string") throw new TypeError("Expected a string");',
          "  return value;",
          "}",
          'const literal = "value" as const;',
          "console.error(unsafe(literal), safe(literal));",
        ].join("\n"),
      );
      for (const cwd of [root, workspace]) {
        const result = spawnSync(
          "vp",
          [
            "lint",
            "--config",
            join(root, "vite.config.ts"),
            "--no-ignore",
            "--format",
            "json",
            file,
          ],
          { cwd, encoding: "utf8" },
        );
        expect(result.status, `${cwd}\n${result.stdout}\n${result.stderr}`).toBe(1);
        expect(
          parseLintOutput(result.stdout)
            .diagnostics.filter(({ code }) => code === "typescript(no-unsafe-type-assertion)")
            .map(({ severity, labels }) => [severity, labels[0].span.line]),
          `${cwd}\n${result.stdout}\n${result.stderr}`,
        ).toEqual([["error", 2]]);
      }
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

test("TSDoc lint recognizes cssdoc tags without accepting unknown tags", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = mkdtempSync(join(root, "packages/core/src/.tsdoc-check-"));
  try {
    const file = join(directory, "tags.ts");
    const tags = [
      " * @module example",
      ...CSSDOC_TAGS.map((tag) =>
        tag.kind === "inline"
          ? ` * {@${tag.name}${tag.name === "private" ? "" : " example"}}`
          : ` * @${tag.name} example`,
      ),
      " * @unknownCssdocTag example",
    ].join("\n");
    writeFileSync(file, `/**\n${tags}\n */\nexport const example = 1;\n`);
    for (const cwd of [root, join(root, "packages/core")]) {
      const result = spawnSync(
        "vp",
        ["lint", "--config", join(root, "vite.config.ts"), "--no-ignore", "--format", "json", file],
        { cwd, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      const output = parseLintOutput(result.stdout);
      expect(
        output.diagnostics
          .filter(
            (diagnostic) =>
              diagnostic.code === "tsdoc(syntax)" &&
              diagnostic.message.startsWith("tsdoc-undefined-tag:"),
          )
          .map((diagnostic) => diagnostic.message),
        `${cwd}\n${result.stdout}\n${result.stderr}`,
      ).toEqual([
        'tsdoc-undefined-tag: The TSDoc tag "@unknownCssdocTag" is not defined in this configuration',
      ]);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("documentation lint accepts TSDoc return descriptions and rejects empty ones", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "tsdoc-check-");
  try {
    const file = join(directory, "returns.ts");
    const lint = () =>
      spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd: root,
        encoding: "utf8",
      });

    writeFileSync(
      file,
      "/** Returns a value.\n * @returns\n */\nexport const value = (): number => 1;\n",
    );
    const missing = lint();
    expect(missing.status).toBe(1);
    const output = parseLintOutput(missing.stdout);
    expect(output.diagnostics.map((diagnostic) => diagnostic.code)).toContain(
      "jsdoc(require-returns-description)",
    );

    writeFileSync(
      file,
      "/** Returns a value.\n * @returns The value.\n */\nexport const value = (): number => 1;\n",
    );
    expect(lint().status).toBe(0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("documentation lint checks parameter tags without requiring them on every function", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const directory = createRootFixture(root, "tsdoc-check-");
  try {
    const file = join(directory, "params.ts");
    const lint = (source: string) => {
      writeFileSync(file, source);
      const result = spawnSync("vp", ["lint", "--no-ignore", "--format", "json", file], {
        cwd: root,
        encoding: "utf8",
      });
      const output = parseLintOutput(result.stdout);
      return output.diagnostics.map((diagnostic) => diagnostic.code);
    };

    expect(
      lint(
        "/** Combines values.\n * @param first - First value.\n */\nexport function combine(first: number, second: number): number { return first + second; }\n",
      ),
    ).toContain("jsdoc(require-param)");
    expect(
      lint(
        "/** Combines values.\n * @param first\n */\nexport function combine(first: number): number { return first; }\n",
      ),
    ).toContain("jsdoc(require-param-description)");
    expect(
      lint(
        "/** Combines values.\n * @param\n */\nexport function combine(first: number): number { return first; }\n",
      ),
    ).toContain("jsdoc(require-param-name)");
    expect(lint("/** A value.\n * @public extra\n */\nexport const value = 1;\n")).toContain(
      "jsdoc(empty-tags)",
    );
    expect(
      lint(
        "/** Combines values. */\nexport function combine(first: number, second: number): number { return first + second; }\n",
      ),
    ).not.toContain("jsdoc(require-param)");
    expect(
      lint(
        "/** Combines values.\n * @param first - First value.\n * @param second - Second value.\n * @throws If the inputs cannot be combined.\n */\nexport function combine(first: number, second: number): number { return first + second; }\n",
      ),
    ).toEqual([]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the package type check fails on missing declarations and cleans its tarball", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-attw-test-"));
  try {
    const packageDir = join(directory, "package");
    const scratchDir = join(directory, "scratch");
    mkdirSync(packageDir);
    mkdirSync(scratchDir);
    symlinkSync(
      fileURLToPath(new URL("../../../node_modules", import.meta.url)),
      join(packageDir, "node_modules"),
      "junction",
    );
    writeFileSync(
      join(packageDir, "package.json"),
      JSON.stringify({
        name: "cssdoc-attw-test",
        version: "1.0.0",
        type: "module",
        exports: "./index.js",
      }),
    );
    writeFileSync(join(packageDir, "index.js"), "export const example = 1;\n");
    const script = fileURLToPath(
      new URL("../../../scripts/check-package-types.mts", import.meta.url),
    );
    const result = spawnSync(process.execPath, [script], {
      cwd: packageDir,
      encoding: "utf8",
      env: { ...process.env, TMPDIR: scratchDir, TMP: scratchDir, TEMP: scratchDir },
    });

    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toContain("ATTW: package has no type declarations");
    expect(readdirSync(scratchDir).filter((entry) => entry.startsWith("cssdoc-attw-"))).toEqual([]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
