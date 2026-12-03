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

test("reports source-local surface warnings and respects migrated suppressions", () => {
  const options = { sourceVersion: "0.20.x" as const, path: "src/card.css" };
  const css = `/** @component card - Card. */
.card {}
.card:state(disabled) { color: red; }`;
  const result = migrateCssDocDirectivesText(css, options);
  const warning = result.report.files[0]?.issues.find((issue) =>
    issue.reason.includes("undocumented-surface"),
  );
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(warning?.code).toBe("post-migration-warning");
  expect(warning?.reason).toContain("@cssstate");
  expect(result.content.slice(warning?.range?.start, warning?.range?.end)).toContain(
    ".card:state(disabled)",
  );

  const suppressed = migrateCssDocDirectivesText(
    `/* cssdoc-disable undocumented-surface(cssstate) - documented elsewhere */\n${css}`,
    options,
  );
  expect(
    suppressed.report.files[0]?.issues.some((issue) =>
      issue.reason.includes("undocumented-surface"),
    ),
  ).toBe(false);
});

test("reports source-local prose warnings and respects suppression directives", () => {
  const options = { sourceVersion: "0.20.x" as const, path: "src/card.css" };
  const css = `/** @component card - Card.
 * @extends button
 * @remarks - See [the guide](javascript:alert).
 * @example -
 */
.card {}`;
  const result = migrateCssDocDirectivesText(css, options);
  const warnings = result.report.files[0]?.issues.filter(
    (issue) => issue.code === "post-migration-warning",
  );
  expect(warnings?.map((issue) => issue.reason)).toEqual(
    expect.arrayContaining([
      expect.stringContaining("unsafe-prose-link"),
      expect.stringContaining("empty-prose"),
    ]),
  );
  expect(warnings?.some((issue) => issue.reason.includes("reference-not-found"))).toBe(false);
  for (const warning of warnings ?? []) {
    expect(warning.reason).toContain("check your project configuration");
    expect(warning.range).toBeDefined();
  }
  const unsafe = warnings?.find((warning) => warning.reason.includes("unsafe-prose-link"));
  expect(result.content.slice(unsafe?.range?.start, unsafe?.range?.end)).toBe(
    "[the guide](javascript:alert)",
  );
  const suppressed = migrateCssDocDirectivesText(
    `/* cssdoc-disable unsafe-prose-link, empty-prose - reviewed */\n${css}`,
    options,
  );
  expect(
    suppressed.report.files[0]?.issues.some((issue) => issue.code === "post-migration-warning"),
  ).toBe(false);
});

test("reports source-local tag and property warnings without assuming inherited annotations", () => {
  const options = { sourceVersion: "0.20.x" as const, path: "src/card.css" };
  const css = `/** @component card - Card.
 * @extends button
 * @ref missing
 * @mystery - Text.
 * @remarks - A {@unknown foo}.
 * @property --size - Size.
 */
.card { --size: 1px; }
@property --size { syntax: "<length>"; inherits: false; initial-value: red; }`;
  const warnings = migrateCssDocDirectivesText(css, options).report.files[0]?.issues.filter(
    ({ code }) => code === "post-migration-warning",
  );
  for (const rule of ["unknown-block-tag", "unknown-inline-tag", "invalid-default-value"]) {
    const warning = warnings?.find(({ reason }) => reason.includes(rule));
    expect(warning?.reason).toContain("check your project configuration");
    expect(warning?.range).toBeDefined();
  }
  expect(warnings?.some(({ reason }) => reason.includes("unknown-annotation-ref"))).toBe(false);
  const suppressed = migrateCssDocDirectivesText(
    `/* cssdoc-disable unknown-block-tag, unknown-inline-tag, invalid-default-value - reviewed */\n${css}`,
    options,
  );
  expect(
    suppressed.report.files[0]?.issues.filter(({ code }) => code === "post-migration-warning"),
  ).toEqual([]);
});

test("reports source-local stage and descriptor warnings and honors directives", () => {
  const options = { sourceVersion: "0.20.x" as const, path: "src/card.css" };
  const css = `/** @component card - Card.
 * @stage future
 * @property --size {@syntax "<length>"} - Size.
 */
.card {}
@property --size { syntax: "<color>"; }`;
  const warnings = migrateCssDocDirectivesText(css, options).report.files[0]?.issues.filter(
    ({ code }) => code === "post-migration-warning",
  );
  for (const rule of ["unknown-release-stage", "property-descriptor-conflict"]) {
    const warning = warnings?.find(({ reason }) => reason.includes(rule));
    expect(warning?.reason).toContain("check your project configuration");
    expect(warning?.range).toBeDefined();
  }
  const suppressed = migrateCssDocDirectivesText(
    `/* cssdoc-disable unknown-release-stage, property-descriptor-conflict - reviewed */\n${css}`,
    options,
  );
  expect(
    suppressed.report.files[0]?.issues.filter(({ code }) => code === "post-migration-warning"),
  ).toEqual([]);
});

test("keeps an independent unknown inline tag beside a legacy block review issue", () => {
  const css = `/** @component card - Card.
 * @visibility internal - Review {@mystery}.
 */
.card {}`;
  const issues = migrateCssDocDirectivesText(css, {
    sourceVersion: "0.20.x",
    path: "card.css",
  }).report.files[0]?.issues;
  expect(issues?.some(({ code }) => code === "ambiguous-legacy-syntax")).toBe(true);
  expect(issues?.some(({ reason }) => reason.includes("unknown-inline-tag"))).toBe(true);
});
