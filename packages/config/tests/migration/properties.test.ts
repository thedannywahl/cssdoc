import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { migrateCssDocDirectivesText } from "../../src/migrate.ts";
import { inspectLegacyPropertySyntax } from "../../src/migration/properties.ts";

test("migrates positional property syntax and leaves explicit metadata intact", () => {
  const source = `/**
 * @component card
 * @property --color <color> - Color.
 * @cssproperty --size <length> - Size.
 * @property --gap {@syntax "<length>"} - Gap.
 */
.card {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content).toContain('@property --color {@syntax "<color>"} - Color.');
  expect(result.content).toContain('@property --size {@syntax "<length>"} - Size.');
  expect(result.content).toContain('@property --gap {@syntax "<length>"} - Gap.');
  expect(result.report.files[0]?.issues).toEqual([]);
});

test.each([
  "@property --color <color | length> - Ambiguous.",
  '@property --color <color> {@syntax "<length>"} - Conflicting.',
])("reports ambiguous property syntax for review", (line) => {
  const source = `/** @component card\n * ${line}\n */\n.card {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues).toContainEqual(
    expect.objectContaining({ code: "unsupported-legacy-syntax" }),
  );
});

test("does not rewrite an invalid property subject", () => {
  const source = "/** @component card\n * @property !bad <color> - Invalid.\n */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
});

test("does not edit a property when its indexed header no longer matches the source", () => {
  const source = "/** @component card\n * @property --color <color> - Color.\n */\n.card {}";
  const index = createIndex(source);
  const tag = index.records[0]?.authoredDocTags?.find((item) => item.name === "property");
  if (!tag) throw new Error("Expected an indexed property tag");
  tag.headerText = "@property --other <color>";
  const result = inspectLegacyPropertySyntax(source, index);

  expect(result.edits).toEqual([]);
  expect(result.issues).toContainEqual(
    expect.objectContaining({ code: "unsupported-legacy-syntax" }),
  );
});
