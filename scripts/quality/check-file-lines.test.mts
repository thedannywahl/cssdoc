import { execFileSync } from "node:child_process";

import { expect, test } from "vite-plus/test";

import {
  checkFileLineExceptions,
  checkFileLines,
  checkLintConfig,
  sourceSuppressions,
} from "./check-file-lines.mts";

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

test("checks Vue comments without rejecting strings in scripts, templates, or styles", () => {
  const safe = `<template>
    <div title="eslint-disable max-lines" :title="'fallow-ignore-file'">
      {{ "oxlint-disable max-lines" }}
    </div>
  </template>
  <script setup lang="ts">const text = "fallow-ignore-file";</script>
  <style>.example { content: "eslint-disable max-lines"; }</style>`;

  expect(sourceSuppressions("fixture.vue", safe)).toEqual([]);

  const directives = `<!-- fallow-ignore-file complexity -->
  <template>
    <!-- eslint-disable max-lines -->
    <div :title="/* oxlint-disable max-lines */ text">
      {{ /* fallow-ignore-file */ text }}
    </div>
  </template>
  <script setup lang="ts">/* eslint-disable max-lines */ const text = "safe";</script>
  <style>/* oxlint-disable max-lines */ .example { color: red; }</style>`;

  expect(sourceSuppressions("fixture.vue", directives)).toHaveLength(6);
});

test("handles Vue v-for expressions and their comments", () => {
  const safe = `<template><div v-for="(item, index) of ['fallow-ignore-file']" /></template>`;
  const directive = `<template><div v-for="item of /* eslint-disable max-lines */ items" /></template>`;

  expect(sourceSuppressions("fixture.vue", safe)).toEqual([]);
  expect(sourceSuppressions("fixture.vue", directive)).toHaveLength(1);
});

test("finds Vue CSS comments embedded in selectors and declaration values", () => {
  const source = `<style>
    .example /* eslint-disable max-lines */ .child {
      color: rgb(0 /* oxlint-disable max-lines */, 0, 0);
      content: "/* fallow-ignore-file */";
    }
  </style>`;

  expect(sourceSuppressions("fixture.vue", source)).toHaveLength(2);
});

test.each(["scss", "less"])("checks comments in Vue %s styles", (lang) => {
  const source = `<style lang="${lang}">
    .example /* eslint-disable max-lines */ {
      content: "fallow-ignore-file";
      background: url(//cdn.example.test/fallow-ignore-file);
      color: rgb(0 /* oxlint-disable max-lines */, 0, 0);
      // unrelated url(
      // fallow-ignore-file complexity
    }
  </style>`;

  expect(sourceSuppressions("fixture.vue", source)).toHaveLength(3);
  expect(() =>
    sourceSuppressions(
      "fixture.vue",
      `<style lang="${lang}">.x { a: url( // fallow-ignore-file\n x); }</style>`,
    ),
  ).toThrow("review malformed Vue style tokens");
});

test.each([
  ["scss", "#{1 /* eslint-disable max-lines */}"],
  ["less", "@{name /* eslint-disable max-lines */}"],
  ["less", "${name /* eslint-disable max-lines */}"],
  ["less", "`1 /* eslint-disable max-lines */`"],
])("fails closed for Vue %s interpolation with candidate directives", (lang, value) => {
  expect(() =>
    sourceSuppressions("fixture.vue", `<style lang="${lang}">.x { value: ${value}; }</style>`),
  ).toThrow("review Vue");
});

test("fails closed for unsupported Vue blocks containing candidate directives", () => {
  expect(() =>
    sourceSuppressions("fixture.vue", '<style lang="stylus">// eslint-disable max-lines</style>'),
  ).toThrow("unsupported Vue style language");
});

test("checks severity, limits, and override order in resolved Oxlint config", () => {
  const policy = {
    severity: "error" as const,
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

test("ratchets exact per-file exceptions and rejects stale or broad overrides", () => {
  const policy = {
    severity: "error" as const,
    limit: 800,
    overrides: [
      { files: ["**/tests/**", "**/*.test.*"], limit: 1500, reason: "Tests" },
      { files: ["**/generated/**"], limit: 0, reason: "Generated" },
      { files: ["src/large.ts"], limit: 850, reason: "One scanner" },
    ],
  };
  const files = ["src/large.ts", "src/other.ts"];
  const read = () => "line\n".repeat(801);

  expect(() => checkFileLineExceptions(policy, files, read)).not.toThrow();

  policy.overrides[0].files = ["**/*.spec.*", "**/*.test.*", "**/tests/**"];

  expect(() => checkFileLineExceptions(policy, files, read)).not.toThrow();

  policy.overrides[0].files.push("**/*.ts");

  expect(() => checkFileLineExceptions(policy, files, read)).toThrow("**/*.ts");

  policy.overrides[0].files.pop();
  policy.overrides[2].limit = 900;

  expect(() => checkFileLineExceptions(policy, files, read)).toThrow("Invalid file-length");

  policy.overrides[2].limit = 850;

  expect(() => checkFileLineExceptions(policy, files, () => "line\n".repeat(800))).toThrow(
    "Invalid file-length",
  );
  expect(() => checkFileLineExceptions(policy, [], read)).toThrow("exactly one tracked file");

  policy.overrides[2].files = ["src/*.ts"];

  expect(() => checkFileLineExceptions(policy, files, read)).toThrow(
    "exactly one tracked file: src/*.ts",
  );

  policy.overrides[2] = { files: ["src/large.ts"], limit: 1250, reason: "One scanner" };

  expect(() => checkFileLineExceptions(policy, files, () => "line\n".repeat(1201))).toThrow(
    "Invalid file-length",
  );
});

test("the live tracked sources and resolved configuration pass the guard", () => {
  expect(() => checkFileLines()).not.toThrow();
  expect(
    execFileSync(process.execPath, ["scripts/quality/check-file-lines.mts"], { encoding: "utf8" }),
  ).toBe("");
}, 15_000);
