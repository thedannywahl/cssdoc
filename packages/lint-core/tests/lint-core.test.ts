import { CssDocConfiguration, RULE_CATALOG, parseCssDocs } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test } from "vite-plus/test";

import {
  RULE_NAMES,
  type LintOptions,
  type Violation,
  lintCssDocs as lintRaw,
  mergeTagSeverities,
} from "../src/index.ts";

// The fixtures below use the rscss convention; the parser now defaults to BEM.
const lintCssDocs = (css: string, opts: LintOptions = {}): Violation[] =>
  lintRaw(css, { modifierConvention: "rscss", ...opts });

const lintWithMissingSummary = (css: string): Violation[] =>
  lintCssDocs(css, { rules: { "missing-summary": "warn" } });

const byRule = (violations: Violation[], rule: string): Violation[] =>
  violations.filter((v) => v.rule === rule);

test("ruleOptions.structureIgnore applies to the lint API, with explicit host options taking precedence", () => {
  const css = `/** @component card
 * @structure
 * .card { .external {} }
 */
.card {}`;
  const options: LintOptions = { ruleOptions: { structureIgnore: ["external"] } };

  expect(byRule(lintCssDocs(css, options), "structure-unknown-selector")).toHaveLength(0);
  expect(
    byRule(lintCssDocs(css, { ...options, structureIgnore: [] }), "structure-unknown-selector"),
  ).toHaveLength(1);
});

const CSS = `
/**
 * @component button
 * @modifier -color-secondary — A lower-emphasis action.
 * @part .ghost — A part no selector defines.
 * @modifier -variant-old {@deprecated}
 */
.button { color: red; }
.button.-color-secondary { color: blue; }
.button.-size-sm { font-size: small; }
.button.-variant-old { color: gray; }
`;

test("host tag severities resolve aliases before overriding configuration", () => {
  const configuration = new CssDocConfiguration();

  expect(
    mergeTagSeverities(
      configuration,
      { component: { "empty-prose": "error", "required-tag": "warn" } },
      { "@name": { "empty-prose": "off" } },
    ),
  ).toEqual({ component: { "empty-prose": "off", "required-tag": "warn" } });
  expect(() => mergeTagSeverities(configuration, {}, { unknown: {} })).toThrow(
    /Unknown block tag/u,
  );
  expect(() => mergeTagSeverities(configuration, {}, { component: {}, "@name": {} })).toThrow(
    /Duplicate tag/u,
  );
  expect(() => mergeTagSeverities(configuration, {}, { "@name": { typo: "warn" } })).toThrow(
    /Unknown rule "typo" in ruleSeveritiesByTag\.@name/u,
  );
  expect(() => mergeTagSeverities(configuration, {}, { link: { "empty-prose": "off" } })).toThrow(
    /Unknown block tag/u,
  );
  expect(() =>
    mergeTagSeverities(configuration, {}, { part: { "conflicting-token-description": "off" } }),
  ).toThrow(/doesn't report for "@part"/u);
  expect(() =>
    mergeTagSeverities(configuration, {}, { part: { "missing-summary": "off" } }),
  ).toThrow(/doesn't support tag-scoped severities/u);
});

test.each([
  "@category controls",
  "@noextend",
  "@animation fade",
  "@responsive screen",
  "@cssproperty --size",
  "@tokens --size",
  "@visibility internal",
  "@defaultValue 4px",
  "@privateRemarks - Internal detail.",
])("the removed synonym %s is diagnosed instead of changing the record", (legacy) => {
  const css = `/** @component card\n * ${legacy}\n */\n.card {}`;

  expect(parseCssDocs(css)[0]).toMatchObject({ group: undefined, decorators: [] });
  expect(byRule(lintCssDocs(css), "unknown-block-tag")).toHaveLength(1);
});

test("unknown rule overrides are reported rather than silently ignored", () => {
  const options = { rules: { typo: "warn", "missing-summary": "warn" } } as const;

  expect(() => lintCssDocs("/** @component card */ .card {}", options)).toThrow(
    /Unknown rule "typo" in rules/u,
  );
});

test("author rules and provider defaults follow the shared catalog", () => {
  expect(RULE_NAMES).toEqual(
    Object.entries(RULE_CATALOG)
      .filter(([, rule]) => rule.applicability !== "usage")
      .map(([name]) => name),
  );
  expect(DEFAULT_RULE_SEVERITIES).toEqual(
    Object.fromEntries(Object.entries(RULE_CATALOG).map(([name, rule]) => [name, rule.severity])),
  );
  expect(RULE_NAMES).not.toContain("unknown-modifier");
  expect(DEFAULT_RULE_SEVERITIES["duplicate-record-id"]).toBe("error");
  expect(DEFAULT_RULE_SEVERITIES["unknown-custom-property"]).toBe("off");
});

test("missing-summary is off by default and can be enabled", () => {
  expect(byRule(lintCssDocs(CSS), "missing-summary")).toHaveLength(0);

  const v = byRule(lintWithMissingSummary(CSS), "missing-summary");

  expect(v).toHaveLength(1);
  expect(v[0].record).toBe("button");
  expect(v[0].fix?.edits[0]?.text).toBe(" - TODO.");
});

test("tag-scoped severity overrides apply through the author lint API", () => {
  const css = `/**
 * @component button - Button.
 * @remarks usage Missing divider.
 * @deprecated Legacy text without a divider.
 */
.button {}`;
  const violations = lintCssDocs(css, {
    rules: { "missing-prose-divider": "error" },
    ruleSeveritiesByTag: { remarks: { "missing-prose-divider": "off" } },
  });

  expect(byRule(violations, "missing-prose-divider")).toMatchObject([
    {
      rule: "missing-prose-divider",
      message: 'Prose on "@deprecated" must be preceded by "-" or "—".',
      severity: "error",
    },
  ]);
});

test("passes project reference completeness to inheritance diagnostics", () => {
  const css = `/** @component child
 * @extends source("base.css")::component:base
 */
.child {}`;
  const child = createIndex(css);
  const base = createIndex("/** @component base */ .base {}");
  const sources = [
    { index: child, sourceKey: "child.css" },
    { index: base, sourceKey: "base.css" },
  ];
  for (const complete of [true, false]) {
    const diagnostics = lintCssDocs(css, { referenceLookup: { workspace: { complete, sources } } });

    expect(diagnostics.filter((diagnostic) => diagnostic.tag === "extends")).toEqual([]);
  }
});

test("replaces the keyed project source with live membership claims", () => {
  const css = `/** @component tabs
 * @member tab {@restricted}
 */ .tabs {}
/** @component tab
 * @memberOf tabs
 */ .tab {}`;
  const stale = createIndex("/** @component stale */ .stale {}");
  const referenceLookup = {
    workspace: { complete: true, sources: [{ index: stale, sourceKey: "live.css" }] },
  };
  const diagnostics = lintCssDocs(css, { referenceLookup, currentSourceKey: "live.css" });

  expect(byRule(diagnostics, "restriction-mismatch")).toHaveLength(1);
  expect(byRule(diagnostics, "restricted-member-outside-structure")).toHaveLength(1);
  expect(() => lintCssDocs(css, { referenceLookup, currentSourceKey: "missing.css" })).toThrow(
    /exactly one/u,
  );
});

test("directives: disable, disable-next-line, and expect-error suppress and verify", () => {
  const missing = "/**\n * @component chip\n */\n.chip { color: red; }"; // no summary → missing-summary

  expect(byRule(lintWithMissingSummary(missing), "missing-summary")).toHaveLength(1); // baseline

  // Whole-file block disable.
  expect(
    byRule(lintWithMissingSummary(`/* cssdoc-disable */\n${missing}`), "missing-summary"),
  ).toHaveLength(0);

  // disable-next-line on the line above the doc comment (where missing-summary anchors).
  const nextLine = `/* cssdoc-disable-next-line missing-summary */\n${missing}`;

  expect(byRule(lintWithMissingSummary(nextLine), "missing-summary")).toHaveLength(0);

  // A matched expect-error is silent; an unmatched one raises cssdoc-directive.
  const met = `/* cssdoc-expect-error missing-summary */\n${missing}`;

  expect(byRule(lintWithMissingSummary(met), "missing-summary")).toHaveLength(0);
  expect(byRule(lintWithMissingSummary(met), "cssdoc-directive")).toHaveLength(0);

  const unmet = "/* cssdoc-expect-error */\n.plain { color: red; }";

  expect(byRule(lintWithMissingSummary(unmet), "cssdoc-directive")).toHaveLength(1);
});

test("tag-scoped directives suppress only the matching authored diagnostic", () => {
  const css = `/** @component card */
.card {}
/* cssdoc-disable-next-line undocumented-surface(modifier) */
.card--busy, .card__part {}`;
  const violations = lintRaw(css);

  expect(byRule(violations, "cssdoc-directive")).toEqual([]);
  expect(byRule(violations, "undocumented-surface").map(({ tag }) => tag)).toEqual(["part"]);
});

test("directives: a ` - <reason>` suffix is ignored for rule scoping", () => {
  const missing = "/**\n * @component chip\n */\n.chip { color: red; }";
  // The reason after ` - ` must not be treated as extra rule names — the named rule still suppresses.
  const withReason = `/* cssdoc-disable-next-line missing-summary - generated, documented upstream */\n${missing}`;

  expect(byRule(lintWithMissingSummary(withReason), "missing-summary")).toHaveLength(0);

  // A reason on an all-rules disable (no rule list) still disables everything.
  const allWithReason = `/* cssdoc-disable - vendor file */\n${missing}`;

  expect(byRule(lintWithMissingSummary(allWithReason), "missing-summary")).toHaveLength(0);

  // The reason doesn't accidentally scope to an unrelated rule: disabling a *different* rule with a
  // reason leaves missing-summary reported.
  const otherRule = `/* cssdoc-disable-next-line unknown-modifier - unrelated */\n${missing}`;

  expect(byRule(lintWithMissingSummary(otherRule), "missing-summary")).toHaveLength(1);
});

test("unused expect-error honors directive severity and rule-scoped suppression", () => {
  const unused = "/* cssdoc-expect-error missing-summary */\n.plain {}";
  for (const [setting, severity] of [
    ["warn", "warning"],
    ["error", "error"],
  ] as const) {
    const diagnostics = byRule(
      lintCssDocs(unused, { rules: { "cssdoc-directive": setting } }),
      "cssdoc-directive",
    );

    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0].severity).toBe(severity);
  }

  expect(
    byRule(lintCssDocs(unused, { rules: { "cssdoc-directive": "off" } }), "cssdoc-directive"),
  ).toHaveLength(0);
  expect(
    byRule(lintCssDocs(`/* cssdoc-disable cssdoc-directive */\n${unused}`), "cssdoc-directive"),
  ).toHaveLength(0);
  expect(
    byRule(
      lintCssDocs(`/* cssdoc-disable-next-line cssdoc-directive */\n${unused}`),
      "cssdoc-directive",
    ),
  ).toHaveLength(0);
  expect(
    byRule(
      lintCssDocs(
        `/* cssdoc-disable cssdoc-directive */\n${unused}\n/* cssdoc-enable cssdoc-directive */\n${unused}`,
      ),
      "cssdoc-directive",
    ),
  ).toHaveLength(1);
  expect(
    byRule(
      lintCssDocs(`/* cssdoc-expect-error cssdoc-directive */\n${unused}`),
      "cssdoc-directive",
    ),
  ).toHaveLength(0);
});

test("unknown directive rules report without suppressing unrelated authoring diagnostics", () => {
  const source = `/* cssdoc-disable-next-line missing-summary, typo */
/** @component card */
.card.-undocumented {}`;
  const diagnostics = lintCssDocs(source, {
    rules: { "missing-summary": "warn", "cssdoc-directive": "error" },
  });

  expect(byRule(diagnostics, "missing-summary")).toEqual([]);
  expect(byRule(diagnostics, "undocumented-surface")).toHaveLength(1);
  expect(byRule(diagnostics, "cssdoc-directive")).toMatchObject([
    { severity: "error", line: 1, message: 'Unknown cssdoc rule "typo" in directive.' },
  ]);
});

test("rule options control sealed value diagnostics", () => {
  const css = "/**\n * @component card\n * @sealed\n */\n.card { margin: inherit; }";

  expect(byRule(lintCssDocs(css), "sealed-reset-value")).toHaveLength(1);
  expect(
    byRule(
      lintCssDocs(css, { ruleOptions: { values: { allowInherit: true } } }),
      "sealed-reset-value",
    ),
  ).toHaveLength(0);
});

test("flags an AST modifier without a @modifier description", () => {
  const v = byRule(lintCssDocs(CSS), "undocumented-surface");

  // -size-sm has no description; -color-secondary is documented; -variant-old is deprecated.
  expect(v.map((x) => x.message)).toEqual([expect.stringContaining("-size-sm")]);
  expect(v[0].fix?.edits[0]?.text).toBe(" * @modifier -size-sm — TODO.\n");
});

test("flags a deprecated modifier that lacks a canonical replacement or note", () => {
  const v = byRule(lintCssDocs(CSS), "deprecated-requires-canonical");

  expect(v).toHaveLength(1);
  expect(v[0].message).toContain("-variant-old");
});

test("flags an undocumented part", () => {
  // .ghost is documented but its description is present; add an AST part with none.
  const css = `
/**
 * @component menu - A menu.
 */
.menu { min-width: 10rem; }
@scope (.menu) {
  :scope > .item { padding: 0.5rem; }
}
`;
  const v = byRule(lintCssDocs(css), "undocumented-surface");

  expect(v.map((x) => x.message)).toEqual([expect.stringContaining(".item")]);
  expect(v[0].fix?.edits[0]?.text).toBe(" * @part .item — TODO.\n");
});

test("fix metadata is omitted for non-scaffold rules", () => {
  const v = byRule(lintCssDocs(CSS), "surface-not-found");

  expect(v).toHaveLength(1);
  expect(v[0].fix).toBeUndefined();
});

test("undocumented-surface: authored chain @part suppresses the warning for its terminal compound", () => {
  const css = [
    "/**",
    " * @component menu - A menu.",
    ' * @part [class$="-group"] > .item {@as item-label} — The item label.',
    " */",
    ".menu {}",
    "@scope (.menu) {",
    '  [class$="-group"] > .item { padding: 0.5rem; }',
    "}",
  ].join("\n");

  // .item is the final compound; the authored @part chain covers it — no undocumented-surface.
  expect(byRule(lintCssDocs(css), "undocumented-surface")).toHaveLength(0);
});

test("flags documentation that has drifted from the CSS (surface-not-found)", () => {
  const v = byRule(lintCssDocs(CSS), "surface-not-found");

  // .ghost is documented via @part but no selector defines it.
  expect(v.map((x) => x.message)).toEqual([expect.stringContaining(".ghost")]);
  expect(v[0].line).toBeGreaterThan(0);
});

test("surface-not-found: a deprecated alias still requires a selector", () => {
  const css = [
    "/**",
    " * @component alert - An alert.",
    " * @modifier -without-shadow — No shadow.",
    " * @modifier -has-shadow-false {@deprecated} {@replacement -without-shadow}",
    " */",
    ".alert { color: red; }",
    ".alert.-without-shadow { box-shadow: none; }",
  ].join("\n");

  expect(byRule(lintCssDocs(css), "surface-not-found")).toHaveLength(1);
});

test("surface-not-found: a `*` wildcard modifier is satisfied by an attribute-family selector", () => {
  const withFamily = [
    "/**",
    " * @component alert - An alert.",
    " * @modifier -icon-* — Swap the status glyph.",
    " */",
    ".alert { color: red; }",
    '.alert[class*="-icon-"] { background: var(--glyph); }',
  ].join("\n");

  expect(byRule(lintCssDocs(withFamily), "surface-not-found")).toHaveLength(0);
  expect(byRule(lintCssDocs(withFamily), "invalid-surface-subject")).toHaveLength(0);

  // A literal instance of the family also satisfies the wildcard.
  const withInstance = [
    "/**",
    " * @component alert",
    " * @modifier -icon-* — Swap the status glyph.",
    " */",
    ".alert { color: red; }",
    ".alert.-icon-arrow { background: var(--glyph); }",
  ].join("\n");

  expect(byRule(lintCssDocs(withInstance), "surface-not-found")).toHaveLength(0);
  expect(byRule(lintCssDocs(withInstance), "invalid-surface-subject")).toHaveLength(0);

  // Nothing defines the family → still warns (genuine drift).
  const withoutFamily = [
    "/**",
    " * @component alert",
    " * @modifier -icon-* — Swap the status glyph.",
    " */",
    ".alert { color: red; }",
  ].join("\n");

  expect(byRule(lintCssDocs(withoutFamily), "surface-not-found")).toHaveLength(1);
});

test("surface-not-found: class attribute selectors define a modifier per their operator", () => {
  const doc = (rule: string) =>
    [
      "/**",
      " * @component alert",
      " * @modifier -foo — A modifier.",
      " */",
      ".alert { color: red; }",
      rule,
    ].join("\n");

  // *= (contains), $= (suffix), ~= (exact word) all define the chained `-foo` modifier.
  expect(byRule(lintCssDocs(doc('.alert[class*="-foo"] {}')), "surface-not-found")).toHaveLength(0);
  expect(byRule(lintCssDocs(doc('.alert[class$="-foo"] {}')), "surface-not-found")).toHaveLength(0);
  expect(byRule(lintCssDocs(doc('.alert[class~="-foo"] {}')), "surface-not-found")).toHaveLength(0);
  // ^= anchors to the start of the class attribute (the base), so it does NOT define `-foo`.
  expect(
    byRule(lintCssDocs(doc('.alert[class^="-prop-foo"] {}')), "surface-not-found"),
  ).toHaveLength(1);
});

test("surface-not-found: attribute-selector @part is matched without a spurious dot prefix", () => {
  const css = [
    "/**",
    " * @component pendo-alert - An alert.",
    ' * @part [data-layout="lightboxBlank"] — Outer container.',
    " */",
    '[data-layout="lightboxBlank"] { color: red; }',
  ].join("\n");

  expect(
    byRule(lintCssDocs(css, { modifierConvention: "bare" }), "surface-not-found"),
  ).toHaveLength(0);
});

test("surface-not-found: @part defined only in nested CSS rule is not a false positive", () => {
  const css = [
    "/**",
    " * @component card - A card.",
    " * @part .item — A card item.",
    " */",
    ".card { color: red; }",
    ".card { .item { padding: 1rem; } }",
  ].join("\n");

  expect(byRule(lintCssDocs(css), "surface-not-found")).toHaveLength(0);
});

test("surface-not-found: an @affects modifier must be defined in the source record", () => {
  const css = [
    "/**",
    " * @component table - A data table.",
    " * @affects modifier(.-hover) -> table-row — Highlights rows on hover.",
    " */",
    ".table {}",
    "/**",
    " * @component table-row - A table row.",
    " */",
    ".table-row.-hover { background: var(--highlight); }",
  ].join("\n");

  expect(
    byRule(lintCssDocs(css, { modifierConvention: "rscss" }), "surface-not-found"),
  ).toHaveLength(1);
});

test("surface-not-found: an @affects modifier still warns when no record defines it", () => {
  const css = [
    "/**",
    " * @component table - A data table.",
    " * @affects modifier(.-hover) -> table-row — Highlights rows on hover.",
    " */",
    ".table {}",
    "/**",
    " * @component table-row - A table row.",
    " */",
    ".table-row {}",
  ].join("\n");

  expect(
    byRule(lintCssDocs(css, { modifierConvention: "rscss" }), "surface-not-found"),
  ).toHaveLength(1);
});

test("rules can be disabled", () => {
  const v = lintCssDocs(CSS, { rules: { "missing-summary": "off" } });

  expect(byRule(v, "missing-summary")).toHaveLength(0);
});

test("naming: component-name-case flags a component that violates the configured case", () => {
  const lower = `/**\n * @component card - A surface.\n */\n.card { color: red; }`;
  const pascal = `/**\n * @component Card - A surface.\n */\n.Card { color: red; }`;

  // PascalCase (SUIT): the lowercase `.card` is flagged; `.Card` is fine.
  expect(
    byRule(lintCssDocs(lower, { naming: { component: "pascalCase" } }), "component-name-case"),
  ).toHaveLength(1);
  expect(
    byRule(lintCssDocs(pascal, { naming: { component: "pascalCase" } }), "component-name-case"),
  ).toHaveLength(0);
  // Off by default (no naming configured).
  expect(byRule(lintCssDocs(lower), "component-name-case")).toHaveLength(0);
});

test("naming: a custom regex is honored for the name case", () => {
  const css = `/**\n * @component widget - A thing.\n */\n.widget { color: red; }`;
  // Require a `c-` prefix; `.widget` doesn't match.
  const v = byRule(lintCssDocs(css, { naming: { component: "^c-" } }), "component-name-case");

  expect(v).toHaveLength(1);
});

test("providerEntries let a consumer @structure compose an upstream component without a false flag", () => {
  const providerEntries = parseCssDocs("/**\n * @component widget - A widget.\n */\n.widget {}", {
    modifierConvention: "rscss",
  });
  const consumer = [
    "/**",
    " * @component panel - A panel.",
    " * @structure",
    " * .panel { .widget {} }",
    " */",
    ".panel {}",
  ].join("\n");
  const rules = (opts: LintOptions) => lintCssDocs(consumer, opts).map((v) => v.rule);

  // Without the provider, the composed `.widget` is an unknown structure selector...
  expect(rules({})).toContain("structure-unknown-selector");
  // ...with it, the upstream component is recognized as a sibling.
  expect(rules({ providerEntries })).not.toContain("structure-unknown-selector");
});
