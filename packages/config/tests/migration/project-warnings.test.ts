import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { lintCssDocs } from "@cssdoc/lint-core";
import { expect, test } from "vite-plus/test";

import { migrateCssDocDirectiveFiles } from "../../src/migration-runner.ts";
import { withProject } from "./project.ts";

test("configured lint warnings remain available without affecting migration status", () => {
  withProject((root) => {
    const source = "/** @component card */\n.card {}";
    writeFileSync(
      join(root, "cssdoc.json"),
      '{"configVersion":1,"sources":["*.css"],"rules":{"missing-summary":"warn"}}',
    );
    writeFileSync(join(root, "card.css"), source);
    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["card.css", "missing.css"],
      sourceVersion: "0.20.x",
    });

    expect(result.report.files.find(({ path }) => path === "card.css")).toMatchObject({
      status: "unchanged",
      issues: [],
    });
    expect(result.report.files.find(({ path }) => path === "missing.css")).toMatchObject({
      status: "needs-review",
      issues: [expect.objectContaining({ code: "file-missing" })],
    });
    expect(lintCssDocs(source, { rules: { "missing-summary": "warn" } })).toEqual(
      expect.arrayContaining([expect.objectContaining({ rule: "missing-summary" })]),
    );
  });
});

test("resumes a pending source journal with its genuine migration issues", () => {
  withProject((root) => {
    const sourcePath = join(root, "card.css");
    const source =
      "/** @component card\n * @visibility internal - Review.\n * @usage Use it.\n */\n.card {}";
    writeFileSync(sourcePath, source);
    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["card.css"],
      sourceVersion: "0.20.x",
    });
    const planned = result.report.files[0];

    expect(planned?.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "ambiguous-legacy-syntax" })]),
    );

    writeFileSync(sourcePath, source);
    unlinkSync(join(root, ".cssdoc-source-migration-report.json"));
    writeFileSync(
      join(root, ".cssdoc-source-migration-journal.json"),
      JSON.stringify({
        journalVersion: 1,
        sourceVersion: "0.20.x",
        targetVersion: "1.0",
        files: [{ file: planned, state: "pending" }],
      }),
    );
    const resumed = migrateCssDocDirectiveFiles({ root, sourceVersion: "0.20.x", resume: true });

    expect(resumed.report.files[0]).toEqual(planned);
    expect(readFileSync(sourcePath, "utf8")).not.toBe(source);
  });
});
