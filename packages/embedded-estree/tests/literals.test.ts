import { parseCssDocsFromSource } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { createEstreeInterpolationResolver } from "../src/index.ts";
import { literalBindings } from "../src/literal-bindings.ts";

test("ignores incomplete and dynamic template initializers", () => {
  const initializers = [
    { type: "TemplateLiteral", expressions: [] },
    { type: "TemplateLiteral", expressions: [], quasis: [] },
    { type: "TemplateLiteral", expressions: [{ type: "Identifier" }], quasis: [null, null] },
    {
      type: "TemplateLiteral",
      expressions: [],
      quasis: [{ type: "TemplateElement", value: null }],
    },
    {
      type: "TemplateLiteral",
      expressions: [],
      quasis: [{ type: "TemplateElement", value: { cooked: "valid" } }],
    },
  ];
  const program = {
    type: "Program" as const,
    start: 0,
    end: 100,
    sourceType: "module",
    body: initializers.map((initializer, index) => ({
      type: "VariableDeclaration",
      kind: "const",
      declarations: [
        {
          type: "VariableDeclarator",
          id: { type: "Identifier", name: `binding${index}` },
          init: { ...initializer, start: index * 10, end: index * 10 + 5 },
        },
      ],
    })),
  };

  expect(literalBindings(program).map(({ name, value }) => ({ name, value }))).toEqual([
    { name: "binding4", value: "valid" },
  ]);
});

function modifiers(source: string): string[] {
  const parsed = parseSync("fixture.ts", source, { sourceType: "module" });
  if (parsed.errors.length > 0) {
    throw new Error(parsed.errors.map((error) => error.message).join("\n"));
  }
  const [entry] = parseCssDocsFromSource(source, {
    host: "js",
    resolveInterpolations: createEstreeInterpolationResolver(parsed.program),
  });
  return entry.modifiers.map(({ name }) => name).sort();
}

test("resolves direct string bindings without shifting embedded offsets", () => {
  const source = [
    'const label = "😀";',
    'const size = "big";',
    "let tone = `soft`;",
    "/** @component card */",
    "const styles = css`.card {} .card--${ size /* comment */ } {} .card--${tone} {}`;",
  ].join("\n");

  expect(modifiers(source)).toEqual(["card--big", "card--soft"]);
});

test("resolves repeated uses across separate CSS templates", () => {
  const source = [
    'const size = "big";',
    "/** @component card */ const a = css`.card {} .card--${size} {}`;",
    "/** @component box */ const b = css`.box {} .box--${size} {}`;",
  ].join("\n");
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });
  const entries = parseCssDocsFromSource(source, {
    host: "js",
    resolveInterpolations: createEstreeInterpolationResolver(program),
  });

  expect(entries.map((entry) => entry.modifiers.map(({ name }) => name))).toEqual([
    ["card--big"],
    ["box--big"],
  ]);
});

test.each([
  ['let size = "big"; size = "small";', "${size}"],
  ['let size = "big"; size++;', "${size}"],
  ['let size = "big"; ({ size } = other);', "${size}"],
  ['let size = "big"; for (size of values) {}', "${size}"],
  ['const size = "big"; function f(size) { return size; }', "${size}"],
  ['const size = "big"; function f() { enum size { Small } }', "${size}"],
  ['const size = "big"; eval("size = other");', "${size}"],
  ['const size = "big";', "${String(size)}"],
])("leaves ambiguous binding %s unresolved", (declarations, expression) => {
  const source = `${declarations}\n/** @component card */ const styles = css\`.card {} .card--${expression} {}\`;`;

  expect(modifiers(source)).toEqual(["card--*"]);
});

test("resolves bindings that have ordinary reads outside CSS", () => {
  const source = [
    'let size = "big";',
    "console.log(size);",
    "/** @component card */ const styles = css`.card {} .card--${size} {}`;",
  ].join("\n");

  expect(modifiers(source)).toEqual(["card--big"]);
});

test("does not mistake unrelated loop declarations for writes to a binding", () => {
  const source = [
    'const size = "big";',
    "for (const value of values) { console.log(value); }",
    "/** @component card */ const styles = css`.card {} .card--${size} {}`;",
  ].join("\n");

  expect(modifiers(source)).toEqual(["card--big"]);
});

test("resolves lexical bindings within a function or block", () => {
  const source = [
    "function render() {",
    '  const size = "big";',
    "  /** @component card */ return css`.card {} .card--${size} {}`;",
    "}",
  ].join("\n");

  expect(modifiers(source)).toEqual(["card--big"]);
});

test("does not resolve a binding outside its lexical scope", () => {
  const source = [
    '{ const size = "big"; }',
    "/** @component card */ const styles = css`.card {} .card--${size} {}`;",
  ].join("\n");

  expect(modifiers(source)).toEqual(["card--*"]);
});

test("does not resolve a binding before its initialization", () => {
  const source = [
    "/** @component card */ const styles = css`.card {} .card--${size} {}`;",
    'const size = "big";',
  ].join("\n");

  expect(modifiers(source)).toEqual(["card--*"]);
});

test("keeps script-global let bindings dynamic", () => {
  const source =
    'let size = "big"; /** @component card */ const styles = css`.card {} .card--${size} {}`;';
  const { program } = parseSync("fixture.js", source, { sourceType: "script" });
  const [entry] = parseCssDocsFromSource(source, {
    host: "js",
    resolveInterpolations: createEstreeInterpolationResolver(program),
  });

  expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--*"]);
});

test("does not mistake a function's implicit arguments for a global binding", () => {
  const source = [
    'const arguments = "big";',
    "function render() {",
    "/** @component card */ const styles = css`.card {} .card--${arguments} {}`;",
    "}",
  ].join("\n");
  const { program } = parseSync("fixture.js", source, { sourceType: "script" });
  const [entry] = parseCssDocsFromSource(source, {
    host: "js",
    resolveInterpolations: createEstreeInterpolationResolver(program),
  });

  expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--*"]);
});
