import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import {
  migrateCssDocDirectivesText,
  parseCssDocConfigMigrationReport,
} from "../../src/migrate.ts";
import { migrateCss } from "./migrate-css.ts";

test("migrates a BOM-prefixed pre-0.20 first record without corrupting source", () => {
  const result = migrateCssDocDirectivesText("\uFEFF/** @rule card */\n.card {}", {
    sourceVersion: "0.18.x",
    path: "card.css",
  });

  expect(result.content).toContain("\uFEFF/** @component card");
  expect(parseCssDocs(result.content)[0]?.name).toBe("card");
});

test("migrates an archived 0.18 layout guide scenario", () => {
  const path = fileURLToPath(
    new URL("../../../../docs/archive/0.18/guide/layouts.md", import.meta.url),
  );
  const markdown = readFileSync(path, "utf8");
  const section = markdown.indexOf("## Co-located components");

  expect(section).toBeGreaterThanOrEqual(0);

  const opening = markdown.indexOf("```css\n", section);
  const closing = markdown.indexOf("\n```", opening + "```css\n".length);

  expect(opening).toBeGreaterThan(section);
  expect(closing).toBeGreaterThan(opening);

  const source = markdown.slice(opening + "```css\n".length, closing);
  const options = { sourceVersion: "0.18.x", path: "tabs-layout.css" } as const;
  const migrated = migrateCssDocDirectivesText(source, options);
  const entry = parseCssDocs(migrated.content)[0];

  expect(entry.name).toBe("tabs-layout");
  expect(entry.summary).toBe("A tabs layout.");
  expect(entry.structure).toBeDefined();
  expect(migrated.content).not.toContain("@summary");
  expect(
    migrated.report.files[0].issues.some((issue) => issue.reason.includes("changed record kind")),
  ).toBe(true);

  const resumed = migrateCssDocDirectivesText(migrated.content, {
    ...options,
    previousFile: migrated.report.files[0],
  });

  expect(resumed.content).toBe(migrated.content);
  expect(resumed.report).toEqual(migrated.report);
});

test("reports ambiguous legacy prose after structure and migrates a following stage", () => {
  const path = fileURLToPath(
    new URL("../../../../docs/archive/0.18/guide/authoring.md", import.meta.url),
  );
  const markdown = readFileSync(path, "utf8");
  const section = markdown.indexOf("## A fuller example");
  const opening = markdown.indexOf("```css\n", section);
  const closing = markdown.indexOf("\n```", opening + "```css\n".length);

  expect(section).toBeGreaterThanOrEqual(0);
  expect(opening).toBeGreaterThan(section);
  expect(closing).toBeGreaterThan(opening);

  const source = markdown.slice(opening + "```css\n".length, closing);
  const options = { sourceVersion: "0.18.x", path: "tabs.css" } as const;
  const result = migrateCssDocDirectivesText(source, options);

  expect(result.content).toContain("@a11y Tabs use roving tabindex;");
  expect(result.content).toContain("@stage beta");
  expect(parseCssDocs(result.content)[0].releaseStage).toBe("beta");

  const issue = result.report.files[0].issues.find((item) =>
    item.reason.includes("legacy @a11y tag may be a CSS at-rule"),
  );
  if (issue?.range === undefined) throw new Error("Missing source-mapped legacy @a11y issue");

  expect(result.content.slice(issue.range.start, issue.range.end)).toBe("@a11y");

  const resumed = migrateCssDocDirectivesText(result.content, {
    ...options,
    previousFile: result.report.files[0],
  });

  expect(resumed.content).toBe(result.content);
  expect(resumed.report).toEqual(result.report);
});

test.each(["\n", "\r\n"])("does not rewrite ambiguous CSS at-rules in structure with %j", (eol) => {
  const source = [
    "/** @component box",
    " * @structure",
    " * .box {}",
    " * @a11y mode;",
    " */",
    ".box {}",
  ].join(eol);
  const result = migrateCss(source, { sourceVersion: "0.18.x", path: "box.css" });

  expect(result.content).toContain("@a11y mode;");

  const issue = result.report.files[0].issues.find((item) => item.reason.includes("legacy @a11y"));
  if (issue?.range === undefined) throw new Error("Missing source-mapped legacy @a11y issue");

  expect(result.content.slice(issue.range.start, issue.range.end)).toBe("@a11y");
});

test.each(["without", "with"])("migrates a legacy remark %s a divider after structure", (form) => {
  const divider = form === "with" ? " - " : " ";
  const source = [
    "/** @component box",
    " * @structure",
    " * .box {}",
    ` * @a11y${divider}Keyboard guidance.`,
    " * @beta",
    " */",
    ".box {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.18.x",
    path: "box.css",
  });

  expect(result.content).toContain("@remarks a11y - Keyboard guidance.");
  expect(result.content).toContain("@stage beta");
  expect(result.report.files[0].issues).toEqual([]);
});

test("reports an empty legacy remark following structure", () => {
  const source = "/** @component box\n * @structure\n * .box {}\n * @a11y\n */\n.box {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.18.x",
    path: "box.css",
  });

  expect(
    result.report.files[0].issues.some((issue) => issue.reason.includes("empty legacy @a11y")),
  ).toBe(true);
});

test.each(["0.18.x", "0.19.x"] as const)(
  "migrates %s record, selector, stage, and visibility aliases",
  (sourceVersion) => {
    const source = [
      "/** @rule card",
      " * @class .card",
      " * @beta",
      " * @internal",
      " * @example -",
      " * ```css",
      " * @rule example",
      " * @internal",
      " * ```",
      " */",
      ".card {}",
      "/** @layout shell",
      " * @stable",
      " * @public",
      " */",
      ".shell {}",
    ].join("\r\n");
    const options = { sourceVersion, path: "old.css" };
    const result = migrateCssDocDirectivesText(source, options);

    expect(result.content).toContain("@component card {@private}");
    expect(result.content).toContain("@selector .card");
    expect(result.content).toContain("@stage beta");
    expect(result.content).toContain("@component shell");
    expect(result.content).toContain("@stage stable");
    expect(result.content).not.toContain(" * @public");
    expect(result.content).toContain(" * @rule example\r\n * @internal");

    const file = result.report.files[0];

    expect(file.status).toBe("needs-review");
    expect(file.issues.some((issue) => issue.reason.includes("changed record kind"))).toBe(true);
    expect(
      migrateCssDocDirectivesText(result.content, { ...options, previousFile: file }).report,
    ).toEqual(result.report);
    expect(parseCssDocConfigMigrationReport(JSON.stringify(result.report)).sourceVersion).toBe(
      sourceVersion,
    );
  },
);

test.each(["alpha", "beta", "experimental", "stable"])(
  "migrates the 0.18 @%s release stage",
  (stage) => {
    const source = `/** @rule card\n * @${stage}\n */ .card {}`;
    const result = migrateCssDocDirectivesText(source, {
      sourceVersion: "0.18.x",
      path: "old.css",
    });

    expect(result.content).toContain(`@stage ${stage}`);
    expect(parseCssDocs(result.content)[0].releaseStage).toBe(stage);
    expect(result.report.files[0]?.issues).toEqual([]);
  },
);

test("reports legacy flags with attached prose instead of losing it", () => {
  const source = "/** @rule card\n * @beta\n * Needs review.\n */ .card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.18.x",
    path: "old.css",
  });

  expect(result.content).toContain("@beta\n * Needs review.");
  expect(
    result.report.files[0]?.issues.some((issue) => issue.reason.includes("additional content")),
  ).toBe(true);
});

test("leaves conflicting legacy metadata flags for review", () => {
  const source =
    "/** @rule card\n * @alpha\n * @beta\n * @internal\n * @visibility public\n */ .card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.19.x",
    path: "old.css",
  });

  expect(result.content).toContain("@alpha");
  expect(result.content).toContain("@beta");
  expect(result.content).toContain("@internal");
  expect(
    result.report.files[0]?.issues.filter((issue) => issue.reason.includes("conflicts")),
  ).toHaveLength(3);
});
