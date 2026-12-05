import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { isRuleId } from "@cssdoc/rules";
import stylelint from "stylelint";
import { expect, test } from "vite-plus/test";

import plugin, { ruleName } from "../src/index.ts";

const CSS = `
/**
 * @component button
 * @modifier -color-secondary — A lower-emphasis action.
 */
.button { color: red; }
.button.-size-sm { font-size: small; }
`;

const rscssFile = join(import.meta.dirname, "fixtures/rscss/input.css");

test.each([{ modifierConvention: "rscss" }, { structureIgnore: ["vendor-*"] }])(
  "rejects removed host parser policy %o",
  async (options) => {
    const result = await stylelint.lint({
      code: CSS,
      config: { plugins: [plugin], rules: { [ruleName]: [true, options] } },
    });

    expect(result.results[0].invalidOptionWarnings).not.toEqual([]);
  },
);

// The fixtures use the rscss convention from their cssdoc configuration.
const lint = async (code: string): Promise<Array<{ text: string; rule: string | undefined }>> => {
  const result = await stylelint.lint({
    code,
    codeFilename: rscssFile,
    config: {
      plugins: [plugin],
      rules: {
        [ruleName]: [true, { rules: { "missing-summary": "warn" } }],
      },
    },
  });
  return result.results[0].warnings.map((w) => ({ text: w.text, rule: w.rule }));
};

const lintRanged = async (
  code: string,
): Promise<Array<{ text: string; line: number; endLine?: number }>> => {
  const result = await stylelint.lint({
    code,
    codeFilename: rscssFile,
    config: {
      plugins: [plugin],
      rules: {
        [ruleName]: [true, { rules: { "missing-summary": "warn" } }],
      },
    },
  });
  return result.results[0].warnings.map((w) => ({
    text: w.text,
    line: w.line,
    endLine: w.endLine,
  }));
};

test.each([
  [
    "invalid inherited config",
    { extends: ["./base.json"] },
    'additional properties: "unknown-rule"',
  ],
  ["unavailable provider", { providers: [{ path: "./missing.css" }] }, "missing.css"],
])("the rule rejects an %s", async (_name, config, error) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-stylelint-invalid-config-"));
  try {
    writeFileSync(
      join(dir, "base.json"),
      JSON.stringify({ configVersion: 1, rules: { "unknown-rule": "warn" } }),
    );
    writeFileSync(join(dir, "cssdoc.json"), JSON.stringify({ configVersion: 1, ...config }));

    await expect(
      stylelint.lint({
        code: ".card { color: red; }",
        codeFilename: join(dir, "a.css"),
        config: { plugins: [plugin], rules: { [ruleName]: true } },
      }),
    ).rejects.toThrow(error);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the rule reports doc-hygiene violations from lint-core", async () => {
  const warnings = await lint(CSS);
  const texts = warnings.map((w) => w.text);

  // button has no summary; -size-sm has no @modifier description.
  expect(texts.some((t) => t.includes("missing-summary"))).toBe(true);
  expect(texts.some((t) => t.includes("undocumented-surface") && t.includes("-size-sm"))).toBe(
    true,
  );
  expect(warnings.every((w) => w.rule === ruleName)).toBe(true);
});

test("catalog diagnostics start with their rule ID", async () => {
  const warnings = await lint(CSS);

  expect(warnings.length).toBeGreaterThan(0);

  for (const warning of warnings) {
    const id = /^\[([\w-]+)\]/u.exec(warning.text)?.[1];

    expect(typeof id === "string" && isRuleId(id)).toBe(true);
  }
});

test("the rule preserves lint-core warning severity", async () => {
  const result = await stylelint.lint({
    code: CSS,
    codeFilename: rscssFile,
    config: {
      plugins: [plugin],
      rules: {
        [ruleName]: [true, { rules: { "missing-summary": "warn" } }],
      },
    },
  });

  expect(result.errored).toBe(false);
  expect(result.results[0].warnings.map((w) => w.severity)).toEqual([
    "warning",
    "warning",
    "warning",
  ]);
});

test.each([false, true])(
  "the rule passes allowInherit=%s to authoring checks",
  async (allowInherit) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-stylelint-rule-options-"));
    try {
      writeFileSync(
        join(dir, "cssdoc.json"),
        JSON.stringify({ configVersion: 1, ruleOptions: { values: { allowInherit } } }),
      );
      const result = await stylelint.lint({
        code: "/**\n * @component card\n * @sealed\n */\n.card { margin: inherit; }",
        codeFilename: join(dir, "a.css"),
        config: { plugins: [plugin], rules: { [ruleName]: true } },
      });

      expect(result.results[0].warnings.some((w) => w.text.includes("sealed-reset-value"))).toBe(
        !allowInherit,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test("the rule preserves cssdoc-configured error severity", async () => {
  const result = await stylelint.lint({
    code: CSS,
    codeFilename: rscssFile,
    config: {
      plugins: [plugin],
      rules: {
        [ruleName]: [
          true,
          {
            rules: {
              "missing-summary": "error",
            },
            ruleSeveritiesByTag: { modifier: { "undocumented-surface": "off" } },
          },
        ],
      },
    },
  });

  expect(result.errored).toBe(true);
  expect(result.results[0].warnings.map((w) => w.severity)).toEqual(["error", "warning"]);
});

test("host rules supersede config tag severities, and host tag severities win last", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-stylelint-severity-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        ruleOptions: { sinceFormat: "semver" },
        ruleSeveritiesByTag: { since: { "since-format": "error" } },
      }),
    );
    const verify = (tagOverride: boolean) =>
      stylelint.lint({
        code: "/** @component card - Card.\n * @since invalid\n */\n.card {}",
        codeFilename: join(dir, "a.css"),
        config: {
          plugins: [plugin],
          rules: {
            [ruleName]: [
              true,
              {
                rules: { "since-format": "off" },
                ...(tagOverride
                  ? { ruleSeveritiesByTag: { "@since": { "since-format": "error" } } }
                  : {}),
              },
            ],
          },
        },
      });
    const suppressed = await verify(false);
    const restored = await verify(true);

    expect(suppressed.results[0].warnings.some((w) => w.text.includes("since-format"))).toBe(false);
    expect(restored.results[0].warnings.some((w) => w.text.includes("since-format"))).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  [{ rules: { typo: "warn" } }, /Unknown rule "typo" in rules/u],
  [{ rules: { "missing-summary": false } }, /Invalid severity for rule/u],
  [
    { ruleSeveritiesByTag: { "@since": { typo: "warn" } } },
    /Unknown rule "typo" in ruleSeveritiesByTag\.@since/u,
  ],
])("rejects invalid rule settings in host options", async (options, error) => {
  await expect(
    stylelint.lint({
      code: "/** @component card */ .card {}",
      config: { plugins: [plugin], rules: { [ruleName]: [true, options] } },
    }),
  ).rejects.toThrow(error);
});

test("host naming and configured structure-ignore reach the shared rules", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-stylelint-structure-ignore-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({ configVersion: 1, ruleOptions: { structureIgnore: ["external"] } }),
    );
    const code = `/** @component card
 * @structure
 * .card { .external {} }
 */ .card {}`;
    const config = {
      plugins: [plugin],
      rules: {
        [ruleName]: [true, { naming: { component: "pascalCase" } }],
      },
    };
    const result = await stylelint.lint({ code, codeFilename: join(dir, "a.css"), config });
    const messages = result.results[0].warnings.map((warning) => warning.text);

    expect(messages.some((message) => message.includes("component-name-case"))).toBe(true);
    expect(messages.some((message) => message.includes("structure-unknown-selector"))).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("invalid secondary options are reported without running cssdoc diagnostics", async () => {
  const result = await stylelint.lint({
    code: CSS,
    config: { plugins: [plugin], rules: { [ruleName]: [true, { naming: "invalid" }] } },
  });

  expect(result.results[0].invalidOptionWarnings).toHaveLength(1);
  expect(result.results[0].warnings).toEqual([]);
});

test("a fully documented stylesheet produces no warnings", async () => {
  const clean = `
/**
 * @component chip - A small labelled tag.
 * @modifier -color-info — Informational.
 */
.chip { color: red; }
.chip.-color-info { color: blue; }
`;

  await expect(lint(clean)).resolves.toEqual([]);
});

test("undocumented-surface points at the offending CSS rule, not the whole file", async () => {
  const warnings = await lintRanged(CSS);
  const w = warnings.find((x) => x.text.includes("undocumented-surface"));

  expect(w?.line).toBe(7); // `.button.-size-sm { font-size: small; }`
  expect(w?.endLine).toBe(7);
});

test("surface-not-found points at the @modifier tag's own line, not the whole doc-comment block", async () => {
  const css = `
/**
 * @component chip - A small labelled tag.
 * @modifier -color-nope — Doesn't exist in any selector.
 */
.chip { color: green; }
`;
  const warnings = await lintRanged(css);
  const w = warnings.find((x) => x.text.includes("surface-not-found"));

  expect(w?.line).toBe(4); // the `@modifier -color-nope` line
  expect(w?.endLine).toBe(4);
});

const lintWith = async (code: string, customSyntax: string): Promise<string[]> => {
  const result = await stylelint.lint({
    code,
    customSyntax,
    codeFilename: rscssFile,
    config: {
      plugins: [plugin],
      rules: {
        [ruleName]: [true, { rules: { "missing-summary": "warn" } }],
      },
    },
  });
  return result.results[0].warnings.map((w) => w.text);
};

test("lints a Vue <style> block through postcss-html (comment inside the block)", async () => {
  const vue = `<template><button class="btn" /></template>
<style>
/**
 * @component btn
 */
.btn { color: red; }
.btn.-size-sm { font-size: small; }
</style>`;
  const warnings = await lintWith(vue, "postcss-html");

  // btn has no summary; -size-sm is used but undocumented.
  expect(warnings.some((t) => t.includes("missing-summary"))).toBe(true);
  expect(warnings.some((t) => t.includes("undocumented-surface"))).toBe(true);
});

test("lints an in-template comment through postcss-styled-syntax", async () => {
  const ts = `import styled from "styled-components";
const Button = styled.button\`
  /**
   * @component button
   */
  color: red;
  &.-size-sm { font-size: small; }
\`;`;
  const warnings = await lintWith(ts, "postcss-styled-syntax");

  expect(warnings.some((t) => t.includes("missing-summary"))).toBe(true);
});
