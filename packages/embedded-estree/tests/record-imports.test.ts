import { parse } from "@babel/parser";
import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { resolveTemplateImports, withImportedSelectorContexts } from "../../index/src/index.ts";
import {
  findEstreeRecordExports,
  findEstreeRecordImports,
  findEstreeSelectorImports,
} from "../src/index.ts";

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

test("selects only complete selector nodes from imported interpolations", () => {
  const source = [
    'import Button from "./button";',
    "/** @component card */",
    "const Card = styled.div`",
    "  ${Button}:hover .card { color: ${Button}; }",
    "  .card-${Button} {}",
    "  [data-name='${Button}'] {}",
    "  :not(${Button}) {}",
    "`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  const references = findEstreeSelectorImports(source, projection, program, entries, {
    host: "js",
  });

  expect(references).toHaveLength(1);
  expect(references[0]).toMatchObject({
    start: source.indexOf("${Button}"),
    importedName: "default",
    owner: { name: "card" },
  });
});

test("links parsed cross-file import evidence to a documented exported template", () => {
  const targetText = [
    "/** @component button */",
    "const Button = styled.button`.button {}`;",
    "export { Button as Action };",
  ].join("\n");
  const sourceText = [
    'import { Action as Button } from "./button";',
    "/** @component card */",
    "const Card = styled.div`${Button}:hover .card {}`;",
  ].join("\n");
  const project = (text: string, fileName: string) => {
    const projection = projectCssWithInterpolations(text, { host: "js" });
    const entries = parseCssDocsFromSource(text, { host: "js", fileName });
    const { program } = parseSync("fixture.ts", text, { sourceType: "module" });
    return { projection, entries, program };
  };
  const target = project(targetText, "ui/button.ts");
  const source = project(sourceText, "ui/card.ts");
  const exports = findEstreeRecordExports(
    targetText,
    target.projection,
    target.program,
    target.entries,
  );
  const imports = findEstreeSelectorImports(
    sourceText,
    source.projection,
    source.program,
    source.entries,
    { host: "js" },
  );
  const result = resolveTemplateImports(
    [
      { sourceKey: "ui/card.ts", imports, exports: [] },
      {
        sourceKey: "ui/button.ts",
        imports: [],
        exports: exports.map(({ exportedName, entry, template }) => ({
          exportedName,
          entry,
          kind: template.kind,
        })),
      },
    ],
    { complete: true },
  );

  expect(result).toMatchObject([
    {
      status: "resolved",
      sourceKey: "ui/card.ts",
      targetSourceKey: "ui/button.ts",
      reference: { owner: { name: "card" }, importedName: "Action" },
      target: { entry: { name: "button" }, kind: "component" },
    },
  ]);

  const [card] = withImportedSelectorContexts(
    "ui/card.ts",
    [
      { sourceKey: "ui/card.ts", entries: source.entries },
      { sourceKey: "ui/button.ts", entries: target.entries },
    ],
    result,
  );

  expect(card.selectorContexts).toMatchObject([
    { target: { name: "button", sourceKey: "ui/button.ts" } },
  ]);
});
