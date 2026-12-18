import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { findEstreeRecordOwners } from "../src/index.ts";

test("associates outer and inner doc records with their template bindings", () => {
  const source = [
    'const label = "😀"; /** @component button */',
    "const Button = styled.button`",
    "  color: red;",
    "  /** @component icon */ .icon {}",
    "`;",
    "const Anonymous = css`",
    "  /** @component shared */ .shared {}",
    "`;",
  ].join("\r\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(
    findEstreeRecordOwners(source, projection, program, entries).map(({ entry, template }) => [
      entry.name,
      template.name,
    ]),
  ).toEqual([
    ["button", "Button"],
    ["icon", "Button"],
    ["shared", "Anonymous"],
  ]);
});

test("does not associate records from unrecognized or anonymous templates", () => {
  const source = [
    "/** @component card */",
    "export default styled.div`.card {}`;",
    "/** @component icon */",
    "const Icon = styled.div`.icon {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(
    findEstreeRecordOwners(source, projection, program, entries).map(({ entry }) => entry.name),
  ).toEqual(["icon"]);
});

test("does not attribute unrelated or ambiguous outer comments to a template", () => {
  const source = [
    "/** @component unrelated */",
    "const count = 1;",
    "const Card = styled.div`.card {}`;",
    "/** @component ambiguous */",
    "const other = 1, Button = styled.button`.button {}`;",
    "/** @component exported */",
    "export const Icon = styled.div`.icon {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(
    findEstreeRecordOwners(source, projection, program, entries).map(({ entry, template }) => [
      entry.name,
      template.name,
    ]),
  ).toEqual([["exported", "Icon"]]);
});

test("rejects mismatched record positions instead of attributing them to a template", () => {
  const source = "/** @component card */ const Card = styled.div`.card {}`;";
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const [entry] = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(() =>
    findEstreeRecordOwners(source, projection, program, [
      { ...entry, source: { line: 1, column: 2 } },
    ]),
  ).toThrow("Record source position must identify a doc comment");
});
