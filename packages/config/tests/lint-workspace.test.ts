import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, expect, test, vi } from "vite-plus/test";

import tsdocConfig from "../../../tsdoc.json" with { type: "json" };
import { CSSDOC_TAGS } from "../../spec/src/index.ts";
import { createRootFixture, isObject, parseLintOutput } from "./toolchain-fixture.ts";

vi.setConfig({ testTimeout: 30_000 });

afterAll(() => vi.resetConfig());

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
      new URL("../../../scripts/package/check-package-types.mts", import.meta.url),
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
