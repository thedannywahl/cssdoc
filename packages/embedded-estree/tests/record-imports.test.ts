import { parse } from "@babel/parser";
import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { findEstreeRecordImports } from "../src/index.ts";

test("associates named and default imports with their containing records", () => {
  const source = [
    'import Button, { shared as styles } from "./button";',
    "/** @component card */",
    "const Card = styled.div`${Button}:hover { color: red } ${styles}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    const imports = findEstreeRecordImports(source, projection, program, entries);

    expect(
      imports.map(({ owner, importedName, specifier, start, end }) => [
        owner.name,
        importedName,
        specifier,
        source.slice(start, end),
      ]),
    ).toEqual([
      ["card", "default", "./button", "${Button}"],
      ["card", "shared", "./button", "${styles}"],
    ]);
  }
});

test("omits references before the record or in a template with multiple records", () => {
  const source = [
    'import Button from "./button";',
    "const Card = styled.div`${Button} {} /** @component card */ .card {}`;",
    "/** @component parent */",
    "const Parent = styled.div`/** @component child */ .child {} ${Button} {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(findEstreeRecordImports(source, projection, program, entries)).toEqual([]);
});
