/**
 * Runs every `@cssdoc/rules` fixture through the same pipeline the language server uses, so the
 * pass/fail examples on the lint reference page are proven true. Authoring fixtures go through the
 * lint-core composition (model rules, property assignments, `var()` usages, then directives); fixtures
 * with consumer markup also go through the language server's class-usage scan.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createIndex, cssValueSites, type ClassUsage, type CssDocIndex } from "@cssdoc/index";
import { afterAll, describe, expect, test } from "vite-plus/test";

import { CSSDOC_CONFIG_FILENAME, CssDocConfigFile } from "../../config/src/index.ts";
import { scanClassUsages } from "../../embedded/src/class-usage.ts";
import { lintOptionsForFile } from "../../lint-core/src/index.ts";
import { RULE_DOCS, type FailingRuleFixture, type RuleFixture } from "../../rules/src/docs.ts";
import { isRuleId, RULE_CATALOG, type RuleId } from "../../rules/src/index.ts";
import {
  applyDirectives,
  checkClassUsage,
  checkPropertyAssignments,
  checkPropertyUsage,
  lintModel,
  resolveNaming,
  resolveRuleSeverities,
  type Diagnostic,
  type RuleSeverities,
  type UsageOptions,
} from "../src/index.ts";

const root = mkdtempSync(join(tmpdir(), "cssdoc-rule-fixtures-"));

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

/** Fixture config keys the runner reads itself; no host exposes them through `cssdoc.json`. */
interface RunnerConfig {
  /** Consumer usage options for `var()` checks. */
  usage?: UsageOptions;
  /** Rule severities from the fixture's `cssdoc.json` fragment. */
  rules?: Record<string, unknown>;
}

/** Loads a fixture's `cssdoc.json` fragment the way the language server loads a project config. */
function loadConfig(config: Record<string, unknown>): CssDocConfigFile {
  const { usage: _usage, ...file } = config;
  const path = join(mkdtempSync(join(root, "config-")), CSSDOC_CONFIG_FILENAME);
  writeFileSync(path, JSON.stringify({ configVersion: 1, ...file }));
  const loaded = CssDocConfigFile.loadFile(path);
  if (loaded.messages.length > 0) {
    throw new Error(`Invalid fixture config: ${loaded.messages.join("; ")}`);
  }
  return loaded;
}

/** Mirrors the language server's class-usage candidates for a consumer document. */
function consumerUsages(source: string, index: CssDocIndex): ClassUsage[] {
  const usages: ClassUsage[] = [];
  for (const site of scanClassUsages(source)) {
    const tokens = site.tokens.map(({ token }) => token);
    const base = site.tokens.find(({ token }) => index.componentForClass(token))?.token;
    if (!base) continue;
    const context = { base, tokens, elementName: site.elementName };
    usages.push({ ...context, token: base });
    for (const member of site.tokens) {
      if (index.matcher.usageKind(member.token, base) === undefined) continue;
      usages.push({ ...context, token: member.token });
    }
  }
  return usages;
}

/** Runs one fixture and returns every diagnostic for the rule under test. */
function diagnosticsFor(rule: RuleId, fixture: RuleFixture): Diagnostic[] {
  const config: RunnerConfig & Record<string, unknown> = fixture.config ?? {};
  const options = lintOptionsForFile(loadConfig(config));
  const rules: Record<string, unknown> = { ...options.rules };
  if (RULE_CATALOG[rule].severity === "off" && config.rules?.[rule] === undefined) {
    rules[rule] = "warn";
  }
  const severities: RuleSeverities = resolveRuleSeverities(rules);
  const index = createIndex(fixture.css, {
    configuration: options.configuration,
    modifierConvention: options.modifierConvention,
  });
  const { assignments, usages } = cssValueSites(fixture.css);
  const authoring = applyDirectives(
    [
      ...lintModel(
        index,
        severities,
        resolveNaming(options.naming),
        options.structureIgnore,
        index,
        {
          ...options.ruleOptions,
          ...(options.membership ? { membership: options.membership } : {}),
        },
        options.ruleSeveritiesByTag,
      ),
      ...checkPropertyAssignments(assignments, index, severities),
      ...checkPropertyUsage(usages, index, config.usage ?? {}, severities),
    ],
    fixture.css,
    severities["cssdoc-directive"],
    options.configuration,
  );
  const usage = fixture.consumer
    ? checkClassUsage(consumerUsages(fixture.consumer.source, index), index, severities)
    : [];
  return [...authoring, ...usage].filter((diagnostic) => diagnostic.rule === rule);
}

/** Renders diagnostics compactly for assertion messages. */
function summary(diagnostics: readonly Diagnostic[]): string[] {
  return diagnostics.map(({ tag, message }) => `${tag ?? "-"}: ${message}`);
}

const ruleIds = Object.keys(RULE_CATALOG).filter((id) => isRuleId(id));

// The index only builds a modifier alias that has a canonical target, so no stylesheet can make
// this defensive check fire. It keeps a passing example and no failing one.
const NO_FAILING_EXAMPLE = new Set<string>(["alias-requires-canonical"]);

test("every catalog rule has fixtures to run", () => {
  const missing = ruleIds.filter((id) => {
    const { passes, fails } = RULE_DOCS[id].fixtures;
    return passes.length === 0 || (fails.length === 0 && !NO_FAILING_EXAMPLE.has(id));
  });
  expect(missing).toEqual([]);
});

const failing = ruleIds.flatMap((rule) =>
  RULE_DOCS[rule].fixtures.fails.map((fixture, at) => [rule, at, fixture] as const),
);
const passing = ruleIds.flatMap((rule) =>
  RULE_DOCS[rule].fixtures.passes.map((fixture, at) => [rule, at, fixture] as const),
);

/** The fixture's diagnostics for its rule, narrowed to the expected tag when it names one. */
function reportedFor(rule: RuleId, fixture: FailingRuleFixture): string[] {
  const tag = fixture.expect?.tag;
  return summary(
    diagnosticsFor(rule, fixture).filter(
      (diagnostic) => tag === undefined || diagnostic.tag === tag,
    ),
  );
}

describe("fail fixtures report their rule", () => {
  test.each(failing.filter((entry) => entry[2].expect?.count === undefined))(
    "%s #%i",
    (rule, _, fixture) => {
      expect(reportedFor(rule, fixture)).not.toEqual([]);
    },
  );

  test.each(
    failing.flatMap(([rule, at, fixture]) =>
      fixture.expect?.count === undefined
        ? []
        : [[rule, at, fixture, fixture.expect.count] as const],
    ),
  )("%s #%i reports exactly its expected count", (rule, _, fixture, count) => {
    expect(reportedFor(rule, fixture)).toHaveLength(count);
  });
});

describe("pass fixtures don't report their rule", () => {
  test.each(passing)("%s #%i", (rule, _, fixture) => {
    expect(summary(diagnosticsFor(rule, fixture))).toEqual([]);
  });
});
