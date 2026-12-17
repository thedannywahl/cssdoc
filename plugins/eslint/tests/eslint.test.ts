import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as babelParser from "@babel/eslint-parser";
import * as embedded from "@cssdoc/embedded";
import { createEstreeInterpolationResolver, type EstreeProgram } from "@cssdoc/embedded-estree";
import { createBabelInterpolationResolver } from "@cssdoc/embedded-estree/babel";
import { createOxcInterpolationResolver } from "@cssdoc/embedded-estree/oxc";
import * as lintCore from "@cssdoc/lint-core";
import { Linter } from "eslint";
import { expect, test, vi } from "vite-plus/test";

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
  expect(messages.every((m) => m.ruleId?.startsWith("cssdoc/doc-"))).toBe(true);
  expect(messages.some((m) => m.message.includes("missing-summary"))).toBe(false);
  expect(
    messages.some(
      (m) => m.message.includes("undocumented-surface") && m.message.includes("button--size-sm"),
    ),
  ).toBe(true);
});

test("embedded preset lints CSS templates with the existing JavaScript AST", () => {
  const source = [
    'const label = "😀"; const size = "big";',
    'const unrelated = "<style>.ghost {}</style>";',
    "/** @component card - Card.",
    " * @modifier card--big - Big.",
    " */",
    "const style = css`",
    "  .card {} .card--${size} {}",
    "  .card--missing {}",
    "`;",
  ].join("\n");
  const messages = new Linter().verify(source, plugin.configs.embedded(), "test.js");
  const undocumented = messages.find(
    (message) =>
      message.message.includes("undocumented-surface") && message.message.includes("missing"),
  );

  expect(undocumented).toMatchObject({ line: 8, column: 3 });
  expect(messages.some((message) => message.message.includes("card--big"))).toBe(false);
  expect(messages.some((message) => message.message.includes("ghost"))).toBe(false);
});

test("embedded preset recognizes generated-root states only on component templates", () => {
  const source =
    "/** @component card\n * @cssstate :disabled - Disabled.\n */\nconst Card = styled`&:disabled { color: red; }`;";
  const linter = new Linter();
  const component = linter.verify(source, plugin.configs.embedded(), "test.js");
  const composition = linter.verify(
    source.replace("styled`", "css   `"),
    plugin.configs.embedded(),
    "test.js",
  );

  expect(component.some(({ message }) => message.includes("surface-not-found"))).toBe(false);
  expect(composition.some(({ message }) => message.includes("surface-not-found"))).toBe(true);
});

test("embedded preset reports opt-in undocumented component selectors", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-eslint-template-selector-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({ configVersion: 1, rules: { "undocumented-template-selector": "warn" } }),
    );
    const source =
      "const Button = styled.button`color:red;`;\nconst Card = styled.div`${Button}:hover .card {}`;";
    const messages = new Linter({ cwd: dir }).verify(
      source,
      plugin.configs.embedded(),
      join(dir, "card.js"),
    );

    const diagnostic = messages.find((message) =>
      message.message.includes("undocumented-template-selector"),
    );

    expect(diagnostic).toMatchObject({ line: 2, severity: 1 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("embedded severity rules share and release one lint pass", () => {
  const spy = vi.spyOn(embedded, "lintCssDocsFromSource");
  const source = "/** @component card - Card. */ const style = css`.card {}`;";
  try {
    const linter = new Linter();
    linter.verify(source, plugin.configs.embedded(), "test.js");

    expect(spy).toHaveBeenCalledOnce();

    linter.verify(source, plugin.configs.embedded(), "test.js");

    expect(spy).toHaveBeenCalledTimes(2);
  } finally {
    spy.mockRestore();
  }
});

test("embedded preset accepts the configured TypeScript ESLint parser", () => {
  const source = [
    'const size: string = "big";',
    "/** @component card - Card.",
    " * @modifier card--big - Big.",
    " */",
    "const style = css`.card {} .card--${size} {} .card--missing {}`;",
    "const element = <div />;",
  ].join("\n");
  const config: Linter.Config[] = [
    {
      files: ["**/*.tsx"],
      languageOptions: {
        parser: babelParser,
        parserOptions: {
          requireConfigFile: false,
          babelOptions: { parserOpts: { plugins: ["typescript", "jsx"] } },
        },
      },
    },
    ...plugin.configs.embedded(),
  ];
  const messages = new Linter().verify(source, config, "test.tsx");

  expect(messages.some((message) => message.message.includes("card--missing"))).toBe(true);
  expect(messages.some((message) => message.message.includes("card--big"))).toBe(false);
  expect(messages.some((message) => message.fatal)).toBe(false);
});

test("ESLint-provided programs resolve interpolations like the standalone adapters", () => {
  const source = [
    'const label = "é😀";',
    'const size = "big";',
    'const tone = "soft";',
    "/** @component card */",
    "const style = css`.card {} .card--${size} {} .card--${tone} {}`;",
  ].join("\n");
  const projection = embedded.projectCssWithInterpolations(source, { host: "js" });
  const expected = ["size", "tone"].map((name) => {
    const start = source.indexOf(`\${${name}}`);
    return {
      start,
      end: start + name.length + 3,
      kind: "literal",
      value: name === "size" ? "big" : "soft",
    };
  });
  const resolutions: unknown[] = [];
  const isProgram = (value: unknown): value is EstreeProgram =>
    typeof value === "object" && value !== null && "type" in value && value.type === "Program";
  const config: Linter.Config = {
    plugins: {
      probe: {
        rules: {
          resolve: {
            create(context) {
              return {
                Program() {
                  const program = context.sourceCode.ast;
                  if (!isProgram(program)) {
                    throw new TypeError("ESLint did not provide an ESTree program");
                  }
                  resolutions.push(createEstreeInterpolationResolver(program)(source, projection));
                },
              };
            },
          },
        },
      },
    },
    rules: { "probe/resolve": "error" },
  };
  for (const parser of [undefined, babelParser]) {
    const options = parser
      ? { languageOptions: { parser, parserOptions: { requireConfigFile: false } } }
      : {};

    expect(new Linter().verify(source, { ...config, ...options }, "test.js")).toEqual([]);
  }
  resolutions.push(
    createBabelInterpolationResolver("test.js")(source, projection),
    createOxcInterpolationResolver("test.js")(source, projection),
  );

  expect(resolutions).toEqual([expected, expected, expected, expected]);
});

test("a fully documented stylesheet produces no messages", () => {
  const clean = `
/**
 * @component chip - A small labelled tag.
 * @modifier chip--color-info — Informational.
 */
.chip { color: red; }
.chip--color-info { color: blue; }
`;

  expect(lint(clean)).toEqual([]);
});

test("the recommended preset includes upstream recommended CSS rules", () => {
  const messages = new Linter().verify(".card {}", plugin.configs.recommended, "test.css");

  expect(
    messages
      .filter((message) => message.ruleId === "css/no-empty-blocks")
      .map((message) => message.severity),
  ).toEqual([2]);
});

test("the two severity rules share one lint pass and release it after each run", () => {
  const spy = vi.spyOn(lintCore, "lintCssDocs");
  try {
    const linter = new Linter();
    linter.verify(CSS, plugin.configs.recommended, "test.css");

    expect(spy).toHaveBeenCalledOnce();

    linter.verify(CSS, plugin.configs.recommended, "test.css");

    expect(spy).toHaveBeenCalledTimes(2);
  } finally {
    spy.mockRestore();
  }
});

test("rejects differing severity-rule options instead of producing inconsistent diagnostics", () => {
  const [recommended] = plugin.configs.recommended;

  expect(() =>
    new Linter().verify(
      CSS,
      [
        {
          ...recommended,
          rules: {
            ...recommended.rules,
            "cssdoc/doc-errors": ["error", { rules: { "missing-summary": "error" } }],
            "cssdoc/doc-warnings": ["warn", { rules: { "missing-summary": "off" } }],
          },
        },
      ],
      "test.css",
    ),
  ).toThrow("must use identical options");
});

test.each([{ modifierConvention: "rscss" }, { structureIgnore: ["vendor-*"] }])(
  "rejects removed host parser policy %o",
  (options) => {
    const [recommended] = plugin.configs.recommended;

    expect(() =>
      new Linter().verify(
        CSS,
        [{ ...recommended, rules: { "cssdoc/doc-errors": ["error", options] } }],
        "test.css",
      ),
    ).toThrow(Object.keys(options)[0]);
  },
);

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
        "cssdoc/doc-errors": [
          "error",
          {
            ruleSeveritiesByTag: { modifier: { "undocumented-surface": "off" } },
          },
        ],
        "cssdoc/doc-warnings": [
          "warn",
          {
            ruleSeveritiesByTag: { modifier: { "undocumented-surface": "off" } },
          },
        ],
      },
    },
  ];
  const messages = new Linter().verify(
    "/**\n * @component card - A card.\n */\n.card {}\n.card--busy {}\n.card::part(label) {}",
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
              ...Object.fromEntries(
                ["doc-errors", "doc-warnings"].map((rule) => [
                  `cssdoc/${rule}`,
                  [
                    rule === "doc-errors" ? "error" : "warn",
                    {
                      rules: { "since-format": "off" },
                      ...(tagOverride
                        ? { ruleSeveritiesByTag: { "@since": { "since-format": "error" } } }
                        : {}),
                    },
                  ],
                ]),
              ),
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
  [{ rules: { "missing-summary": false } }, /should be equal to one of the allowed values/u],
  [
    { ruleSeveritiesByTag: { "@since": { typo: "warn" } } },
    /Unknown rule "typo" in ruleSeveritiesByTag\.@since/u,
  ],
])("rejects invalid rule settings in host options", (options, error) => {
  const [recommended] = plugin.configs.recommended;

  expect(() =>
    new Linter().verify(
      "/** @component card */ .card {}",
      [
        {
          ...recommended,
          rules: {
            ...recommended.rules,
            "cssdoc/doc-errors": ["error", options],
            "cssdoc/doc-warnings": ["warn", options],
          },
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
