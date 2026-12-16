import { parse } from "@babel/parser";
import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { createBabelEmbeddedOptions } from "../src/babel.ts";
import {
  findEstreeCompositionReferences,
  findEstreeRecordReferences,
  findEstreeSelectorReferences,
  findEstreeUndocumentedSelectorReferences,
} from "../src/index.ts";
import { createOxcEmbeddedOptions } from "../src/oxc.ts";

test("connects unique records through direct same-file template uses", () => {
  const source = [
    'const label = "😀";',
    "/** @component button */",
    "const Button = styled.button`.button {}`;",
    "/** @component shared */",
    "const shared = css`.shared {}`;",
    "/** @component card */",
    "const Card = styled.div`${shared}; ${Button}:hover .card {}`;",
  ].join("\r\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    const references = findEstreeRecordReferences(source, projection, program, entries);

    expect(
      references.map((reference) => [
        source.slice(reference.start, reference.end),
        reference.owner.name,
        reference.target.name,
        reference.kind,
      ]),
    ).toEqual([
      ["${shared}", "card", "shared", "composition"],
      ["${Button}", "card", "button", "component"],
    ]);
  }
});

test("selects only documented composition templates in standalone statements", () => {
  const source = [
    'const label = "😀";',
    "/** @component shared */",
    "const shared = css`.shared { --tone: red; }`;",
    "/** @component button */",
    "const Button = styled.button`color: red;`;",
    "const undocumented = css`color: blue;`;",
    "/** @component card */",
    "const Card = styled.div`",
    "  ${shared};",
    "  ${Button};",
    "  ${undocumented};",
    "  color: ${shared};",
    "  .card-${shared} {}",
    "`;",
  ].join("\r\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    const references = findEstreeCompositionReferences(source, projection, program, entries);

    expect(references).toMatchObject([
      {
        start: source.indexOf("${shared}"),
        end: source.indexOf("${shared}") + "${shared}".length,
        owner: { name: "card" },
        target: { name: "shared" },
        kind: "composition",
      },
    ]);
  }
});

test("does not choose an owner when the containing template has multiple records", () => {
  const source = [
    "/** @component button */",
    "const Button = styled.button`.button {}`;",
    "/** @component card */",
    "const Card = styled.div`/** @component icon */ .icon {} ${Button}:hover .card {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(findEstreeRecordReferences(source, projection, program, entries)).toEqual([]);
});

test("does not attribute a reference to a later record in the same template", () => {
  const source = [
    "/** @component button */",
    "const Button = styled.button`.button {}`;",
    "const Card = styled.div`${Button}:hover .card {} /** @component card */ .card {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(findEstreeRecordReferences(source, projection, program, entries)).toEqual([]);
});

test("does not choose between multiple records or infer missing target records", () => {
  const source = [
    "/** @component button */",
    "const Button = styled.button`/** @component icon */ .icon {}`;",
    "const undocumented = css`.undocumented {}`;",
    "/** @component card */",
    "const Card = styled.div`${Button} ${undocumented} .card {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(findEstreeRecordReferences(source, projection, program, entries)).toEqual([]);
});

test("selects only complete selector nodes from linked interpolations", () => {
  const source = [
    "/** @component button */",
    "const Button = styled.button`.button {}`;",
    "/** @component card */",
    "const Card = styled.div`",
    "  ${Button}:hover .card { color: ${Button}; }",
    "  .card-${Button} {}",
    "  prefix${Button} {}",
    "  [data-name='${Button}'] {}",
    "  :not(${Button}) {}",
    "`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  const references = findEstreeSelectorReferences(source, projection, program, entries, {
    host: "js",
  });

  expect(references).toHaveLength(1);
  expect(references[0].start).toBe(source.indexOf("${Button}"));
  expect(references[0].target.name).toBe("button");
});

test("identifies only unambiguously undocumented component selectors", () => {
  const source = [
    'const label = "😀";',
    "const Missing = styled.button`color: red;`;",
    "/** @component known {@private} */",
    "const Known = styled.button`color: blue;`;",
    "const shared = css`color: red;`;",
    "/** @component card */",
    "const Card = styled.div`",
    "  ${Missing}:hover .card { color: ${Missing}; }",
    "  ${Known}:focus .card {}",
    "  ${shared} .card {}",
    "  .card-${Missing} {}",
    "`;",
  ].join("\r\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    const references = findEstreeUndocumentedSelectorReferences(
      source,
      projection,
      program,
      entries,
      {
        host: "js",
      },
    );

    expect(references).toHaveLength(1);
    expect(references[0].start).toBe(source.indexOf("${Missing}"));
    expect(source.slice(references[0].start, references[0].end)).toBe("${Missing}");
  }
});

test("does not diagnose shadowed or reassigned component bindings as undocumented", () => {
  const source = [
    "let Button = styled.button`color: red;`;",
    "Button = other;",
    "function render(Button) {",
    "  return css`${Button}:hover .card {}`;",
    "}",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(
    findEstreeUndocumentedSelectorReferences(source, projection, program, entries, { host: "js" }),
  ).toEqual([]);
});

test("host adapters expose source-relative undocumented selector evidence", () => {
  const source = [
    'const label = "😀";',
    "const Missing = styled.button`color: red;`;",
    "/** @component card */",
    "const Card = styled.div`${Missing}:hover .card { color: ${Missing}; }`;",
  ].join("\r\n");
  for (const create of [createOxcEmbeddedOptions, createBabelEmbeddedOptions]) {
    const options = { ...create("fixture.ts"), host: "js" as const };
    const projection = projectCssWithInterpolations(source, options);
    const entries = parseCssDocsFromSource(source, options);
    const references = options.findUndocumentedSelectorReferences(
      source,
      projection,
      entries,
      options,
    );
    const start = source.indexOf("${Missing}");

    expect(references).toEqual([{ name: "Missing", start, end: start + "${Missing}".length }]);
  }
});
