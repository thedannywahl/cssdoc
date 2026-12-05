import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { isRuleId } from "@cssdoc/rules";
import css from "@eslint/css";
import htmlParser from "@html-eslint/parser";
import { Linter } from "eslint";
import { afterAll, expect, test } from "vite-plus/test";

import plugin from "../src/index.ts";

// Every host rule that forwards catalog diagnostics. `require-component-docs` is ESLint-only and
// shows its own host rule ID, so it isn't listed.
const CATALOG_HOSTS = [
  "cssdoc/doc-errors",
  "cssdoc/doc-warnings",
  "cssdoc/valid-custom-properties",
  "cssdoc/valid-class-usage",
];

const CSS = `
/**
 * @component button
 * @modifier -variant-old {@deprecated} {@replacement -color-secondary}
 * @unknowntag
 */
.button { color: red; }
.button.-variant-old { color: gray; }
.button.-size-sm { font-size: small; }
@property --count { syntax: "<number>"; inherits: false; initial-value: 1; }
.card { --count: invalid; }
/** @component button */
.button { color: blue; }
`;

const dir = mkdtempSync(join(tmpdir(), "cssdoc-rule-id-"));
writeFileSync(join(dir, "components.css"), CSS);
writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1, "modifierConvention": "rscss"}');

afterAll(() => rmSync(dir, { recursive: true, force: true }));

function verify(code: string, file: string, config: Linter.Config): Linter.LintMessage[] {
  return new Linter({ cwd: dir }).verify(code, [config], join(dir, file));
}

const messages = [
  ...verify(CSS, "components.css", {
    files: ["**/*.css"],
    plugins: { css, cssdoc: plugin },
    language: "css/css",
    rules: {
      "cssdoc/doc-errors": "error",
      "cssdoc/doc-warnings": "warn",
      "cssdoc/valid-custom-properties": "error",
    },
  }),
  ...verify('export const x = <b className="button -bogus -variant-old" />;', "x.jsx", {
    files: ["**/*.jsx"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { cssdoc: plugin },
    rules: { "cssdoc/valid-class-usage": "warn" },
  }),
  ...verify('<b class="button -bogus"></b>', "page.html", {
    files: ["**/*.html"],
    languageOptions: { parser: htmlParser },
    plugins: { cssdoc: plugin },
    rules: { "cssdoc/valid-class-usage": "warn" },
  }),
];

test("every catalog host rule reports at least once in this fixture", () => {
  const hosts = new Set(messages.map(({ ruleId }) => ruleId));
  for (const host of CATALOG_HOSTS) expect(hosts).toContain(host);
});

test("catalog diagnostics start with a real rule ID", () => {
  for (const { ruleId, message } of messages) {
    if (!CATALOG_HOSTS.includes(ruleId ?? "")) continue;
    const id = /^\[([\w-]+)\] /u.exec(message)?.[1];

    expect(id !== undefined && isRuleId(id), `${String(ruleId)}: ${message}`).toBe(true);
  }
});
