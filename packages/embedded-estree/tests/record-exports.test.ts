import { parse } from "@babel/parser";
import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { findEstreeRecordExports } from "../src/index.ts";

test("connects named and default exports to uniquely documented templates", () => {
  const source = [
    "/** @component button {@private} */",
    "export const Button = styled.button`.button {}`;",
    "export { Button as Action };",
    "export default Button;",
    "/** @component shared */",
    "const shared = css`.shared {}`;",
    "export { shared as styles };",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    const exports = findEstreeRecordExports(source, projection, program, entries);

    expect(
      exports.map(({ exportedName, entry, template }) => [exportedName, entry.name, template.kind]),
    ).toEqual([
      ["Button", "button", "component"],
      ["Action", "button", "component"],
      ["default", "button", "component"],
      ["styles", "shared", "composition"],
    ]);
    expect(exports[0].entry.visibility).toBe("internal");
  }
});

test("omits reassigned, shadowed, undocumented, and multiply documented templates", () => {
  const source = [
    "/** @component changed */",
    "export let Changed = styled.div`.changed {}`;",
    "Changed = other;",
    "/** @component shadowed */",
    "export const Shadowed = styled.div`.shadowed {}`;",
    "function render() { const Shadowed = other; }",
    "export const Undocumented = css`.undocumented {}`;",
    "/** @component parent */",
    "export const Parent = styled.div`/** @component child */ .child {}`;",
    "/** @component old */",
    "export var Old = css`.old {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(findEstreeRecordExports(source, projection, program, entries)).toEqual([]);
});

test("omits all exports when dynamic scope prevents reliable binding analysis", () => {
  const source = [
    "/** @component button */",
    "export const Button = styled.button`.button {}`;",
    "eval(code);",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(findEstreeRecordExports(source, projection, program, entries)).toEqual([]);
});
