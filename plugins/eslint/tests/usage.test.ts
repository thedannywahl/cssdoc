import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import htmlParser from "@html-eslint/parser";
import { Linter } from "eslint";
import { expect, test } from "vite-plus/test";

import plugin from "../src/index.ts";

const CSS = `
/**
 * @component button - The primary action control.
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
writeFileSync(join(dir, "cssdoc.json"), '{"configVersion": 1, "modifierConvention": "rscss"}');

const rules = {
  "cssdoc/valid-class-usage": "warn",
} satisfies Linter.RulesRecord;

const lintJsx = (code: string): string[] => {
  const linter = new Linter({ cwd: dir });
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
      join(dir, "test.jsx"),
    )
    .map((m) => m.message);
};

const lintHtml = (code: string): string[] => {
  const linter = new Linter({ cwd: dir });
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
      join(dir, "test.html"),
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

test("class usage honors configured rule severities and file overrides", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-usage-severity-"));
  try {
    writeFileSync(join(root, "button.css"), "/** @component button */ .button {}");
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        rules: { "unknown-modifier": "off" },
        overrides: [{ files: "checked.jsx", rules: { "unknown-modifier": "warn" } }],
      }),
    );
    const linter = new Linter({ cwd: root });
    const config: Linter.Config[] = [
      {
        files: ["**/*.jsx"],
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { cssdoc: plugin },
        rules,
      },
    ];
    const code = 'const button = <button className="button button--missing" />;';

    expect(linter.verify(code, config, join(root, "ignored.jsx"))).toEqual([]);
    expect(
      linter.verify(code, config, join(root, "checked.jsx")).map(({ message }) => message),
    ).toEqual([expect.stringContaining("unknown-modifier")]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("class usage severity policy also applies to HTML and JSX attribute conventions", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-usage-severity-hosts-"));
  try {
    writeFileSync(join(root, "button.css"), "/** @component button */ .button {}");
    const configPath = join(root, "cssdoc.json");
    const linter = new Linter({ cwd: root });
    const verifyHtml = () =>
      linter.verify(
        '<button class="button button--missing"></button>',
        [
          {
            files: ["**/*.html"],
            languageOptions: { parser: htmlParser },
            plugins: { cssdoc: plugin },
            rules,
          },
        ],
        join(root, "page.html"),
      );
    writeFileSync(configPath, JSON.stringify({ configVersion: 1 }));

    expect(verifyHtml().some(({ message }) => message.includes("unknown-modifier"))).toBe(true);

    writeFileSync(
      configPath,
      JSON.stringify({ configVersion: 1, rules: { "unknown-modifier": "off" } }),
    );

    expect(verifyHtml()).toEqual([]);

    const attributeConfig = {
      configVersion: 1,
      modifierConvention: { structure: "attribute", separator: "data-" },
    };
    const verifyJsx = () =>
      linter.verify(
        'const button = <button className="button" data-variant="missing" />;',
        [
          {
            files: ["**/*.jsx"],
            languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
            plugins: { cssdoc: plugin },
            rules,
          },
        ],
        join(root, "page.jsx"),
      );
    writeFileSync(configPath, JSON.stringify(attributeConfig));

    expect(verifyJsx().some(({ message }) => message.includes("unknown-modifier"))).toBe(true);

    writeFileSync(
      configPath,
      JSON.stringify({ ...attributeConfig, rules: { "unknown-modifier": "off" } }),
    );

    expect(verifyJsx()).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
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
            rules: { "cssdoc/valid-class-usage": "warn" },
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

test("class usage follows project sources, providers, and file changes", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-usage-project-"));
  const configPath = join(root, "cssdoc.json");
  const buttonPath = join(root, "button.css");
  const cardPath = join(root, "card.css");
  const providerPath = join(root, "provider.css");
  const deprecated = (name: string) =>
    `/** @component ${name}\n * @modifier -old {@deprecated}\n */\n.${name} {}\n.${name}.-old {}`;
  try {
    writeFileSync(
      configPath,
      JSON.stringify({
        configVersion: 1,
        modifierConvention: "rscss",
        sources: ["button.css"],
        providers: [{ id: "ui", path: "./provider.css" }],
      }),
    );
    writeFileSync(buttonPath, deprecated("button"));
    writeFileSync(cardPath, deprecated("card"));
    writeFileSync(providerPath, deprecated("widget"));
    const linter = new Linter({ cwd: root });
    const verify = (name: string) =>
      linter.verify(
        `export const x = <div className="${name} -old" />;`,
        [
          {
            files: ["**/*.jsx"],
            languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
            plugins: { cssdoc: plugin },
            rules: { "cssdoc/valid-class-usage": "warn" },
          },
        ],
        join(root, "page.jsx"),
      );

    expect(
      verify("button").some((message) => message.message.includes("deprecated-modifier")),
    ).toBe(true);
    expect(verify("card")).toEqual([]);
    expect(
      verify("widget").some((message) => message.message.includes("deprecated-modifier")),
    ).toBe(true);

    writeFileSync(buttonPath, "/** @component button */ .button {} .button.-old {}");

    expect(verify("button")).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("class usage uses the nearest project and reports project loading errors", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-usage-nested-"));
  const nested = join(root, "nested");
  try {
    mkdirSync(nested);
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion": 1}');
    writeFileSync(join(nested, "cssdoc.json"), '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(
      join(root, "button.css"),
      "/** @component button\n * @modifier .button--old {@deprecated}\n */ .button {} .button--old {}",
    );
    writeFileSync(
      join(nested, "card.css"),
      "/** @component card\n * @modifier .card--old {@deprecated}\n */ .card {} .card--old {}",
    );
    const linter = new Linter({ cwd: root });
    const verify = (name: string) =>
      linter.verify(
        `export const x = <div className="${name} ${name}--old" />;`,
        [
          {
            files: ["**/*.jsx"],
            languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
            plugins: { cssdoc: plugin },
            rules: { "cssdoc/valid-class-usage": "warn" },
          },
        ],
        join(nested, "page.jsx"),
      );

    expect(verify("button")).toEqual([]);
    expect(verify("card").some((message) => message.message.includes("deprecated-modifier"))).toBe(
      true,
    );

    writeFileSync(
      join(nested, "cssdoc.json"),
      '{"configVersion": 1, "providers": [{"id": "missing", "path": "./missing.css"}]}',
    );

    expect(() => verify("card")).toThrow(/missing\.css/u);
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
 * @component button - The primary action control.
 * @element button
 */
.button { color: red; }
`;
  const constrainedDir = mkdtempSync(join(tmpdir(), "cssdoc-element-"));
  const constrainedCss = join(constrainedDir, "components.css");
  writeFileSync(constrainedCss, constrained);
  writeFileSync(
    join(constrainedDir, "cssdoc.json"),
    '{"configVersion": 1, "modifierConvention": "rscss"}',
  );
  const constrainedRules = {
    "cssdoc/valid-class-usage": "warn",
  } satisfies Linter.RulesRecord;

  const linter = new Linter({ cwd: constrainedDir });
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
      join(constrainedDir, "test.jsx"),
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
      join(constrainedDir, "test.html"),
    )
    .map((m) => m.message);

  expect(htmlMsgs.some((m) => m.includes("disallowed-element") && m.includes("<div>"))).toBe(true);
});

// ── CUBE (attribute) convention on JSX ────────────────────────────────────────────────────────────

const CUBE_CSS = `
/**
 * @component card - A surface.
 */
.card { color: red; }
.card[data-variant="ghost"] { background: none; }
`;
const cubeDir = mkdtempSync(join(tmpdir(), "cssdoc-cube-"));
const cubeCssPath = join(cubeDir, "cube.css");
writeFileSync(cubeCssPath, CUBE_CSS);
writeFileSync(
  join(cubeDir, "cssdoc.json"),
  JSON.stringify({
    configVersion: 1,
    modifierConvention: { structure: "attribute", separator: "data-" },
  }),
);

const cubeRules = {
  "cssdoc/valid-class-usage": "warn",
} satisfies Linter.RulesRecord;

const lintJsxCube = (code: string): string[] => {
  const linter = new Linter({ cwd: cubeDir });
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
      join(cubeDir, "test.jsx"),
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

test("no governing configuration leaves class usage unchecked", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-usage-unconfigured-"));
  try {
    const messages = new Linter({ cwd: root }).verify(
      `export const x = <div className="card -unknown" />;`,
      [
        {
          files: ["**/*.jsx"],
          languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
          plugins: { cssdoc: plugin },
          rules: { "cssdoc/valid-class-usage": "warn" },
        },
      ],
      join(root, "test.jsx"),
    );

    expect(messages).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
