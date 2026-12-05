import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, expect, test, vi } from "vite-plus/test";

import { createRootFixture, parseLintOutput } from "./toolchain-fixture.ts";

vi.setConfig({ testTimeout: 30_000 });

afterAll(() => vi.resetConfig());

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
