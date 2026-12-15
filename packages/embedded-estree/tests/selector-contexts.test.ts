import { toJson } from "@cssdoc/core";
import { ArkErrors, validateCssDocModel } from "@cssdoc/core/schema";
import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { withEstreeSelectorContexts } from "../src/index.ts";

test("attaches source-qualified selector contexts without mutating parsed records", () => {
  const source = [
    "/** @component button */ const Button = styled.button`.button {}`;",
    "/** @component card */ const Card = styled.div`${Button}:hover .card {}`;",
  ].join("\n");
  const sourceKey = "components/card.ts";
  const options = { host: "js" as const, fileName: sourceKey };
  const projection = projectCssWithInterpolations(source, options);
  const entries = parseCssDocsFromSource(source, options);
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  const result = withEstreeSelectorContexts(
    source,
    projection,
    program,
    entries,
    sourceKey,
    options,
  );
  const start = source.indexOf("${Button}");

  expect(result[1].selectorContexts).toEqual([
    { target: { name: "button", kind: "component", sourceKey }, start, end: start + 9 },
  ]);
  expect(validateCssDocModel(result)).not.toBeInstanceOf(ArkErrors);
  expect(toJson(result)).toContain('"selectorContexts"');
  expect(entries[1].selectorContexts).toBeUndefined();
  expect(() =>
    withEstreeSelectorContexts(source, projection, program, result, sourceKey, options),
  ).toThrow("Cannot replace existing selector contexts");
});

test("rejects unsafe and mismatched source identities", () => {
  const source = "/** @component button */ const Button = styled.button`.button {}`;";
  const options = { host: "js" as const, fileName: "button.ts" };
  const projection = projectCssWithInterpolations(source, options);
  const entries = parseCssDocsFromSource(source, options);
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  expect(() =>
    withEstreeSelectorContexts(source, projection, program, entries, "../button.ts"),
  ).toThrow("portable source key");
  expect(() =>
    withEstreeSelectorContexts(source, projection, program, entries, "other.ts"),
  ).toThrow("Every record must use");
});

test("does not promote composition uses or ambiguous record identities into selector contexts", () => {
  const source = [
    "/** @component button */ const Button = styled.button`.button {}`;",
    "/** @component button */ const Other = styled.div`.button {}`;",
    "/** @component shared */ const shared = css`.shared {}`;",
    "/** @component card */ const Card = styled.div`${Button} ${shared} .card {}`;",
  ].join("\n");
  const sourceKey = "components.ts";
  const options = { host: "js" as const, fileName: sourceKey };
  const projection = projectCssWithInterpolations(source, options);
  const entries = parseCssDocsFromSource(source, options);
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });

  const result = withEstreeSelectorContexts(
    source,
    projection,
    program,
    entries,
    sourceKey,
    options,
  );

  expect(result.find(({ name }) => name === "card")?.selectorContexts).toBeUndefined();
});
