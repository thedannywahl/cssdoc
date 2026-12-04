import { expect, test } from "vite-plus/test";

import { migrateCssDocDirectivesText } from "../../src/migrate.ts";

test("migrates source-directive renames and reports unknown rule names", () => {
  const source = [
    '.x { content: "/* cssdoc-disable private-member-orphaned */"; }',
    "/* cssdoc-disable-next-line private-member-orphaned, undocumented-modifier, typo - generated */",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/components.css",
  });

  expect(result.content).toBe(
    [
      '.x { content: "/* cssdoc-disable private-member-orphaned */"; }',
      "/* cssdoc-disable-next-line restricted-member-outside-structure, undocumented-surface(modifier), typo - generated */",
    ].join("\n"),
  );
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "unsupported-legacy-syntax" })],
  });

  for (const issue of result.report.files[0]?.issues ?? []) {
    expect(result.content.slice(issue.range?.start, issue.range?.end)).toBe("typo");
  }

  const rerun = migrateCssDocDirectivesText(result.content, {
    sourceVersion: "0.20.x",
    path: "src/components.css",
    previousFile: result.report.files[0],
  });

  expect(rerun.content).toBe(result.content);
  expect(rerun.report).toEqual(result.report);
});

test("migrates double-dash directive reasons without touching strings or dropping scope", () => {
  const source = [
    '.x { content: "/* cssdoc-disable -- string */"; }',
    "/* cssdoc-disable-next-line private-member-orphaned -- generated * output */",
    ".card {}",
    "/* cssdoc-disable -- */",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/components.css",
  });

  expect(result.content).toBe(
    [
      '.x { content: "/* cssdoc-disable -- string */"; }',
      "/* cssdoc-disable-next-line restricted-member-outside-structure - generated * output */",
      ".card {}",
      "/* cssdoc-disable -- */",
    ].join("\n"),
  );
  expect(result.report.files[0]?.issues.map(({ reason }) => reason)).toEqual([
    'Directive rule "--" isn\'t a registered authoring rule; review it instead of changing its suppression scope.',
  ]);
});

test("reports unparsable CSS for review while preserving safe directive edits", () => {
  const source = "/* cssdoc-disable private-member-orphaned */\n.x {";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/components.css",
  });

  expect(result.content).toContain("restricted-member-outside-structure");

  const file = result.report.files[0];

  expect(file?.status).toBe("needs-review");
  expect(file?.issues.map(({ code }) => code)).toContain("unsupported-legacy-syntax");
});

test("reports removed summary-conflict directives without changing their scope", () => {
  const source = "/* cssdoc-disable record-summary-conflict */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);
  expect(
    result.report.files[0]?.issues.some(
      (issue) =>
        issue.code === "unsupported-legacy-syntax" &&
        issue.reason.includes("record-summary-conflict"),
    ),
  ).toBe(true);
});

test("reports removed tags in scoped directives without broadening the suppression", () => {
  const source = "/* cssdoc-disable empty-prose(@summary, modifier) */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);

  const issue = result.report.files[0]?.issues.find((item) =>
    item.reason.includes('Directive tag "@summary"'),
  );

  expect(issue?.code).toBe("unsupported-legacy-syntax");
  expect(source.slice(issue?.range?.start, issue?.range?.end)).toBe("@summary");
});

test("ordinary source-local warnings don't make an unchanged migration need review", () => {
  const options = { sourceVersion: "0.20.x" as const, path: "src/card.css" };
  const css = `/** @component card - Card. */
.card {}
.card:state(disabled) { color: red; }`;
  const result = migrateCssDocDirectivesText(css, options);

  expect(result.content).toBe(css);
  expect(result.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test("ordinary prose warnings don't mask deterministic source migration", () => {
  const options = { sourceVersion: "0.20.x" as const, path: "src/card.css" };
  const css = `/** @component card - Card.
 * @extends button
 * @remarks - See [the guide](javascript:alert).
 * @example -
 */
.card {}`;
  const result = migrateCssDocDirectivesText(css, options);

  expect(result.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test("keeps a legacy block review issue without treating a lint warning as a migration issue", () => {
  const css = `/** @component card - Card.
 * @visibility internal - Review {@mystery}.
 */
.card {}`;
  const issues = migrateCssDocDirectivesText(css, {
    sourceVersion: "0.20.x",
    path: "card.css",
  }).report.files[0]?.issues;

  expect(issues?.some(({ code }) => code === "ambiguous-legacy-syntax")).toBe(true);
  expect(issues?.some(({ reason }) => reason.includes("unknown-inline-tag"))).toBe(false);
});
