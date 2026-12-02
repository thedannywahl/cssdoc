import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Linter } from "eslint";
import { expect, test } from "vite-plus/test";

import plugin from "../src/index.ts";

const CSS = `
/**
 * @component button
 * @modifier button--color-secondary — A lower-emphasis action.
 */
.button { color: red; }
.button--size-sm { font-size: small; }
`;

const lint = (code: string): Array<{ ruleId: string | null; message: string }> => {
  const linter = new Linter();
  return linter
    .verify(code, plugin.configs.recommended, "test.css")
    .map((m) => ({ ruleId: m.ruleId, message: m.message }));
};

test("the recommended config reports doc-hygiene violations on a .css file", () => {
  const messages = lint(CSS);
  expect(messages.length).toBeGreaterThan(0);
  expect(messages.every((m) => m.ruleId === "cssdoc/valid-doc-comments")).toBe(true);
  expect(messages.some((m) => m.message.includes("missing-summary"))).toBe(false);
  expect(
    messages.some(
      (m) => m.message.includes("undocumented-surface") && m.message.includes("button--size-sm"),
    ),
  ).toBe(true);
});

test("a fully documented stylesheet produces no messages", () => {
  const clean = `
/**
 * @component chip
 * @summary - A small labelled tag.
 * @modifier chip--color-info — Informational.
 */
.chip { color: red; }
.chip--color-info { color: blue; }
`;
  expect(lint(clean)).toEqual([]);
});

test.each(["recommended", "strict", "relaxed"] as const)(
  "the %s preset includes upstream recommended CSS rules",
  (preset) => {
    const messages = new Linter().verify(".card {}", plugin.configs[preset], "test.css");
    expect(
      messages
        .filter((message) => message.ruleId === "css/no-empty-blocks")
        .map((message) => message.severity),
    ).toEqual([2]);
  },
);

test("strict and relaxed presets report the same authoring findings at their ESLint severity", () => {
  const linter = new Linter();
  const findings = (preset: "strict" | "relaxed") =>
    linter
      .verify(CSS, plugin.configs[preset], "test.css")
      .filter((message) => message.ruleId?.startsWith("cssdoc/"));
  const strict = findings("strict");
  const relaxed = findings("relaxed");
  expect(strict.some((message) => message.message.includes("undocumented-surface"))).toBe(true);
  expect(strict.map((message) => message.message)).toEqual(
    relaxed.map((message) => message.message),
  );
  expect(strict.every((message) => message.severity === 2)).toBe(true);
  expect(relaxed.every((message) => message.severity === 1)).toBe(true);
});

test("the rule passes configured rule options to authoring checks", () => {
  for (const allowInherit of [false, true]) {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-eslint-rule-options-"));
    try {
      writeFileSync(
        join(dir, "cssdoc.json"),
        JSON.stringify({ configVersion: 1, ruleOptions: { values: { allowInherit } } }),
      );
      const messages = new Linter({ cwd: dir }).verify(
        "/**\n * @component card\n * @sealed\n */\n.card { margin: inherit; }",
        plugin.configs.recommended,
        join(dir, "a.css"),
      );
      expect(messages.some((m) => m.message.includes("sealed-reset-value"))).toBe(!allowInherit);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("the rule accepts tag-scoped severities in host options", () => {
  const [recommended] = plugin.configs.recommended;
  const config: Linter.Config[] = [
    {
      ...recommended,
      rules: {
        ...recommended.rules,
        "cssdoc/valid-doc-comments": [
          "warn",
          {
            modifierConvention: "bem",
            ruleSeveritiesByTag: { modifier: { "undocumented-surface": "off" } },
          },
        ],
      },
    },
  ];
  const messages = new Linter().verify(
    "/**\n * @component card\n * @summary - A card.\n */\n.card {}\n.card--busy {}\n.card::part(label) {}",
    config,
    "test.css",
  );
  expect(messages.some((message) => message.message.includes(".card--busy"))).toBe(false);
  expect(messages.some((message) => message.message.includes("undocumented-surface"))).toBe(true);
});

test("host rules supersede config tag severities, and host tag severities win last", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-eslint-severity-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        ruleOptions: { sinceFormat: "semver" },
        ruleSeveritiesByTag: { since: { "since-format": "error" } },
      }),
    );
    const [recommended] = plugin.configs.recommended;
    const verify = (tagOverride: boolean) =>
      new Linter({ cwd: dir }).verify(
        "/** @component card - Card.\n * @since invalid\n */\n.card {}",
        [
          {
            ...recommended,
            rules: {
              ...recommended.rules,
              "cssdoc/valid-doc-comments": [
                "warn",
                {
                  rules: { "since-format": "off" },
                  ...(tagOverride
                    ? { ruleSeveritiesByTag: { "@since": { "since-format": "error" } } }
                    : {}),
                },
              ],
            },
          },
        ],
        join(dir, "a.css"),
      );
    expect(verify(false).some((message) => message.message.includes("since-format"))).toBe(false);
    expect(verify(true).some((message) => message.message.includes("since-format"))).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  [{ rules: { typo: "warn" } }, /Unknown rule "typo" in rules/u],
  [
    { ruleSeveritiesByTag: { "@since": { typo: "warn" } } },
    /Unknown rule "typo" in ruleSeveritiesByTag\.@since/u,
  ],
])("rejects unknown rule IDs in host options", (options, error) => {
  const [recommended] = plugin.configs.recommended;
  expect(() =>
    new Linter().verify(
      "/** @component card */ .card {}",
      [
        {
          ...recommended,
          rules: { ...recommended.rules, "cssdoc/valid-doc-comments": ["warn", options] },
        },
      ],
      "test.css",
    ),
  ).toThrow(error);
});

test.each([
  [
    "invalid inherited config",
    { extends: ["./base.json"] },
    'additional properties: "unknown-rule"',
  ],
  ["unavailable provider", { providers: [{ path: "./missing.css" }] }, "missing.css"],
])("the rule rejects an %s", (_name, config, error) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-eslint-invalid-config-"));
  try {
    writeFileSync(
      join(dir, "base.json"),
      JSON.stringify({ configVersion: 1, rules: { "unknown-rule": "warn" } }),
    );
    writeFileSync(join(dir, "cssdoc.json"), JSON.stringify({ configVersion: 1, ...config }));
    expect(() =>
      new Linter({ cwd: dir }).verify(
        ".card { color: red; }",
        plugin.configs.recommended,
        join(dir, "a.css"),
      ),
    ).toThrow(error);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
