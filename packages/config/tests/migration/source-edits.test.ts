import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, vi } from "vite-plus/test";

import {
  migrateCssDocDirectiveFiles,
  parseCssDocConfigMigrationReport,
} from "../../src/migrate.ts";
import {
  applySourceMigration,
  SourceMigrationEditError,
} from "../../src/migration/source-edits.ts";
import { withProject } from "./project.ts";

vi.mock(import("../../src/migration/directives.ts"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    inspectDirectiveRules(source: string) {
      if (!source.includes(".conflict")) return original.inspectDirectiveRules(source);
      return {
        edits: [
          { start: 0, end: 2, text: "a" },
          { start: 1, end: 3, text: "b" },
        ],
        issues: [],
      };
    },
  };
});

test("combines same-offset insertions in order and maps later issue ranges", () => {
  const result = applySourceMigration(
    "abcd",
    [
      { start: 1, end: 1, text: "first" },
      { start: 1, end: 1, text: "second" },
    ],
    [
      { start: 2, end: 4, code: "unsupported-legacy-syntax", reason: "Review." },
      { start: 1, end: 1, code: "unsupported-legacy-syntax", reason: "Empty range." },
    ],
    "a.css",
  );

  expect(result.content).toBe("afirstsecondbcd");
  expect(result.issues[0]?.range).toEqual({ start: 13, end: 15 });
  expect(result.issues[1]?.range).toEqual({ start: 12, end: 12 });
});

test.each([
  {
    edits: [
      { start: 0, end: 2, text: "a" },
      { start: 1, end: 3, text: "b" },
    ],
  },
  {
    edits: [
      { start: 1, end: 1, text: "a" },
      { start: 1, end: 2, text: "b" },
    ],
  },
  { edits: [{ start: -1, end: 0, text: "a" }] },
  { edits: [{ start: 1, end: 5, text: "a" }] },
  { edits: [{ start: Number.NaN, end: 1, text: "a" }] },
])("rejects conflicting or invalid edits", ({ edits }) => {
  expect(() => applySourceMigration("abcd", edits, [], "a.css")).toThrow(SourceMigrationEditError);
});

test("reports a conflicting file without stopping another source migration", () => {
  withProject((root) => {
    const conflicting = "/** @component conflict */ .conflict {}";
    const valid = "/**\n * @component card\n * @summary A card.\n */\n.card {}";
    writeFileSync(join(root, "conflict.css"), conflicting);
    writeFileSync(join(root, "card.css"), valid);

    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["conflict.css", "card.css"],
      sourceVersion: "0.20.x",
    });

    expect(result.report.files[0]).toMatchObject({
      path: "conflict.css",
      status: "needs-review",
      issues: [{ code: "conflicting-declarations" }],
    });
    expect(result.report.files[0]?.issues[0]?.reason).toContain("conflict.css");
    expect(readFileSync(join(root, "conflict.css"), "utf8")).toBe(conflicting);
    expect(readFileSync(join(root, "card.css"), "utf8")).toContain("@component card - A card.");
    expect(result.changedFiles).toEqual(["card.css"]);
    expect(
      parseCssDocConfigMigrationReport(
        readFileSync(join(root, ".cssdoc-source-migration-report.json"), "utf8"),
      ),
    ).toEqual(result.report);
  });
});
