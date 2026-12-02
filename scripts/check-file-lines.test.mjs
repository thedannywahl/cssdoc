import { execFileSync } from "node:child_process";

import { expect, test } from "vite-plus/test";

import { checkFileLines, checkLintConfig, sourceSuppressions } from "./check-file-lines.mts";

test("rejects suppression comments without confusing strings or other rules", () => {
  const source = [
    'const note = "fallow-ignore-file";',
    "/* eslint-disable max-lines-per-function */",
    "/* eslint-disable no-debugger -- unrelated max-lines wording */",
    "// fallow-ignore-file complexity",
    "/* oxlint-disable no-debugger, max-lines -- reason */",
    "// eslint-disable-next-line max-lines -- reason",
  ].join("\n");
  expect(sourceSuppressions("fixture.ts", source)).toHaveLength(3);
  expect(sourceSuppressions("fixture.ts", 'const text = "eslint-disable max-lines";')).toEqual([]);
});

test("checks severity, limits, and override order in resolved Oxlint config", () => {
  const policy = {
    severity: "error",
    limit: 800,
    overrides: [
      { files: ["**/tests/**"], limit: 1500, reason: "Tests" },
      { files: ["**/generated/**"], limit: 0, reason: "Generated" },
    ],
  };
  const actual = {
    rules: { "max-lines": ["deny", { max: 800, skipBlankLines: false, skipComments: false }] },
    overrides: [
      {
        files: ["**/tests/**"],
        rules: { "max-lines": ["deny", { max: 1500, skipBlankLines: false, skipComments: false }] },
      },
      { files: ["**/generated/**"], rules: { "max-lines": "allow" } },
    ],
  };
  expect(() => checkLintConfig(actual, policy)).not.toThrow();
  actual.overrides.reverse();
  expect(() => checkLintConfig(actual, policy)).toThrow("do not match");
});

test("the live tracked sources and resolved configuration pass the guard", () => {
  expect(() => checkFileLines()).not.toThrow();
  expect(
    execFileSync(process.execPath, ["scripts/check-file-lines.mts"], { encoding: "utf8" }),
  ).toBe("");
}, 15_000);
