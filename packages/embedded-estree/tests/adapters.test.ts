import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { createBabelEmbeddedOptions, createBabelInterpolationResolver } from "../src/babel.ts";
import { createEstreeInterpolationResolver } from "../src/index.ts";
import { createOxcEmbeddedOptions, createOxcInterpolationResolver } from "../src/oxc.ts";

test.each([
  ["Babel", createBabelInterpolationResolver],
  ["Oxc", createOxcInterpolationResolver],
])(
  "%s adapter resolves typed host source and preserves UTF-16 offsets",
  (_name, createResolver) => {
    const source = [
      'const label = "😀";',
      'const size: string = "big";',
      "/** @component card */",
      "const styles = css`.card {} .card--${ size /* comment */ } {}`;",
    ].join("\n");
    const [entry] = parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: createResolver("fixture.ts"),
    });

    expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--big"]);
  },
);

test.each([
  ["Babel", createBabelInterpolationResolver],
  ["Oxc", createOxcInterpolationResolver],
])("%s adapter reports host parse errors", (_name, createResolver) => {
  const source = "/** @component card */ const styles = css`.card {}`; const = ;";

  expect(() =>
    parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: createResolver("fixture.ts"),
    }),
  ).toThrow("Unexpected token");
});

test.each([
  ["Babel", createBabelInterpolationResolver],
  ["Oxc", createOxcInterpolationResolver],
])("%s adapter parses TSX and rejects a binding with a possible write", (_name, createResolver) => {
  const source = [
    'let size: string = "big";',
    'size = "small";',
    "/** @component card */ const styles = css`.card {} .card--${size} {}`;",
    "const element = <div />;",
  ].join("\n");
  const [entry] = parseCssDocsFromSource(source, {
    host: "js",
    resolveInterpolations: createResolver("fixture.tsx"),
  });

  expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--*"]);
});

test("the Babel adapter accepts JSX in JavaScript hosts", () => {
  const source = [
    'const size = "big";',
    "const element = <div />;",
    "/** @component card */ const styles = css`.card {} .card--${size} {}`;",
  ].join("\n");
  const [entry] = parseCssDocsFromSource(source, createBabelEmbeddedOptions("fixture.jsx"));

  expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--big"]);
});

test("adapters agree with an injected ESTree on values and exact UTF-16 ranges", () => {
  const source = [
    "export {};",
    'const label = "é😀";',
    'const size = "big";',
    "let tone = `soft`;",
    "/** @component card */",
    "const styles = css`.card {} .card--${ size /* comment */ } {} .card--${tone} {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const sizeStart = source.indexOf("${ size");
  const toneStart = source.indexOf("${tone}");
  const expected = [
    { start: sizeStart, end: source.indexOf("}", sizeStart) + 1, kind: "literal", value: "big" },
    { start: toneStart, end: toneStart + "${tone}".length, kind: "literal", value: "soft" },
  ];
  const parsed = parseSync("fixture.ts", source, { sourceType: "unambiguous" });

  expect(parsed.errors).toEqual([]);

  for (const resolver of [
    createEstreeInterpolationResolver(parsed.program),
    createBabelInterpolationResolver("fixture.ts"),
    createOxcInterpolationResolver("fixture.ts"),
  ]) {
    expect(resolver(source, projection)).toEqual(expected);
  }
});

test.each([
  ["Babel", createBabelEmbeddedOptions],
  ["Oxc", createOxcEmbeddedOptions],
])("%s combines parser-backed scanning and resolution", (_name, createOptions) => {
  const options = createOptions("fixture.ts");
  const source = [
    'const html = "<style>.ghost {}</style>";',
    'const size: string = "big";',
    "/** @component card */ const style = css`.card {} .card--${size} {}`;",
  ].join("\n");
  const [entry] = parseCssDocsFromSource(source, options);

  expect(entry.name).toBe("card");
  expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--big"]);

  const program = options.getProgram(source);

  expect(options.getProgram(source)).toBe(program);
  expect(options.getProgram(`${source}\nconst other = 1;`)).not.toBe(program);
});

test.each([
  ["Babel", createBabelEmbeddedOptions],
  ["Oxc", createOxcEmbeddedOptions],
])("%s supplies template evidence through its shared host parse", (_name, createOptions) => {
  const options = createOptions("fixture.ts");
  const source = [
    'import Button from "./button";',
    "/** @component card */",
    "export const Card = styled.div`${Button}:hover .card {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, options);
  const entries = parseCssDocsFromSource(source, { ...options, fileName: "fixture.ts" });
  const program = options.getProgram(source);
  const evidence = options.analyzeTemplates(source, projection, entries, options);

  expect(options.getProgram(source)).toBe(program);
  expect(evidence.imports).toMatchObject([
    { importedName: "default", owner: { name: "card" }, context: "selector" },
  ]);
  expect(evidence.exports).toMatchObject([
    { exportedName: "Card", entry: { name: "card" }, kind: "component" },
  ]);
});

test.each([
  ["Babel", createBabelEmbeddedOptions],
  ["Oxc", createOxcEmbeddedOptions],
])("%s distinguishes imported statements from selectors and values", (_name, createOptions) => {
  const options = createOptions("fixture.ts");
  const source = [
    'import Button from "./button";',
    'import { shared } from "./shared";',
    "/** @component card */",
    "const Card = styled.div`",
    "  ${shared};",
    "  ${Button}:hover .card { color: ${shared}; }",
    "  .card-${shared} {}",
    "`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, options);
  const entries = parseCssDocsFromSource(source, { ...options, fileName: "fixture.ts" });

  const { imports } = options.analyzeTemplates(source, projection, entries, options);

  expect(imports.map(({ importedName, context, start }) => [importedName, context, start])).toEqual(
    [
      ["shared", "statement", source.indexOf("${shared}")],
      ["default", "selector", source.indexOf("${Button}")],
    ],
  );
});

test.each([
  ["Babel", createBabelEmbeddedOptions],
  ["Oxc", createOxcEmbeddedOptions],
])("%s retains local composition evidence in host analysis", (_name, createOptions) => {
  const options = createOptions("fixture.ts");
  const source = [
    "/** @component shared */",
    "const shared = css`.shared { --tone: red; }`;",
    "/** @component card */",
    "const Card = styled.div`${shared};`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, options);
  const entries = parseCssDocsFromSource(source, { ...options, fileName: "fixture.ts" });
  const { compositions } = options.analyzeTemplates(source, projection, entries, options);

  expect(compositions).toMatchObject([
    {
      owner: { name: "card" },
      target: { name: "shared" },
      start: source.indexOf("${shared}"),
      end: source.indexOf("${shared}") + "${shared}".length,
    },
  ]);
});
