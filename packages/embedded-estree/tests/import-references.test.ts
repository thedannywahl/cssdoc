import { parse } from "@babel/parser";
import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { findEstreeImportReferences } from "../src/index.ts";

test("collects direct value imports with scanner-owned UTF-16 ranges", () => {
  const source = [
    'import Button, { shared as common, type Skip } from "./button";',
    'import type { TypeOnly } from "./types";',
    'import * as tokens from "./tokens";',
    'const label = "😀";',
    "const sheet = css`${common} ${Button}:hover .card {} ${TypeOnly} ${Skip} ${tokens}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    const references = findEstreeImportReferences(program, projection);

    expect(
      references.map(({ localName, importedName, specifier, start, end }) => [
        localName,
        importedName,
        specifier,
        source.slice(start, end),
      ]),
    ).toEqual([
      ["common", "shared", "./button", "${common}"],
      ["Button", "default", "./button", "${Button}"],
    ]);
  }
});

test("resolves string-literal export names in imports", () => {
  const source = [
    'import { "button-view" as Button } from "./button";',
    "const sheet = css`${Button}:hover .card {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    expect(findEstreeImportReferences(program, projection)).toMatchObject([
      { localName: "Button", importedName: "button-view", specifier: "./button" },
    ]);
  }
});

test("resolves imports from ESTree nodes using range tuples instead of start and end", () => {
  const source = 'import Button from "./button"; const sheet = css`${Button}:hover .card {}`;';
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const { program } = parse(source, { sourceType: "module", plugins: ["estree"] });
  const serialized = JSON.stringify(program, (_key: string, value: unknown): unknown => {
    if (
      typeof value === "object" &&
      value !== null &&
      "start" in value &&
      "end" in value &&
      typeof value.start === "number" &&
      typeof value.end === "number"
    ) {
      return { ...value, range: [value.start, value.end], start: undefined, end: undefined };
    }
    return value;
  });
  const rangeOnly: unknown = JSON.parse(serialized);
  if (typeof rangeOnly !== "object" || rangeOnly === null || !("body" in rangeOnly)) {
    throw new Error("Missing ESTree program");
  }

  expect(findEstreeImportReferences({ ...rangeOnly, type: "Program" }, projection)).toMatchObject([
    { localName: "Button", importedName: "default", specifier: "./button" },
  ]);
});

test.each([
  "function render(Button: unknown) { return Button; }",
  "Button = other;",
  'eval("Button = other");',
])("leaves ambiguous imported bindings unresolved: %s", (hazard) => {
  const source = [
    'import Button from "./button";',
    hazard,
    "const sheet = css`${Button}:hover .card {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(findEstreeImportReferences(program, projection)).toEqual([]);
});

test("requires scanner regions for import discovery", () => {
  const source = 'import Button from "./button"; const sheet = css`${Button}:hover {}`;';
  const { program } = parseSync("fixture.ts", source);

  expect(() => findEstreeImportReferences(program, { css: source, interpolations: [] })).toThrow(
    "Import reference discovery requires scanner regions.",
  );
});
