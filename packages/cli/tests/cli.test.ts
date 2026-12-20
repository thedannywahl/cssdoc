import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";

import { expect, test } from "vite-plus/test";

import { formatResults, lintFiles, resolveFiles, runLint } from "../src/index.ts";

const toPosixPath = (path: string): string => path.split(sep).join("/");
const FIXTURES = resolve(import.meta.dirname, "fixtures");
const configJson = (value: object): string => JSON.stringify({ configVersion: 1, ...value });

const missingSummaryFixture = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-summary-"));
  writeFileSync(join(dir, "cssdoc.jsonc"), configJson({ rules: { "missing-summary": "warn" } }));
  writeFileSync(join(dir, "a.css"), "/**\n * @component button\n */\n.button {}\n");
  return dir;
};

test("lintFiles reports opt-in undocumented template selectors", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-template-selector-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      configJson({ rules: { "undocumented-template-selector": "error" } }),
    );
    writeFileSync(
      join(dir, "card.ts"),
      "const Button = styled.button`color:red;`;\nconst Card = styled.div`${Button}:hover .card {}`;",
    );
    const [result] = lintFiles(["card.ts"], dir);

    expect(result.violations).toContainEqual(
      expect.objectContaining({
        rule: "undocumented-template-selector",
        line: 2,
        severity: "error",
      }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resolveFiles expands a glob relative to cwd", () => {
  const files = resolveFiles(["dirty/*.css"], FIXTURES);

  expect(files).toEqual([resolve(FIXTURES, "dirty/a.css")]);
});

test("resolveFiles honors root .gitignore patterns and negations", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-ignore-"));
  mkdirSync(join(dir, ".git"));
  mkdirSync(join(dir, "src"));
  writeFileSync(join(dir, ".gitignore"), "ignored.css\r\n!keep.css\r\n/build/\r\n");
  writeFileSync(join(dir, "ignored.css"), "");
  writeFileSync(join(dir, "keep.css"), "");
  writeFileSync(join(dir, "src", "ignored.css"), "");
  writeFileSync(join(dir, "src", "keep.css"), "");
  mkdirSync(join(dir, "build"));
  writeFileSync(join(dir, "build", "a.css"), "");
  const files = resolveFiles(["**/*.css"], dir).map((file) =>
    toPosixPath(file.slice(dir.length + 1)),
  );

  expect(files).toEqual(["keep.css", "src/keep.css"]);
});

test("resolveFiles always excludes node_modules", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-node-modules-"));
  mkdirSync(join(dir, "node_modules"));
  writeFileSync(join(dir, "a.css"), "");
  writeFileSync(join(dir, "node_modules", "a.css"), "");
  const files = resolveFiles(["**/*.css"], dir).map((file) => file.slice(dir.length + 1));

  expect(files).toEqual(["a.css"]);
});

test("lint rejects ignored or unmatched inputs and can opt into ignored files", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-explicit-ignore-"));
  try {
    mkdirSync(join(dir, ".git"));
    mkdirSync(join(dir, "generated"));
    mkdirSync(join(dir, "node_modules"));
    writeFileSync(join(dir, ".gitignore"), "generated/\n");
    writeFileSync(join(dir, "generated", "ignored.css"), "/** @component card - Card. */ .card {}");
    writeFileSync(join(dir, "node_modules", "dependency.css"), "");
    writeFileSync(join(dir, "visible.css"), "/** @component visible - Visible. */ .visible {}");

    expect(() => runLint({ cwd: dir, globs: ["generated/*.css"] })).toThrow(/--no-ignore/);
    expect(() => runLint({ cwd: dir, globs: ["visible.css", "missing/*.css"] })).toThrow(
      /missing\/\*\.css.*matched no paths/,
    );
    expect(runLint({ cwd: dir, globs: ["generated/*.css"], ignore: false }).results).toEqual([
      expect.objectContaining({ file: join("generated", "ignored.css") }),
    ]);
    expect(() => runLint({ cwd: dir, globs: ["node_modules/*.css"], ignore: false })).toThrow(
      /node_modules remains excluded/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("missing-summary is off by default", () => {
  const [result] = lintFiles(["dirty/*.css"], FIXTURES);

  expect(toPosixPath(result?.file ?? "")).toBe("dirty/a.css");
  expect(result?.violations.some((v) => v.rule === "missing-summary")).toBe(false);
});

test("lintFiles honors the nearest cssdoc.jsonc's rule off-list", () => {
  const [result] = lintFiles(["clean/*.css"], FIXTURES);

  expect(result?.violations).toEqual([]);
});

test("lintFiles checks the first record in BOM-prefixed CSS with a BOM-prefixed config", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-bom-"));
  try {
    writeFileSync(
      join(dir, "cssdoc.json"),
      `\uFEFF${configJson({ rules: { "missing-summary": "error" } })}`,
    );
    writeFileSync(join(dir, "card.css"), "\uFEFF/** @component card */\n.card {}");
    const [result] = lintFiles(["card.css"], dir);

    expect(result.violations).toContainEqual(
      expect.objectContaining({ rule: "missing-summary", line: 1, severity: "error" }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  ["card.vue", '<template><div>Hi</div></template>\n<style lang="scss">\n', "\n</style>\n"],
  ["card.scss", "", ""],
  ["card.less", "", ""],
])("lintFiles supports %s and preserves source locations", (filename, prefix, suffix) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-host-"));
  try {
    writeFileSync(join(dir, "cssdoc.json"), configJson({ rules: { "missing-summary": "error" } }));
    writeFileSync(
      join(dir, filename),
      `${prefix}/** @component card */\n.card { & .title { color: red; } }${suffix}`,
    );
    const [result] = lintFiles([filename], dir);

    expect(result.violations).toContainEqual(
      expect.objectContaining({
        rule: "missing-summary",
        line: prefix ? 3 : 1,
        severity: "error",
      }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles matches documented dynamic part families in embedded CSS", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-interpolation-"));
  try {
    writeFileSync(
      join(dir, "card.ts"),
      "const style = css`/** @component card\n * @part .card__item-* - Dynamic items.\n */ .card {} .card__item-${size} {}`;",
    );
    const [result] = lintFiles(["card.ts"], dir);

    expect(result.violations.filter(({ rule }) => rule === "surface-not-found")).toEqual([]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles recognizes generated-root states only on component templates", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-generated-root-"));
  try {
    const source =
      "/** @component card\n * @cssstate :disabled - Disabled.\n */\nconst Card = styled`&:disabled { color: red; }`;";
    writeFileSync(join(dir, "card.ts"), source);
    const [component] = lintFiles(["card.ts"], dir);
    writeFileSync(join(dir, "card.ts"), source.replace("styled`", "css   `"));
    const [composition] = lintFiles(["card.ts"], dir);

    expect(component.violations.some(({ rule }) => rule === "surface-not-found")).toBe(false);
    expect(composition.violations.some(({ rule }) => rule === "surface-not-found")).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles resolves local interpolation literals and supports opting out", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-literals-"));
  try {
    writeFileSync(
      join(dir, "card.ts"),
      "const size = 'wide'; const style = css`/** @component card\n * @modifier .card--wide - Wide.\n */ .card {} .card--${size} {}`;",
    );
    const [resolved] = lintFiles(["card.ts"], dir);
    const [unresolved] = lintFiles(["card.ts"], dir, { resolveInterpolations: false });

    expect(resolved.violations.some(({ rule }) => rule === "surface-not-found")).toBe(false);
    expect(unresolved.violations.some(({ rule }) => rule === "surface-not-found")).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles falls back to a host-parser diagnostic and continues", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-invalid-host-"));
  try {
    writeFileSync(
      join(dir, "card.ts"),
      "const = ; const style = css`/** @component card */ .card {}`;",
    );

    const { violations } = lintFiles(["card.ts"], dir)[0];

    expect(
      violations.some(
        (violation) =>
          violation.rule === "missing-summary" && violation.message.includes("cssdoc-host-parser"),
      ),
    ).toBe(true);
    expect(() => lintFiles(["card.ts"], dir, { resolveInterpolations: false })).not.toThrow();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("project loading uses the same parser opt-out for sibling sources", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-project-host-"));
  try {
    writeFileSync(join(dir, "cssdoc.json"), configJson({ sources: ["card.css", "sibling.ts"] }));
    writeFileSync(join(dir, "card.css"), "/** @component card */ .card {}");
    writeFileSync(
      join(dir, "sibling.ts"),
      "const = ; const style = css`/** @component sibling */ .sibling {}`;",
    );

    expect(() => lintFiles(["card.css"], dir)).toThrow(/sibling\.ts/);
    expect(() => lintFiles(["card.css"], dir, { resolveInterpolations: false })).not.toThrow();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles keeps records within their embedded template", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-template-boundary-"));
  try {
    writeFileSync(
      join(dir, "card.ts"),
      "const first = css`/** @component card\n * @modifier .card--foreign - Other.\n */ .card {}`;\nconst second = css`.card--foreign {}`;",
    );
    const [result] = lintFiles(["card.ts"], dir);

    expect(result.violations).toContainEqual(
      expect.objectContaining({ rule: "surface-not-found" }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles checks each embedded stylesheet with its own dialect", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-mixed-"));
  try {
    writeFileSync(join(dir, "cssdoc.json"), configJson({ rules: { "missing-summary": "error" } }));
    writeFileSync(
      join(dir, "mixed.vue"),
      '<style lang="scss">/** @component scss */ .scss { $color: red; }</style>\n<style lang="less">/** @component less */ .less { .mixin(); }</style>',
    );
    const [result] = lintFiles(["mixed.vue"], dir);

    expect(
      result.violations.filter((v) => v.rule === "missing-summary").map((v) => v.line),
    ).toEqual([1, 2]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  ["card.sass", ".card\n  color: red"],
  ["card.vue", '<style lang="sass">\n.card\n  color: red\n</style>'],
])("lintFiles explains unsupported indented Sass in %s", (filename, source) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-sass-"));
  try {
    writeFileSync(join(dir, filename), source);

    expect(() => lintFiles([filename], dir)).toThrow(
      "Indented Sass syntax isn't supported; use SCSS instead.",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("--fix edits embedded CSS without changing its host", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-host-fix-"));
  try {
    writeFileSync(join(dir, "cssdoc.json"), configJson({ rules: { "missing-summary": "error" } }));
    const file = join(dir, "card.vue");
    writeFileSync(
      file,
      "<template><div>Hi</div></template>\n<style>\n/** @component card */\n.card {}\n</style>\n",
    );
    const result = runLint({ globs: ["card.vue"], cwd: dir, fix: true });

    expect(readFileSync(file, "utf8")).toBe(
      "<template><div>Hi</div></template>\n<style>\n/** @component card - TODO. */\n.card {}\n</style>\n",
    );
    expect(result.exitCode).toBe(0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles applies inherited rule resets and matching file overrides", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-rule-reset-"));
  try {
    writeFileSync(join(dir, "base.json"), configJson({ rules: { "missing-summary": "error" } }));
    writeFileSync(
      join(dir, "cssdoc.json"),
      configJson({
        extends: ["./base.json"],
        rules: { "missing-summary": null },
        overrides: [{ files: "strict.css", rules: { "missing-summary": "error" } }],
      }),
    );
    for (const name of ["normal.css", "strict.css"]) {
      writeFileSync(join(dir, name), "/** @component button */\n.button {}\n");
    }
    const results = lintFiles(["*.css"], dir);

    expect(results.find((result) => result.file === "normal.css")?.violations).not.toContainEqual(
      expect.objectContaining({ rule: "missing-summary" }),
    );
    expect(results.find((result) => result.file === "strict.css")?.violations).toContainEqual(
      expect.objectContaining({ rule: "missing-summary", severity: "error" }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each([
  [
    "invalid inherited config",
    { extends: ["./base.json"] },
    'additional properties: "unknown-rule"',
  ],
  ["unavailable provider", { providers: [{ path: "./missing.css" }] }, "missing.css"],
])("lintFiles rejects an %s instead of using partial context", (_name, config, error) => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-invalid-config-"));
  try {
    writeFileSync(join(dir, "base.json"), configJson({ rules: { "unknown-rule": "warn" } }));
    writeFileSync(join(dir, "cssdoc.json"), configJson(config));
    writeFileSync(join(dir, "a.css"), ".button { color: red; }");

    expect(() => lintFiles(["*.css"], dir)).toThrow(error);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles applies per-glob rule overrides from cssdoc.jsonc", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-overrides-"));
  mkdirSync(join(dir, "src"));
  mkdirSync(join(dir, "docs"));
  writeFileSync(
    join(dir, "cssdoc.jsonc"),
    configJson({
      rules: { "missing-summary": "error" },
      overrides: [{ files: "docs/*.css", rules: { "missing-summary": "off" } }],
    }),
  );
  writeFileSync(join(dir, "src", "a.css"), "/**\n * @component button\n */\n.button {}\n");
  writeFileSync(join(dir, "docs", "a.css"), "/**\n * @component card\n */\n.card {}\n");

  const results = lintFiles(["**/*.css"], dir);

  expect(results.find((r) => toPosixPath(r.file) === "src/a.css")?.violations[0]?.severity).toBe(
    "error",
  );
  expect(results.find((r) => toPosixPath(r.file) === "docs/a.css")?.violations).toEqual([]);
});

test("lintFiles applies a child rule after a matching inherited override", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-rule-layers-"));
  try {
    writeFileSync(
      join(dir, "base.json"),
      configJson({ overrides: [{ files: "*.css", rules: { "missing-summary": "off" } }] }),
    );
    writeFileSync(
      join(dir, "cssdoc.json"),
      configJson({ extends: ["./base.json"], rules: { "missing-summary": "error" } }),
    );
    writeFileSync(join(dir, "a.css"), "/**\n * @component button\n */\n.button {}\n");
    const { violations } = lintFiles(["*.css"], dir)[0];

    expect(violations.find((violation) => violation.rule === "missing-summary")?.severity).toBe(
      "error",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("generic reference rules honor tag-scoped and file-override severities", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-membership-rules-"));
  const names = ["memberOf", "member", "restricted-member-outside-structure", "affects"];
  const css = `
/**
 * @component tabs
 * @member ghost-panel
 * @affects modifier(.-layout-stacked) -> ghost-cell#pseudo-element(::before) — Adds a label.
 */
.tabs {}
.tabs.-layout-stacked {}
/**
 * @component tab
 * @memberOf tabs {@restricted}
 */
.tab {}
/**
 * @component cell
 * @memberOf ghost-table
 */
.cell {}
`;
  try {
    mkdirSync(join(dir, "docs"));
    writeFileSync(
      join(dir, "cssdoc.json"),
      configJson({
        modifierConvention: "rscss",
        rules: { "restricted-member-outside-structure": "error" },
        ruleSeveritiesByTag: Object.fromEntries(
          names
            .filter((name) => name !== "restricted-member-outside-structure")
            .map((tag) => [tag, { "reference-not-found": "error" }]),
        ),
        overrides: [
          {
            files: "docs/*.css",
            rules: { "restricted-member-outside-structure": "off" },
            ruleSeveritiesByTag: Object.fromEntries(
              names
                .filter((name) => name !== "restricted-member-outside-structure")
                .map((tag) => [tag, { "reference-not-found": "off" }]),
            ),
          },
        ],
      }),
    );
    writeFileSync(join(dir, "a.css"), css);
    writeFileSync(
      join(dir, "docs", "a.css"),
      css.replaceAll("tabs", "other-tabs").replaceAll("tab\n", "other-tab\n"),
    );
    const results = lintFiles(["**/*.css"], dir);
    const global = results.find((result) => result.file === "a.css");
    const overridden = results.find((result) => toPosixPath(result.file) === "docs/a.css");
    for (const name of names) {
      const rule = name === "restricted-member-outside-structure" ? name : "reference-not-found";

      expect(
        global?.violations.some(
          (violation) =>
            violation.rule === rule &&
            (name === "restricted-member-outside-structure" || violation.tag === name) &&
            violation.severity === "error",
        ),
        `expected an error for ${name}; got ${JSON.stringify(global?.violations)}`,
      ).toBe(true);
      expect(
        overridden?.violations.some(
          (violation) =>
            violation.rule === rule &&
            (name === "restricted-member-outside-structure" || violation.tag === name),
        ),
      ).toBe(false);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test.each(["explicit", "discovery"])(
  "lintFiles uses the %s project scope for cross-file references",
  (mode) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-project-"));
    try {
      writeFileSync(
        join(dir, "cssdoc.json"),
        configJson(mode === "explicit" ? { sources: ["*.css"] } : {}),
      );
      writeFileSync(
        join(dir, "child.css"),
        "/**\n * @component child\n * @extends base\n * @memberOf base\n */\n.child {}",
      );
      writeFileSync(join(dir, "base.css"), "/** @component base */\n.base {}");
      const lintChild = () => lintFiles(["child.css"], dir)[0].violations;

      expect(lintChild().filter(({ rule }) => rule === "reference-not-found")).toEqual([]);

      writeFileSync(join(dir, "base.css"), "/** @component renamed */\n.renamed {}");

      expect(lintChild().filter(({ rule }) => rule === "reference-not-found")).not.toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test("lintFiles doesn't report missing cross-file references without a config", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-no-project-"));
  try {
    writeFileSync(
      join(dir, "child.css"),
      "/**\n * @component child\n * @extends base\n */\n.child {}",
    );

    expect(lintFiles(["child.css"], dir)[0].violations).not.toContainEqual(
      expect.objectContaining({ rule: "reference-not-found" }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles keeps each configuration's project references separate", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-project-scopes-"));
  try {
    for (const name of ["first", "second"]) {
      mkdirSync(join(dir, name));
      writeFileSync(join(dir, name, "cssdoc.json"), configJson({ sources: ["*.css"] }));
      writeFileSync(
        join(dir, name, "child.css"),
        `/** @component ${name}-child\n * @extends base\n */\n.${name}-child {}`,
      );
    }
    writeFileSync(join(dir, "first", "base.css"), "/** @component base */\n.base {}");
    const results = lintFiles(["**/child.css"], dir);

    expect(results[0].violations.map(({ rule }) => rule)).not.toContain("reference-not-found");
    expect(results[1].violations.map(({ rule }) => rule)).toContain("reference-not-found");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("discovery excludes generated and nested-project records from CLI scope", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-boundaries-"));
  try {
    mkdirSync(join(dir, "dist"));
    mkdirSync(join(dir, "nested"));
    writeFileSync(join(dir, "cssdoc.json"), configJson({}));
    writeFileSync(join(dir, "nested", "cssdoc.json"), configJson({}));
    writeFileSync(
      join(dir, "child.css"),
      "/**\n * @component child\n * @extends hidden\n */\n.child {}",
    );
    writeFileSync(join(dir, "dist", "hidden.css"), "/** @component hidden */\n.hidden {}");
    writeFileSync(join(dir, "nested", "hidden.css"), "/** @component hidden */\n.hidden {}");

    expect(lintFiles(["child.css"], dir)[0].violations).toContainEqual(
      expect.objectContaining({ rule: "reference-not-found" }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles passes configured rule options to authoring checks", () => {
  for (const allowInherit of [false, true]) {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-rule-options-"));
    try {
      writeFileSync(
        join(dir, "cssdoc.json"),
        configJson({ ruleOptions: { values: { allowInherit } } }),
      );
      writeFileSync(
        join(dir, "a.css"),
        "/**\n * @component card\n * @sealed\n */\n.card { margin: inherit; }",
      );

      expect(
        lintFiles(["*.css"], dir)[0].violations.some((v) => v.rule === "sealed-reset-value"),
      ).toBe(!allowInherit);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("lintFiles applies ruleOptions resets from inherited config", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-rule-option-reset-"));
  try {
    writeFileSync(
      join(dir, "base.json"),
      configJson({ ruleOptions: { values: { allowInherit: true } } }),
    );
    writeFileSync(
      join(dir, "cssdoc.json"),
      configJson({
        extends: ["./base.json"],
        ruleOptions: { values: { allowInherit: null } },
      }),
    );
    writeFileSync(
      join(dir, "a.css"),
      "/**\n * @component card\n * @sealed\n */\n.card { margin: inherit; }",
    );

    expect(
      lintFiles(["*.css"], dir)[0].violations.some(
        (violation) => violation.rule === "sealed-reset-value",
      ),
    ).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintFiles applies naming resets from inherited config", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-naming-reset-"));
  try {
    writeFileSync(join(dir, "base.json"), configJson({ naming: { component: "lowercase" } }));
    writeFileSync(
      join(dir, "cssdoc.json"),
      configJson({
        extends: ["./base.json"],
        naming: { component: null },
      }),
    );
    writeFileSync(join(dir, "a.css"), "/** @component MyButton */\n.MyButton {}");
    const [{ violations }] = lintFiles(["*.css"], dir);

    expect(violations.some((violation) => violation.rule === "component-name-case")).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("runLint exits 0 on a clean tree", () => {
  const { exitCode } = runLint({ globs: ["clean/*.css"], cwd: FIXTURES });

  expect(exitCode).toBe(0);
});

test("runLint applies maxWarnings to an explicitly enabled missing-summary warning", () => {
  const cwd = missingSummaryFixture();

  expect(runLint({ globs: ["*.css"], cwd }).exitCode).toBe(0);
  // ...but --max-warnings 0 turns any warning into a failure.
  expect(runLint({ globs: ["*.css"], cwd, maxWarnings: 0 }).exitCode).toBe(1);
});

test("--quiet drops warnings from the report and from the warning count", () => {
  const { output } = runLint({ globs: ["*.css"], cwd: missingSummaryFixture(), quiet: true });

  expect(output).toBe("");
});

test("--fix writes deterministic doc-comment scaffolds before reporting", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-fix-"));
  writeFileSync(
    join(dir, "cssdoc.jsonc"),
    configJson({
      modifierConvention: "rscss",
      rules: { "missing-summary": "warn" },
    }),
  );
  writeFileSync(
    join(dir, "a.css"),
    "/**\n * @component button\n */\n.button {}\n.button.-size-sm {}\n",
  );
  const result = runLint({ globs: ["*.css"], cwd: dir, fix: true, maxWarnings: 0 });
  const fixed = readFileSync(join(dir, "a.css"), "utf8");

  expect(fixed).toContain(" * @component button - TODO.\n");
  expect(fixed).toContain(" * @modifier -size-sm — TODO.\n");
  expect(result.output).toBe("");
  expect(result.exitCode).toBe(0);
});

test("--fix inserts record descriptions safely in single-line and multiline comments", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-summary-"));
  writeFileSync(join(dir, "cssdoc.jsonc"), configJson({ rules: { "missing-summary": "warn" } }));
  const css = "/** @component card */\n.card {}\n/**\n * @component button\n */\n.button {}\n";
  writeFileSync(join(dir, "a.css"), css);

  const result = runLint({ globs: ["*.css"], cwd: dir, fix: true, maxWarnings: 0 });

  expect(readFileSync(join(dir, "a.css"), "utf8")).toBe(
    "/** @component card - TODO. */\n.card {}\n/**\n * @component button - TODO.\n */\n.button {}\n",
  );
  expect(result.output).toBe("");
  expect(result.exitCode).toBe(0);
});

test("--fix leaves uncertain record headers unchanged and reports their missing descriptions", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-cli-summary-"));
  writeFileSync(join(dir, "cssdoc.jsonc"), configJson({ rules: { "missing-summary": "warn" } }));
  const css =
    "/** @component card {@private} */\n.card {}\n/** @component button - */\n.button {}\n";
  writeFileSync(join(dir, "a.css"), css);

  const result = runLint({ globs: ["*.css"], cwd: dir, fix: true, maxWarnings: 0 });

  expect(readFileSync(join(dir, "a.css"), "utf8")).toBe(css);
  expect(result.output).toContain("[missing-summary]");
  expect(result.exitCode).toBe(1);
});

test("formatResults: json includes the rule and file", () => {
  const results = lintFiles(["dirty/*.css"], FIXTURES);
  const json: unknown = JSON.parse(formatResults(results, "json"));
  if (!Array.isArray(json)) throw new TypeError("Expected JSON results to be an array");

  expect(json[0]).toHaveProperty("file", join("dirty", "a.css"));
});

test("formatResults: github emits an annotation per violation", () => {
  const cwd = missingSummaryFixture();
  const results = lintFiles(["*.css"], cwd);
  const output = formatResults(results, "github");

  expect(output).toContain("::warning file=a.css");
  expect(output).toContain("[missing-summary]");
});
