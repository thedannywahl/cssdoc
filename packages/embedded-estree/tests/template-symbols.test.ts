import { parse } from "@babel/parser";
import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { findEstreeTemplateSymbols } from "../src/index.ts";

test("discovers scanner-owned host bindings and their exports across parsers", () => {
  const source = [
    'const label = "😀";',
    "export const Card = styled.div`.card { color: red }`;",
    "const shared = css`.shared { color: blue }`;",
    "export { shared as styles };",
    "const Box = styled(Card)`.box {}`;",
    'const Form = styled("form").attrs({ role: "form" })`.form {}`;',
    "function render() { const Card = styled.div`.local {}`; }",
    "const other = html`.not-css {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(oxc.errors).toEqual([]);

  const expected = [
    ["Card", "component", true, ".card { color: red }"],
    ["shared", "composition", true, ".shared { color: blue }"],
    ["Box", "component", false, ".box {}"],
    ["Form", "component", false, ".form {}"],
    ["Card", "component", false, ".local {}"],
  ];
  for (const program of [babel, oxc.program]) {
    const symbols = findEstreeTemplateSymbols(program, projection);

    expect(
      symbols.map(({ name, kind, exported, start, end }) => [
        name,
        kind,
        exported,
        source.slice(start, end),
      ]),
    ).toEqual(expected);

    for (const symbol of symbols) {
      expect(source.slice(symbol.nameStart, symbol.nameEnd)).toBe(symbol.name);
    }
  }
});

test("requires scanner region evidence rather than inventing host symbols", () => {
  const source = "const card = styled.div`.card {}`;";
  const { program } = parseSync("fixture.ts", source);
  const projection = projectCssWithInterpolations(source, { host: "js" });

  expect(findEstreeTemplateSymbols(program, { ...projection, regions: [] })).toEqual([]);
  expect(() =>
    findEstreeTemplateSymbols(program, { css: projection.css, interpolations: [] }),
  ).toThrow("Template symbol discovery requires scanner regions.");
});

test("distinguishes default, type-only, and re-exported names", () => {
  const source = [
    'export { Remote } from "./other";',
    "export type { Mixed };",
    "const Remote = styled.div`.remote {}`;",
    "const Mixed = styled.div`.mixed {}`;",
    "const Local = styled.div`.local {}`;",
    "export default Local;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const { program, errors } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(errors).toEqual([]);
  expect(
    findEstreeTemplateSymbols(program, projection).map(({ name, exported }) => [name, exported]),
  ).toEqual([
    ["Remote", false],
    ["Mixed", false],
    ["Local", true],
  ]);
});

test("retains actual exported names without attributing exports to shadowed bindings", () => {
  const source = [
    "export const Card = styled.div`.card {}`;",
    "export { Card as Button, Card as 'card-element' };",
    "export default Card;",
    "const Internal = css`.internal {}`;",
    "export type { Internal as TypeOnly };",
    "export { Remote as External } from './remote';",
    "function render() { const Card = styled.div`.local {}`; }",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    expect(
      findEstreeTemplateSymbols(program, projection).map(({ name, exportedNames }) => [
        name,
        exportedNames,
      ]),
    ).toEqual([
      ["Card", ["Card", "Button", "card-element", "default"]],
      ["Internal", []],
      ["Card", []],
    ]);
  }
});
