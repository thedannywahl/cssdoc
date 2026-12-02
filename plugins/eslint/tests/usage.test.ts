import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import htmlParser from "@html-eslint/parser";
import { Linter } from "eslint";
import { expect, test } from "vite-plus/test";

import plugin from "../src/index.ts";

const CSS = `
/**
 * @component button
 * @summary The primary action control.
 * @modifier -color-secondary — A lower-emphasis action.
 * @modifier -variant-old {@deprecated} {@replacement -color-secondary}
 */
.button { color: red; }
.button.-color-secondary { color: blue; }
.button.-variant-old { color: gray; }
`;

const dir = mkdtempSync(join(tmpdir(), "cssdoc-usage-"));
const cssPath = join(dir, "components.css");
writeFileSync(cssPath, CSS);

const rules = {
  "cssdoc/valid-class-usage": ["warn", { css: [cssPath], modifierConvention: "rscss" }],
} satisfies Linter.RulesRecord;

const lintJsx = (code: string): string[] => {
  const linter = new Linter();
  return linter
    .verify(
      code,
      [
        {
          files: ["**/*.jsx"],
          languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            parserOptions: { ecmaFeatures: { jsx: true } },
          },
          plugins: { cssdoc: plugin },
          rules,
        },
      ],
      "test.jsx",
    )
    .map((m) => m.message);
};

const lintHtml = (code: string): string[] => {
  const linter = new Linter();
  return linter
    .verify(
      code,
      [
        {
          files: ["**/*.html"],
          languageOptions: { parser: htmlParser },
          plugins: { cssdoc: plugin },
          rules,
        },
      ],
      "test.html",
    )
    .map((m) => m.message);
};

test("JSX className: flags an unknown modifier and a deprecated one on the component", () => {
  const messages = lintJsx(`export const x = <button className="button -bogus -variant-old" />;`);
  expect(messages.some((m) => m.includes("unknown-modifier") && m.includes("-bogus"))).toBe(true);
  expect(
    messages.some((m) => m.includes("deprecated-modifier") && m.includes("-color-secondary")),
  ).toBe(true);
});

test("class usage honors the governing tag vocabulary and updates it after config changes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-usage-config-"));
  const stylesheet = join(root, "button.css");
  const configPath = join(root, "cssdoc.json");
  const config = (alias: string) =>
    JSON.stringify({
      configVersion: 1,
      modifierConvention: "rscss",
      tagDefinitions: [{ tagName: alias, syntaxKind: "modifier", aliasFor: "modifier" }],
    });
  try {
    writeFileSync(
      stylesheet,
      "/** @component button\n * @variant -old {@deprecated}\n */\n.button {}\n.button.-old {}",
    );
    writeFileSync(configPath, config("variant"));
    const linter = new Linter({ cwd: root });
    const verify = () =>
      linter.verify(
        'export const x = <button className="button -old" />;',
        [
          {
            files: ["**/*.jsx"],
            languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
            plugins: { cssdoc: plugin },
            rules: { "cssdoc/valid-class-usage": ["warn", { css: [stylesheet] }] },
          },
        ],
        join(root, "page.jsx"),
      );
    expect(verify().some((message) => message.message.includes("deprecated-modifier"))).toBe(true);
    writeFileSync(configPath, config("alternate-variant"));
    expect(verify().some((message) => message.message.includes("deprecated-modifier"))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("JSX className: a valid modifier chain produces no messages", () => {
  expect(lintJsx(`export const x = <button className="button -color-secondary" />;`)).toEqual([]);
});

test("JSX: a `-modifier` on a non-cssdoc element is not flagged", () => {
  // No documented component among the tokens → no diagnostics (avoids false positives).
  expect(lintJsx(`export const x = <div className="grid -gap-4" />;`)).toEqual([]);
});

test("JSX dynamic bindings: template literal flags an unknown modifier", () => {
  const messages = lintJsx("export const x = <button className={`button -bogus`} />;");
  expect(messages.some((m) => m.includes("unknown-modifier") && m.includes("-bogus"))).toBe(true);
});

test("JSX dynamic bindings: clsx string args flag an unknown modifier", () => {
  const messages = lintJsx(`export const x = <button className={clsx("button", "-bogus")} />;`);
  expect(messages.some((m) => m.includes("unknown-modifier") && m.includes("-bogus"))).toBe(true);
});

test("JSX dynamic bindings: a valid modifier chain produces no messages", () => {
  expect(lintJsx("export const x = <button className={`button -color-secondary`} />;")).toEqual([]);
});

test("JSX dynamic bindings: a computed name (no string literal) is not flagged (best-effort)", () => {
  // An unquoted/computed class can't be read statically, so it's skipped rather than false-flagged.
  expect(lintJsx(`export const x = <button className={cx(buttonClasses)} />;`)).toEqual([]);
});

test("HTML class: flags an unknown modifier on the component", () => {
  const messages = lintHtml(`<button class="button -bogus">x</button>`);
  expect(messages.some((m) => m.includes("unknown-modifier") && m.includes("-bogus"))).toBe(true);
});

test("HTML class: a valid modifier chain produces no messages", () => {
  expect(lintHtml(`<button class="button -color-secondary">x</button>`)).toEqual([]);
});

test("class usage: @element constraints flag disallowed host tags in JSX and HTML", () => {
  const constrained = `
/**
 * @component button
 * @summary The primary action control.
 * @element button
 */
.button { color: red; }
`;
  const constrainedDir = mkdtempSync(join(tmpdir(), "cssdoc-element-"));
  const constrainedCss = join(constrainedDir, "components.css");
  writeFileSync(constrainedCss, constrained);
  const constrainedRules = {
    "cssdoc/valid-class-usage": ["warn", { css: [constrainedCss], modifierConvention: "rscss" }],
  } satisfies Linter.RulesRecord;

  const linter = new Linter();
  const jsxMsgs = linter
    .verify(
      `export const x = <div className="button" />;`,
      [
        {
          files: ["**/*.jsx"],
          languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            parserOptions: { ecmaFeatures: { jsx: true } },
          },
          plugins: { cssdoc: plugin },
          rules: constrainedRules,
        },
      ],
      "test.jsx",
    )
    .map((m) => m.message);
  expect(jsxMsgs.some((m) => m.includes("disallowed-element") && m.includes("<div>"))).toBe(true);

  const htmlMsgs = linter
    .verify(
      `<div class="button"></div>`,
      [
        {
          files: ["**/*.html"],
          languageOptions: { parser: htmlParser },
          plugins: { cssdoc: plugin },
          rules: constrainedRules,
        },
      ],
      "test.html",
    )
    .map((m) => m.message);
  expect(htmlMsgs.some((m) => m.includes("disallowed-element") && m.includes("<div>"))).toBe(true);
});

// ── CUBE (attribute) convention on JSX ────────────────────────────────────────────────────────────

const CUBE_CSS = `
/**
 * @component card
 * @summary A surface.
 */
.card { color: red; }
.card[data-variant="ghost"] { background: none; }
`;
const cubeDir = mkdtempSync(join(tmpdir(), "cssdoc-cube-"));
const cubeCssPath = join(cubeDir, "cube.css");
writeFileSync(cubeCssPath, CUBE_CSS);

const cubeRules = {
  "cssdoc/valid-class-usage": [
    "warn",
    { css: [cubeCssPath], modifierConvention: { structure: "attribute", separator: "data-" } },
  ],
} satisfies Linter.RulesRecord;

const lintJsxCube = (code: string): string[] => {
  const linter = new Linter();
  return linter
    .verify(
      code,
      [
        {
          files: ["**/*.jsx"],
          languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            parserOptions: { ecmaFeatures: { jsx: true } },
          },
          plugins: { cssdoc: plugin },
          rules: cubeRules,
        },
      ],
      "test.jsx",
    )
    .map((m) => m.message);
};

test("JSX attribute (CUBE): an unknown data-attribute value is flagged; a known one is not", () => {
  const bad = lintJsxCube(`export const x = <div className="card" data-variant="bogus" />;`);
  expect(bad.some((m) => m.includes("unknown-modifier") && m.includes("data-variant"))).toBe(true);
  expect(lintJsxCube(`export const x = <div className="card" data-variant="ghost" />;`)).toEqual(
    [],
  );
});

test("JSX attribute usage ignores dynamic and unrelated attributes and undocumented bases", () => {
  expect(
    lintJsxCube(
      `export const x = <div className="card" title="surface" data-variant={variant} {...props} />;`,
    ),
  ).toEqual([]);
  expect(lintJsxCube(`export const x = <div className="other" data-variant="bogus" />;`)).toEqual(
    [],
  );
  expect(
    lintJsxCube(`export const x = <UI.Card className="card" data-variant="ghost" />;`),
  ).toEqual([]);
});

test("an empty stylesheet list disables usage diagnostics", () => {
  const messages = new Linter().verify(
    `export const x = <div className="card -unknown" />;`,
    [
      {
        files: ["**/*.jsx"],
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { cssdoc: plugin },
        rules: { "cssdoc/valid-class-usage": ["warn", { css: [] }] },
      },
    ],
    "test.jsx",
  );
  expect(messages).toEqual([]);
});
