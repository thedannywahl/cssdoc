/**
 * Shared conformance suite for the two `valid-doc-comments` adapters (see #34): asserts that
 * `@cssdoc/stylelint-plugin` and `@cssdoc/eslint-plugin` report the same rules, spans, and messages
 * for the same `(css, cssdoc.jsonc)` input, normalizing each host's message decoration.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { createIndex } from "@cssdoc/index";
import { lintOptionsForFile } from "@cssdoc/lint-core";
import { resolveNaming, resolveRuleSeverities } from "@cssdoc/providers";
import { isRuleId } from "@cssdoc/rules";
import { Linter } from "eslint";
import stylelint from "stylelint";
import { expect, test } from "vite-plus/test";

import { lintFiles, runLint } from "../../../packages/cli/src/index.ts";
import { CssDocLanguageService } from "../../../servers/language-server/src/service.ts";
import stylelintPlugin, { ruleName } from "../../stylelint/src/index.ts";
import eslintPlugin from "../src/index.ts";

interface Fixture {
  name: string;
  css: string;
  /** Absolute path a real `cssdoc.jsonc` should be discovered from; defaults to this test file's folder. */
  filename?: string;
  modifierConvention?: "bem" | "rscss" | "bare";
  naming?: { component?: string; part?: string };
}

const FIXTURES_DIR = resolve(import.meta.dirname, "fixtures");
const UNSCOPED_FIXTURE = fileURLToPath(new URL("./fixtures/unscoped.css", import.meta.url));
const DIAGNOSTIC_MESSAGE = /^\[([\w-]+)\](?:\s*\(line \d+\))?(.*)$/u;

// One fixture per rule `#34` calls out "at minimum", plus config-scoping fixtures (provider
// resolution, `structureIgnore`, a rule off-list, and `extends`) in nested `cssdoc.jsonc` scopes.
const FIXTURES: Fixture[] = [
  {
    name: "missing-summary",
    css: "/**\n * @component button\n */\n.button { color: red; }",
  },
  {
    name: "undocumented-surface",
    modifierConvention: "rscss",
    css: [
      "/**",
      " * @component button - A button.",
      " */",
      ".button {}",
      ".button.-size-sm {}",
    ].join("\n"),
  },
  {
    name: "undocumented-surface",
    css: [
      "/**",
      " * @component menu - A menu.",
      " */",
      ".menu { min-width: 10rem; }",
      "@scope (.menu) {",
      "  :scope > .item { padding: 0.5rem; }",
      "}",
    ].join("\n"),
  },
  {
    name: "undocumented-surface",
    css: [
      "/**",
      " * @component switch - A toggle.",
      " * @csspart thumb",
      " */",
      ".switch {}",
      ".switch::part(thumb) {}",
    ].join("\n"),
  },
  {
    name: "deprecated-requires-canonical",
    modifierConvention: "rscss",
    css: [
      "/**",
      " * @component button - A button.",
      " * @modifier -variant-old {@deprecated}",
      " */",
      ".button {}",
      ".button.-variant-old {}",
    ].join("\n"),
  },
  {
    name: "invalid-inline-tag",
    modifierConvention: "rscss",
    css: [
      "/**",
      " * @component breadcrumb - Breadcrumb navigation.",
      " * @modifier -size-small {@alias}",
      " */",
      ".breadcrumb {}",
      ".breadcrumb.-size-small {}",
    ].join("\n"),
  },
  {
    name: "surface-not-found",
    css: [
      "/**",
      " * @component chip - A small labelled tag.",
      " * @modifier -color-nope — Doesn't exist in any selector.",
      " */",
      ".chip { color: green; }",
    ].join("\n"),
    modifierConvention: "rscss",
  },
  {
    name: "structure-unknown-selector",
    css: [
      "/**",
      " * @component tabs - Tabs.",
      " * @part .list — The row.",
      " * @structure",
      " * .tabs {",
      " *   .list.bogus {}",
      " * }",
      " */",
      ".tabs {}",
      "@scope (.tabs) { :scope .list {} }",
    ].join("\n"),
  },
  {
    name: "reference-not-found",
    css: [
      "/**",
      " * @component shell - A shell.",
      " * @structure",
      " * .shell {",
      " *   .tabs-list:optional:is(.unknown-card) {}",
      " * }",
      " */",
      ".shell {}",
    ].join("\n"),
  },
  {
    name: "unknown-annotation-ref",
    css: [
      "/**",
      " * @component card - A card.",
      " * @annotation 1 - Keep focus ring.",
      " * @ref 2",
      " */",
      ".card {}",
    ].join("\n"),
  },
  {
    name: "reference-not-found",
    css: [
      "/**",
      " * @component table-cell - A table cell.",
      " * @memberOf ghost-table",
      " */",
      ".table-cell {}",
    ].join("\n"),
  },
  {
    name: "reference-not-found",
    css: [
      "/**",
      " * @component tabs - Tabs.",
      " * @member tab, ghost-panel",
      " */",
      ".tabs {}",
      "/**",
      " * @component tab - A tab.",
      " */",
      ".tab {}",
    ].join("\n"),
  },
  {
    name: "reference-not-found",
    modifierConvention: "rscss",
    css: [
      "/**",
      " * @component table - A data table.",
      " * @affects modifier(.-layout-stacked) -> ghost-cell#pseudo-element(::before) — Adds a label.",
      " */",
      ".table {}",
      ".table.-layout-stacked {}",
    ].join("\n"),
  },
  {
    name: "invalid-default-value",
    css: [
      "/**",
      " * @component slider - A slider.",
      " * @property --track — the rail.",
      " */",
      "@property --track {",
      '  syntax: "<length>";',
      "  inherits: false;",
      "  initial-value: red;",
      "}",
      ".slider { --track: 8px; }",
    ].join("\n"),
  },
  {
    name: "invalid-property-value",
    css: [
      "/**",
      " * @component slider - A slider.",
      " * @property --track — the rail.",
      " */",
      "@property --track {",
      '  syntax: "<length>";',
      "  inherits: false;",
      "  initial-value: 4px;",
      "}",
      ".slider { --track: blue; }",
    ].join("\n"),
  },
  {
    name: "invalid-fallback-value",
    css: [
      "/**",
      " * @component slider - A slider.",
      " * @property --track — the rail.",
      " */",
      "@property --track {",
      '  syntax: "<length>";',
      "  inherits: false;",
      "  initial-value: 4px;",
      "}",
      ".slider { width: var(--track, green); }",
    ].join("\n"),
  },
  {
    name: "invalid-property-value",
    css: [
      "/** @component slider - A slider. */",
      '@property --track { syntax: "<length>"; inherits: false; initial-value: 4px; }',
      ".slider { --track: auto; }",
    ].join("\n"),
  },
  {
    name: "invalid-property-syntax",
    css: [
      "/** @component slider - A slider. */",
      '@property --track { syntax: "<colour>"; inherits: false; initial-value: 4px; }',
      ".slider { --track: red; }",
    ].join("\n"),
  },
  {
    name: "unknown-element",
    css: "/** @component slider - A slider.\n * @element buton, marquee, my-widget\n */\n.slider {}",
  },
];

// A nested `cssdoc.jsonc` scope (`fixtures/scoped/`) turns `surface-not-found` off, resolves a sibling
// `.widget` via `providers`, and suppresses `.legacy-thing` via `structureIgnore` — all three of which
// would otherwise fire on this CSS. Both adapters must honor the scope identically.
const SCOPED_FIXTURE: Fixture = {
  name: "nested cssdoc.jsonc scope (rules off-list, providers, structureIgnore)",
  filename: resolve(FIXTURES_DIR, "scoped/consumer.css"),
  css: [
    "/**",
    " * @component panel - A panel.",
    " * @part .ghost — A part no selector defines.",
    " * @structure",
    " * .panel {",
    " *   .widget {}",
    " *   .legacy-thing {}",
    " * }",
    " */",
    ".panel {}",
  ].join("\n"),
};

// A nested `cssdoc.jsonc` with `extends` inherits the base's rule off-list.
const EXTENDS_FIXTURE: Fixture = {
  name: "nested cssdoc.jsonc scope (extends)",
  filename: resolve(FIXTURES_DIR, "extends-scope/consumer.css"),
  css: "/**\n * @component button\n */\n.button { color: red; }",
};

const OVERRIDES_FIXTURE: Fixture = {
  name: "nested cssdoc.jsonc scope (overrides)",
  filename: resolve(FIXTURES_DIR, "overrides/consumer.css"),
  css: "/**\n * @component button\n */\n.button { color: red; }",
};

interface Diagnostic {
  rule: string;
  line: number;
  message: string;
  severity: "error" | "warning";
  span?: { start: { line: number; column: number }; end: { line: number; column: number } };
}

/** Strip each host's message decoration while retaining normalized source spans. */
function normalize(
  raw: string,
  line: number,
  severity: "error" | "warning",
  span?: Diagnostic["span"],
): Diagnostic {
  const m = DIAGNOSTIC_MESSAGE.exec(raw);
  const rule = m?.[1] ?? "";
  const decorated = (m?.[2] ?? raw).trim();
  const suffix = "(cssdoc/valid-doc-comments)";
  const message = decorated.endsWith(suffix)
    ? decorated.slice(0, -suffix.length).trimEnd()
    : decorated;
  return { rule, line, message: message.replace(/\.$/u, ""), severity, ...(span ? { span } : {}) };
}

test("normalization strips stylelint's rule suffix and surrounding whitespace", () => {
  expect(normalize("[example] A message.  (cssdoc/valid-doc-comments)", 1, "warning")).toEqual({
    rule: "example",
    line: 1,
    message: "A message",
    severity: "warning",
  });
  expect(normalize("[example] A message.", 1, "error").message).toBe("A message");
});

function runEslint(fixture: Fixture): Diagnostic[] {
  const filename =
    fixture.filename ??
    (fixture.modifierConvention === "rscss"
      ? resolve(FIXTURES_DIR, "rscss/input.css")
      : UNSCOPED_FIXTURE);
  const recommended = eslintPlugin.configs.recommended[0];
  const options = fixture.naming ? { naming: fixture.naming } : {};
  const config: Linter.Config[] = [
    {
      files: ["**/*.css"],
      plugins: { ...recommended.plugins },
      language: "css/css",
      rules: {
        "cssdoc/doc-errors": ["error", options],
        "cssdoc/doc-warnings": ["warn", options],
      },
    },
  ];
  const linter = new Linter({ cwd: dirname(filename) });
  return linter.verify(fixture.css, config, filename).map((m) =>
    normalize(
      m.message,
      m.line,
      m.severity === 2 ? "error" : "warning",
      m.endLine !== undefined && m.endColumn !== undefined
        ? {
            start: { line: m.line, column: m.column },
            end: { line: m.endLine, column: m.endColumn },
          }
        : undefined,
    ),
  );
}

async function runStylelint(fixture: Fixture): Promise<Diagnostic[]> {
  const result = await stylelint.lint({
    code: fixture.css,
    codeFilename:
      fixture.filename ??
      (fixture.modifierConvention === "rscss"
        ? resolve(FIXTURES_DIR, "rscss/input.css")
        : UNSCOPED_FIXTURE),
    config: {
      plugins: [stylelintPlugin],
      rules: {
        [ruleName]: [true, fixture.naming ? { naming: fixture.naming } : {}],
      },
    },
  });
  return result.results[0].warnings.map((w) =>
    normalize(
      w.text,
      w.line,
      w.severity,
      w.endLine !== undefined && w.endColumn !== undefined
        ? {
            start: { line: w.line, column: w.column },
            end: { line: w.endLine, column: w.endColumn },
          }
        : undefined,
    ),
  );
}

const sortDiagnostics = (diagnostics: readonly Diagnostic[]): Diagnostic[] =>
  [...diagnostics].sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));

test.each([...FIXTURES, SCOPED_FIXTURE, EXTENDS_FIXTURE, OVERRIDES_FIXTURE])(
  "stylelint and eslint agree on: $name",
  async (fixture) => {
    const eslintDiagnostics = sortDiagnostics(runEslint(fixture));
    const stylelintDiagnostics = sortDiagnostics(await runStylelint(fixture));
    for (const diagnostic of [...eslintDiagnostics, ...stylelintDiagnostics]) {
      expect(isRuleId(diagnostic.rule)).toBe(true);
    }

    expect(stylelintDiagnostics).toEqual(eslintDiagnostics);
  },
);

test.each(FIXTURES)("the $name fixture fires its named rule", async (fixture) => {
  const diagnostics = await runStylelint(fixture);

  expect(diagnostics.map((diagnostic) => diagnostic.rule)).toContain(fixture.name);
});

test("the scoped fixture's off-list, providers, and structureIgnore all suppress their target rule", async () => {
  const diagnostics = await runStylelint(SCOPED_FIXTURE);

  expect(diagnostics).toEqual([]);
});

test("the extends fixture inherits the base's rule off-list", async () => {
  const diagnostics = await runStylelint(EXTENDS_FIXTURE);

  expect(diagnostics.some((d) => d.rule === "missing-summary")).toBe(false);
});

test("the overrides fixture applies its matching rule off-list", async () => {
  const diagnostics = await runStylelint(OVERRIDES_FIXTURE);

  expect(diagnostics.some((d) => d.rule === "missing-summary")).toBe(false);
});

test.each(["explicit", "discovery"])(
  "CLI, ESLint, and Stylelint use the %s project and live linted source",
  async (mode) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-project-hosts-"));
    try {
      const file = join(dir, "child.css");
      const base = join(dir, "base.css");
      const child = "/** @component child\n * @extends base\n */\n.child {}";
      writeFileSync(
        join(dir, "cssdoc.json"),
        JSON.stringify({
          configVersion: 1,
          ...(mode === "explicit" ? { sources: ["*.css"] } : {}),
        }),
      );
      writeFileSync(file, child);
      writeFileSync(base, "/** @component base */\n.base {}");
      const fixture: Fixture = { name: "child", filename: file, css: child };
      const missing = (diagnostics: readonly DiagnosticSignature[]) =>
        diagnostics.filter(({ rule }) => rule === "reference-not-found");

      expect(missing(lintFiles(["child.css"], dir)[0].violations)).toEqual([]);
      expect(missing(runEslint(fixture))).toEqual([]);
      expect(missing(await runStylelint(fixture))).toEqual([]);

      const edited = { ...fixture, css: child.replace("@extends base", "@extends missing") };

      expect(missing(runEslint(edited))).toHaveLength(1);
      expect(missing(await runStylelint(edited))).toHaveLength(1);
      expect(missing(lintFiles(["child.css"], dir)[0].violations)).toEqual([]);

      writeFileSync(base, "/** @component renamed */\n.renamed {}");
      const cli = lintFiles(["child.css"], dir)[0]
        .violations.filter(({ rule }) => rule === "reference-not-found")
        .map((violation) =>
          normalize(
            `[${violation.rule}] ${violation.message}`,
            violation.line,
            violation.severity,
            violation.span,
          ),
        );

      expect(cli).toHaveLength(1);
      expect(missing(runEslint(fixture))).toEqual(cli);
      expect(missing(await runStylelint(fixture))).toEqual(cli);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test("lint hosts don't claim missing references for a file outside the selected sources", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-project-excluded-source-"));
  try {
    const file = join(dir, "child.css");
    const css = "/** @component child\n * @extends missing\n */\n.child {}";
    writeFileSync(join(dir, "cssdoc.json"), '{"configVersion":1,"sources":[]}');
    writeFileSync(file, css);
    const fixture: Fixture = { name: "child", filename: file, css };
    for (const diagnostics of [
      lintFiles(["child.css"], dir)[0].violations,
      runEslint(fixture),
      await runStylelint(fixture),
    ]) {
      expect(diagnostics).not.toContainEqual(
        expect.objectContaining({ rule: "reference-not-found" }),
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  {
    name: "invalid config",
    config: { rules: { "unknown-rule": "warn" } },
    expected: "unknown-rule",
  },
  {
    name: "unavailable provider",
    config: { providers: [{ path: "./missing.css" }] },
    expected: "missing.css",
  },
])("$name is reported by ESLint and Stylelint", async ({ config, expected }) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-invalid-host-config-"));
  try {
    const filename = join(dir, "a.css");
    writeFileSync(join(dir, "cssdoc.json"), JSON.stringify({ configVersion: 1, ...config }));
    const fixture: Fixture = { name: "invalid-host-config", css: ".a {}", filename };

    expect(() => runEslint(fixture)).toThrow(expected);
    await expect(runStylelint(fixture)).rejects.toThrow(expected);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const CROSS_HOST_FILES = [
  {
    path: "src/card.css",
    source: [
      "/* cssdoc-expect-error missing-summary */",
      "/**",
      " * @component card",
      " * @sealed",
      " * @annotation 1 - Keep focus.",
      " * @ref 2",
      " */",
      ".card { margin: inherit; }",
    ].join("\n"),
    expectedRules: ["unknown-annotation-ref"],
    expectedSeverities: ["warning"],
  },
  {
    path: "docs/card.css",
    source: [
      "/* cssdoc-expect-error missing-summary */",
      "/** @component documented - A documented card.",
      " */",
      ".documented {}",
    ].join("\n"),
    expectedRules: ["cssdoc-directive"],
    expectedSeverities: ["error"],
  },
  {
    path: "directive-off.css",
    source: "/* cssdoc-expect-error missing-summary */\n.plain {}\n",
    expectedRules: [],
    expectedSeverities: [],
  },
  {
    path: "directive-warn.css",
    source: "/* cssdoc-expect-error missing-summary */\n.plain {}\n",
    expectedRules: ["cssdoc-directive"],
    expectedSeverities: ["warning"],
  },
  {
    path: "directive-error.css",
    source: "/* cssdoc-expect-error missing-summary */\n.plain {}\n",
    expectedRules: ["cssdoc-directive"],
    expectedSeverities: ["error"],
  },
  {
    path: "directive-scoped.css",
    source: [
      "/** @component card - A card.",
      " */",
      ".card {}",
      "/* cssdoc-disable-next-line undocumented-surface(modifier) */",
      ".card--busy, .card__part {}",
    ].join("\n"),
    expectedRules: ["undocumented-surface"],
    expectedSeverities: ["warning"],
  },
] as const;

const CROSS_HOST_CONFIG = {
  configVersion: 1,
  rules: {
    "missing-summary": "error",
    "unknown-annotation-ref": "warn",
    "sealed-reset-value": "error",
    "cssdoc-directive": "warn",
  },
  ruleOptions: { values: { allowInherit: true } },
  overrides: [
    { files: "src/*.css", rules: { "missing-summary": "error" } },
    { files: "docs/*.css", rules: { "missing-summary": "off", "cssdoc-directive": "error" } },
    { files: "directive-off.css", rules: { "cssdoc-directive": "off" } },
    { files: "directive-warn.css", rules: { "cssdoc-directive": "warn" } },
    { files: "directive-error.css", rules: { "cssdoc-directive": "error" } },
  ],
};

function createCrossHostService(dir: string, configName = "cssdoc.json"): CssDocLanguageService {
  const config = CssDocConfigFile.loadFile(join(dir, configName));
  if (config.hasErrors) throw new Error(config.getErrorSummary());
  const configuration = config.toConfiguration();
  const index = createIndex("", { configuration });
  const service = new CssDocLanguageService(index);
  service.setScopes([
    {
      dir,
      configuration,
      index,
      severities: resolveRuleSeverities(config.ruleSeverities),
      severitiesForFile: (path) => resolveRuleSeverities(config.ruleSeveritiesForFile(path)),
      ruleOptions: config.ruleOptions,
      lintPolicyForFile: (path) => {
        const policy = config.lintPolicyForFile(path);
        return { ruleOptions: policy.ruleOptions, naming: resolveNaming(policy.naming) };
      },
      naming: resolveNaming(config.naming),
      structureIgnore: config.ruleOptions.structureIgnore,
    },
  ]);
  return service;
}

const FILE_POLICY_CONFIG = {
  configVersion: 1,
  rules: {
    "component-name-case": "error",
    "invalid-surface-subject": "error",
    "since-format": "error",
    "tag-order": "error",
    "structure-unknown-selector": "error",
  },
  ruleOptions: { structureIgnore: ["external"] },
  overrides: [
    {
      files: "src/*.css",
      naming: { component: "pascalCase" },
      ruleOptions: {
        propertyNamespaces: ["acme"],
        sinceFormat: "semver",
        tagOrder: ["example", "remarks"],
        structureIgnore: [],
      },
    },
    { files: "src/reset.css", ruleOptions: { structureIgnore: null } },
  ],
};

test("shared lint options apply host overrides after file policy and canonicalize tag aliases", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-lint-options-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        rules: { "empty-prose": "error" },
        ruleSeveritiesByTag: { component: { "empty-prose": "warn" } },
        ruleOptions: {
          values: { allowInherit: true },
          sealed: { mode: "compat" },
          structureIgnore: [],
        },
        membership: { reciprocity: "require" },
        overrides: [{ files: "src/*.css", naming: { component: "pascalCase" } }],
      }),
    );
    const config = CssDocConfigFile.loadFile(join(dir, "cssdoc.json"));

    expect(config.messages).toEqual([]);

    const options = lintOptionsForFile(config, join(dir, "src/card.css"), {
      rules: { "empty-prose": "off" },
      ruleSeveritiesByTag: { "@name": { "empty-prose": "error" } },
      naming: { part: "camelCase" },
      ruleOptions: { values: {}, sealed: {} },
      membership: { conflicts: "prefer-child" },
    });

    expect(options.rules?.["empty-prose"]).toBe("off");
    expect(options.ruleSeveritiesByTag?.component?.["empty-prose"]).toBe("error");
    expect(options.naming).toEqual({ component: "pascalCase", part: "camelCase" });
    expect(options.ruleOptions).toMatchObject({
      values: { allowInherit: true },
      sealed: { mode: "compat" },
    });
    expect(options.membership).toEqual({ conflicts: "prefer-child", reciprocity: "require" });
    expect(options.structureIgnore).toEqual([]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("shared lint options reject legacy parser policy from untyped hosts", () => {
  const config = CssDocConfigFile.loadFile(resolve(FIXTURES_DIR, "rscss/cssdoc.json"));
  for (const host of [
    { modifierConvention: "bem" },
    { structureIgnore: [] },
    { ruleOptions: { structureIgnore: [] } },
  ]) {
    expect(() => {
      Reflect.apply(lintOptionsForFile, undefined, [config, undefined, host]);
    }).toThrow("Configure modifierConvention and structureIgnore in cssdoc.json.");
  }
});

test("all lint hosts apply per-file naming and rule policy overrides", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cross-host-policy-"));
  const source = `/** @component card - Card.
 * @since invalid
 * @property --other-gap - Gap.
 * @remarks usage - Remarks.
 * @example docs - Example.
 * @structure
 * .card { .external {} }
 */
.card { --other-gap: 1px; }
`;
  try {
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "cssdoc.json"), JSON.stringify(FILE_POLICY_CONFIG));
    writeFileSync(join(dir, "src/card.css"), source);
    writeFileSync(join(dir, "src/reset.css"), source);
    writeFileSync(join(dir, "other.css"), source);
    const service = createCrossHostService(dir);
    const cli = new Map(
      lintFiles(["**/*.css"], dir).map((result) => [result.file, result.violations]),
    );
    const paths = ["src/card.css", "src/reset.css", "other.css"];
    const stylelintResults = await Promise.all(
      paths.map((path) => runStylelint({ name: path, css: source, filename: join(dir, path) })),
    );
    for (const [index, path] of paths.entries()) {
      const fixture: Fixture = { name: path, css: source, filename: join(dir, path) };
      const diagnostics = [
        runEslint(fixture),
        stylelintResults[index],
        cli.get(path) ?? [],
        languageServiceSignatures(service, source, join(dir, path)),
      ];
      const targetRules = [
        "component-name-case",
        "invalid-surface-subject",
        "since-format",
        "structure-unknown-selector",
        "tag-order",
      ];
      for (const host of diagnostics) {
        expect(
          host
            .filter(({ rule }) => targetRules.includes(rule))
            .map(({ rule }) => rule)
            .sort(),
        ).toEqual(path.startsWith("src/") ? [...targetRules].sort() : []);
      }
    }
    const overridden: Fixture = {
      name: "host naming override",
      css: source,
      filename: join(dir, "src/card.css"),
      naming: { component: "lowercase" },
    };

    expect(runEslint(overridden).some(({ rule }) => rule === "component-name-case")).toBe(false);
    expect(
      (await runStylelint(overridden)).some(({ rule }) => rule === "component-name-case"),
    ).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

type DiagnosticSignature = Pick<Diagnostic, "rule" | "line" | "severity" | "span">;

function signatures(diagnostics: readonly DiagnosticSignature[]) {
  return [...diagnostics]
    .sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule))
    .map(({ rule, line }) => ({ rule, line }));
}

function languageServiceSignatures(
  service: CssDocLanguageService,
  source: string,
  path: string,
): DiagnosticSignature[] {
  return service.diagnostics(source, "css", path).map((item) => ({
    rule: String(item.code),
    line: item.range.start.line + 1,
    severity: item.severity === 1 ? "error" : "warning",
    span: {
      start: { line: item.range.start.line + 1, column: item.range.start.character + 1 },
      end: { line: item.range.end.line + 1, column: item.range.end.character + 1 },
    },
  }));
}

test("language service and lint adapters agree on webref diagnostics", async () => {
  const fixture = {
    name: "webref",
    css: [
      "/** @component slider - A slider.",
      " * @element buton, marquee, my-widget",
      " */",
      '@property --track { syntax: "<length>"; inherits: false; initial-value: 4px; }',
      ".slider { --track: auto; }",
    ].join("\n"),
  };
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-webref-hosts-"));
  try {
    writeFileSync(join(dir, "cssdoc.json"), '{"configVersion":1}');
    const path = join(dir, "input.css");
    const relevant = new Set(["unknown-element", "obsolete-element", "invalid-property-value"]);
    const signature = (diagnostics: ReadonlyArray<{ rule: string; line: number }>) =>
      diagnostics
        .filter(({ rule }) => relevant.has(rule))
        .map(({ rule, line }) => ({ rule, line }))
        .sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
    const service = createCrossHostService(dir);
    const lintFixture = { ...fixture, filename: path };
    const expected = signature(runEslint(lintFixture));

    expect(expected.map(({ rule }) => rule)).toEqual([
      "obsolete-element",
      "unknown-element",
      "invalid-property-value",
    ]);
    expect(signature(await runStylelint(lintFixture))).toEqual(expected);
    expect(signature(languageServiceSignatures(service, fixture.css, path))).toEqual(expected);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI, language service, Stylelint, and ESLint agree on a shared configured fixture", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cross-host-"));
  try {
    mkdirSync(join(dir, "src"));
    mkdirSync(join(dir, "docs"));
    writeFileSync(join(dir, "cssdoc.json"), JSON.stringify(CROSS_HOST_CONFIG));
    for (const { path, source } of CROSS_HOST_FILES) writeFileSync(join(dir, path), source);
    const service = createCrossHostService(dir);
    const cliResults = new Map(
      lintFiles(["**/*.css"], dir).map((result) => [result.file, result.violations]),
    );
    const hostResults = await Promise.all(
      CROSS_HOST_FILES.map(async ({ path, source }) => {
        const fixture: Fixture = { name: path, css: source, filename: join(dir, path) };
        const stylelintDiagnostics = await runStylelint(fixture);
        const cli = (cliResults.get(path) ?? []).map((item) => ({
          rule: item.rule,
          line: item.line,
          severity: item.severity,
        }));
        return {
          path,
          hosts: [
            ["ESLint", runEslint(fixture)],
            ["Stylelint", stylelintDiagnostics],
            ["CLI", cli],
            ["language service", languageServiceSignatures(service, source, join(dir, path))],
          ] as const,
        };
      }),
    );

    expect(
      hostResults.find(({ path }) => path === "directive-scoped.css")?.hosts[0][1][0].message,
    ).toContain('Part ".card__part"');

    for (const { path, hosts } of hostResults) {
      const expected = signatures(hosts[0][1]);
      for (const [host, diagnostics] of hosts.slice(1)) {
        expect(signatures(diagnostics), `${path}: ${host}`).toEqual(expected);
      }
      const fixture = CROSS_HOST_FILES.find((item) => item.path === path);

      expect(expected.map((diagnostic) => diagnostic.rule)).toEqual(fixture?.expectedRules);

      for (const [host, diagnostics] of hosts) {
        expect(
          diagnostics.map(({ severity }) => severity),
          `${path}: ${host} configured severity`,
        ).toEqual(fixture?.expectedSeverities);
      }
      const eslintExit = hosts[0][1].some(({ severity }) => severity === "error") ? 1 : 0;

      expect(runLint({ cwd: dir, globs: [path] }).exitCode, `${path}: CLI exit status`).toBe(
        eslintExit,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  ["button", "cssdoc.json", "button.css"],
  ["tabs-bem", "cssdoc.json", "tabs.css"],
  ["tabs-bare", "cssdoc.jsonc", "tabs.css"],
  ["tabs-rscss", "cssdoc.json", "tabs.css"],
  ["x-banner", "cssdoc.jsonc", "banner.css"],
  ["record-kinds", "cssdoc.json", "records.css"],
  ["tabs-structure", "cssdoc.json", "tabs.css"],
] as const)(
  "lint hosts agree on the shared %s scenario and a malformed variant",
  async (scenario, configName, cssName) => {
    const original = fileURLToPath(new URL(`../../../examples/${scenario}/`, import.meta.url));
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-scenario-hosts-"));
    try {
      cpSync(original, dir, { recursive: true });
      const path = join(dir, cssName);
      const clean = readFileSync(path, "utf8");
      const componentLineEnd = clean.indexOf("\n", clean.indexOf("@component "));

      expect(componentLineEnd).toBeGreaterThan(0);

      const malformed = `${clean.slice(0, componentLineEnd)}\n * @remarks Missing divider.${clean.slice(componentLineEnd)}`;

      expect(malformed).not.toBe(clean);

      const verifyScenario = async (
        source: string,
        expectedRules: readonly string[],
      ): Promise<void> => {
        writeFileSync(path, source);
        const project = loadProject(CssDocConfigFile.loadFile(join(dir, configName)));

        expect(project.messages).toEqual([]);
        expect(project.workspace.sources).toHaveLength(1);

        const service = createCrossHostService(dir, configName);
        const fixture: Fixture = { name: scenario, css: source, filename: path };
        const cliResults = lintFiles([cssName], dir);

        expect(cliResults).toHaveLength(1);

        const cliResult = cliResults.at(0);
        if (!cliResult) throw new Error(`Missing CLI result for ${cssName}.`);
        const hosts = [
          runEslint(fixture),
          await runStylelint(fixture),
          cliResult.violations,
          languageServiceSignatures(service, source, path),
        ];
        const expected = signatures(hosts[0]);

        expect(expected.map(({ rule }) => rule)).toEqual(expectedRules);
        expect(hosts[1]).toEqual(hosts[0]);

        for (const diagnostics of hosts.slice(1)) {
          expect(signatures(diagnostics)).toEqual(expected);
          expect(diagnostics.map(({ severity, span }) => ({ severity, span }))).toEqual(
            hosts[0].map(({ severity, span }) => ({ severity, span })),
          );
        }
      };
      await verifyScenario(clean, []);
      await verifyScenario(malformed, ["missing-prose-divider"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
