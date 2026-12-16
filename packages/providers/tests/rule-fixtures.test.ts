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
import { parseSync } from "oxc-parser";
import { afterAll, describe, expect, test } from "vite-plus/test";

import { CSSDOC_CONFIG_FILENAME, CssDocConfigFile } from "../../config/src/index.ts";
import {
  createEstreeInterpolationResolver,
  createEstreeJavaScriptScanner,
  createEstreeUndocumentedSelectorResolver,
} from "../../embedded-estree/src/index.ts";
import { scanClassUsages } from "../../embedded/src/class-usage.ts";
import {
  projectCssWithInterpolations,
  projectionParser,
  projectionRecordEnds,
  resolveInterpolationRanges,
} from "../../embedded/src/index.ts";
import {
  lintIndexedCssDocs,
  lintOptionsForFile,
  type LintOptions,
} from "../../lint-core/src/index.ts";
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
} from "../src/index.ts";

const root = mkdtempSync(join(tmpdir(), "cssdoc-rule-fixtures-"));

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

/** The parts of a fixture's `cssdoc.json` fragment the runner reads directly. */
interface RunnerConfig {
  /** Rule severities from the fixture's `cssdoc.json` fragment. */
  rules?: Record<string, unknown>;
}

/** Loads a fixture's `cssdoc.json` fragment the way the language server loads a project config. */
function loadConfig(config: Record<string, unknown>): CssDocConfigFile {
  const path = join(mkdtempSync(join(root, "config-")), CSSDOC_CONFIG_FILENAME);
  writeFileSync(path, JSON.stringify({ configVersion: 1, ...config }));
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

/** Runs a parser-backed JavaScript fixture through the authoring pipeline. */
function javascriptDiagnostics(
  source: string,
  options: LintOptions,
  severities: RuleSeverities,
): Diagnostic[] {
  const parsed = parseSync("fixture.js", source);
  if (parsed.errors.length > 0) {
    throw new Error(parsed.errors.map((error) => error.message).join("\n"));
  }
  const embedded = {
    host: "js" as const,
    scanJavaScript: createEstreeJavaScriptScanner(parsed.program, parsed.comments),
    resolveInterpolations: createEstreeInterpolationResolver(parsed.program),
  };
  const projection = projectCssWithInterpolations(source, embedded);
  const parse = projectionParser(source, embedded);
  const interpolations = resolveInterpolationRanges(source, projection, embedded);
  const index = createIndex(projection.css, {
    configuration: options.configuration,
    parse,
    interpolations,
    recordEndOffsets: projectionRecordEnds(projection),
  });
  const find = createEstreeUndocumentedSelectorResolver(parsed.program);
  return lintIndexedCssDocs(projection.css, {
    index,
    siblingIndex: index,
    severities,
    naming: resolveNaming(options.naming),
    parse,
    interpolations,
    undocumentedSelectorReferences: (entries) => find(source, projection, entries, embedded),
  });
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
  if (fixture.language === "javascript") {
    return javascriptDiagnostics(fixture.css, options, severities).filter(
      (diagnostic) => diagnostic.rule === rule,
    );
  }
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
      ...checkPropertyUsage(
        usages,
        index,
        { propertyNamespaces: options.ruleOptions?.propertyNamespaces },
        severities,
      ),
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

test("every catalog rule has fixtures to run", () => {
  const missing = ruleIds.filter((id) => {
    const { passes, fails } = RULE_DOCS[id].fixtures;
    return passes.length === 0 || fails.length === 0;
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
