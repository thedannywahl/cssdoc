import { parseCssDocs } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { migrateCssDocDirectivesText } from "../../src/migrate.ts";
import { inspectLegacyExampleSyntax } from "../../src/migration/examples.ts";

test("migrates a BOM-prefixed first comment without shifting edits", () => {
  const source = "\uFEFF/** @component card\n * @example labels=[docs]\n * Example.\n */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content.startsWith("\uFEFF/** @component card")).toBe(true);
  expect(result.content).toContain("@example docs -");
  expect(parseCssDocs(result.content)[0]?.examples[0].labels).toEqual(["docs"]);
});

test.each(["labels=[docs]", "unlabeled prose"])(
  "reports an example whose indexed header no longer matches the source",
  (argument) => {
    const source = `/** @component card\n * @example ${argument}\n */\n.card {}`;
    const index = createIndex(source);
    const tag = index.records[0]?.authoredDocTags?.find((item) => item.name === "example");
    if (!tag) throw new Error("Expected an indexed example");
    if (argument.startsWith("labels=")) tag.headerText = "@example different";
    else tag.name = "renamed";
    const result = inspectLegacyExampleSyntax(source, index);

    expect(result.edits).toEqual([]);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "unsupported-legacy-syntax" }),
    );
  },
);

test("migrates recognized legacy example labels without changing their meaning or body", () => {
  const source = [
    "/**",
    " * @component card",
    " * @example labels=[docs, demo]",
    " * labels=[literal] remains example body text.",
    " * ```html",
    " * <button>Save</button>",
    " * ```",
    " */",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toContain(" * @example docs, demo -");
  expect(result.content).toContain(" * labels=[literal] remains example body text.");
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });

  const migratedEntry = parseCssDocs(result.content)[0];

  expect(migratedEntry?.examples[0].labels).toEqual(["docs", "demo"]);
  expect(migratedEntry?.examples.map((example) => example.text)).toEqual([
    "labels=[literal] remains example body text.\n```html\n<button>Save</button>\n```",
  ]);

  const rerun = migrateCssDocDirectivesText(result.content, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
    previousFile: result.report.files[0],
  });

  expect(rerun.content).toBe(result.content);
  expect(rerun.report).toEqual(result.report);
});

test.each([
  {
    line: "@example",
    expected: "@example -",
    body: "",
  },
  {
    line: "@example Keep this prose as the example body.",
    expected: "@example - Keep this prose as the example body.",
    body: "Keep this prose as the example body.",
  },
])("adds the required divider to a legacy example tag: $line", ({ line, expected, body }) => {
  const source = ["/**", " * @component card", ` * ${line}`, " */", ".card {}"].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toContain(` * ${expected}`);
  expect(result.report.files[0]?.status).toBe("migrated");
  expect(result.report.files[0]?.issues).toEqual([]);
  expect(parseCssDocs(result.content)[0]?.examples.map((example) => example.text)).toEqual([body]);
});

test("reports a divider-bearing legacy-looking example header for review", () => {
  const source = "/**\n * @component card\n * @example labels=[docs, demo] - Body.\n */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);

  const file = result.report.files[0];

  expect(file?.status).toBe("needs-review");
  expect(file?.issues[0]?.code).toBe("unsupported-legacy-syntax");
  expect(file?.issues[0]?.reason.includes("not recognized as legacy label metadata")).toBe(true);
});

test("reports invalid legacy example labels and removed inline label tags", () => {
  const invalidHeader = migrateCssDocDirectivesText(
    "/**\n * @component card\n * @example labels=[not valid]\n */\n.card {}",
    { sourceVersion: "0.20.x", path: "src/card.css" },
  );

  expect(invalidHeader.content).toContain("@example labels=[not valid]");
  expect(invalidHeader.report.files[0]?.status).toBe("needs-review");
  expect(invalidHeader.report.files[0]?.issues).toContainEqual(
    expect.objectContaining({ code: "unsupported-legacy-syntax" }),
  );

  const inlineLabel = migrateCssDocDirectivesText(
    "/**\n * @component card\n * @summary - See {@label demo} for this example.\n */\n.card {}",
    { sourceVersion: "0.20.x", path: "src/card.css" },
  );

  expect(inlineLabel.report.files[0]?.status).toBe("needs-review");

  const issue = inlineLabel.report.files[0]?.issues[0];

  expect(issue?.code).toBe("unsupported-legacy-syntax");
  expect(issue?.reason.includes('"{@label}"')).toBe(true);
});

test("reports legacy annotation legends without treating fenced examples as legends", () => {
  const source = [
    "/** @component card - Card.",
    " * @annotations",
    " * 1. First explanation.",
    " * @ref 1",
    " * @example -",
    " * ```css",
    " * @annotations",
    " * ```",
    " */",
    ".card {}",
    "/* @annotations",
    " * 2. Inline explanation.",
    " */",
    ".card--active {}",
    "/* @annotations-extra is not a legend. */",
  ].join("\r\n");
  const options = { sourceVersion: "0.20.x" as const, path: "src/card.css" };
  const result = migrateCssDocDirectivesText(source, options);
  const issues = result.report.files[0]?.issues.filter((issue) =>
    issue.reason.includes('legacy "@annotations" legend'),
  );

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(issues).toHaveLength(2);
  expect(issues?.map((issue) => source.slice(issue.range!.start, issue.range!.end))).toEqual([
    "@annotations\r\n * 1. First explanation.",
    "/* @annotations\r\n * 2. Inline explanation.\r\n */",
  ]);
  expect(migrateCssDocDirectivesText(result.content, options).report.files[0]?.issues).toEqual(
    result.report.files[0]?.issues,
  );
});

test("reports removed inheritDoc references without rewriting protected examples", () => {
  const source = `/** @component button - Use {@inheritDoc base}.
 * @remarks - Literal \`{@inheritDoc sample}\`.
 */
.button {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");

  const issues = result.report.files[0]?.issues.filter(({ reason }) =>
    reason.includes("{@inheritDoc}"),
  );

  expect(issues).toHaveLength(1);
  expect(issues?.[0]?.reason).toContain("@extends");
});

test("leaves already-positional example headers unchanged", () => {
  const source = [
    "/**",
    " * @component card",
    " * @example docs, demo {@private} - Example body.",
    " */",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});
