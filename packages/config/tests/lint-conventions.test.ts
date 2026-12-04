import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, expect, test, vi } from "vite-plus/test";

import { CSSDOC_TAG_NAMES } from "../../spec/src/index.ts";
import { createRootFixture, parseLintOutput } from "./toolchain-fixture.ts";

vi.setConfig({ testTimeout: 30_000 });

afterAll(() => vi.resetConfig());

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
