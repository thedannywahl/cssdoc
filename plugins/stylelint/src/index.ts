/**
 * `@cssdoc/stylelint-plugin` — a Stylelint plugin exposing `cssdoc/valid-doc-comments`, which runs the
 * shared `@cssdoc/lint-core` rules over the stylesheet and reports each violation. Add the plugin and
 * enable the rule:
 *
 * @example
 * ```js
 * // stylelint.config.js
 * export default {
 *   plugins: ["@cssdoc/stylelint-plugin"],
 *   rules: { "cssdoc/valid-doc-comments": true },
 * };
 * ```
 *
 * @module \@cssdoc/stylelint-plugin
 */
import { dirname } from "node:path";

import { CssDocConfigFile, resolveProviders } from "@cssdoc/config";
import type { ModifierConventionInput } from "@cssdoc/core";
import { type NamingRules, type RuleName, type RuleSeverity, lintCssDocs } from "@cssdoc/lint-core";
import stylelint, { type Rule } from "stylelint";

/** Retains Stylelint's typed plugin factory for the default export. */
const createPlugin: typeof stylelint.createPlugin = stylelint.createPlugin;
/** Retains Stylelint's typed utility surface for validation and reporting. */
const utils: typeof stylelint.utils = stylelint.utils;

/** Cache loaded `cssdoc.json` per start folder — the same file is reused across every linted stylesheet. */
const configCache = new Map<string, CssDocConfigFile>();
/** Loads and caches the nearest cssdoc configuration for each lint folder. */
const loadConfig = (folder: string): CssDocConfigFile => {
  let cached = configCache.get(folder);
  if (!cached) {
    cached = CssDocConfigFile.loadForFolder(folder);
    configCache.set(folder, cached);
  }
  return cached;
};

/** The rule name; enable it as `"cssdoc/valid-doc-comments": true` (optionally with rule toggles). */
export const ruleName = "cssdoc/valid-doc-comments";

/** Stylelint message formatter for rule violations. */
export const messages: Record<string, (message: string) => string> = utils.ruleMessages(ruleName, {
  violation: (message: string) => message,
});

/** Documentation metadata attached to the Stylelint rule. */
export const meta = {
  /** URL for the rule's documentation. */
  url: "https://cssdoc.dev",
};

/**
 * Secondary options: per-rule severity (`off`/`warn`/`error`, or a boolean) and the modifier
 * convention, e.g. `{ rules: { "missing-summary": "off" }, modifierConvention: "rscss" }`.
 */
interface SecondaryOptions {
  rules?: Partial<Record<RuleName, RuleSeverity | boolean>>;
  modifierConvention?: ModifierConventionInput;
  naming?: NamingRules;
  structureIgnore?: string[];
}

/** The callback returned by Stylelint's rule factory. */
type RuleVisitor = ReturnType<Rule<boolean, SecondaryOptions>>;
/** The PostCSS root passed to a Stylelint rule callback. */
type RuleRoot = Parameters<RuleVisitor>[0];
/** The Stylelint result passed to a rule callback. */
type RuleResult = Parameters<RuleVisitor>[1];

/** Validates primary and secondary rule options through Stylelint's API. */
function validateRuleOptions(
  primary: boolean,
  secondaryOptions: SecondaryOptions | undefined,
  result: RuleResult,
): boolean {
  return utils.validateOptions(
    result,
    ruleName,
    { actual: primary, possible: [true, false] },
    {
      actual: secondaryOptions,
      possible: {
        rules: [(value) => typeof value === "object"],
        modifierConvention: [(value) => typeof value === "string" || typeof value === "object"],
        naming: [(value) => typeof value === "object"],
        // stylelint validates array options per element, so this must test the item type, not array-ness.
        structureIgnore: [(value) => typeof value === "string"],
      },
      optional: true,
    },
  );
}

/** Runs the shared cssdoc diagnostics for the stylesheet root. */
function violationsFor(root: RuleRoot, secondaryOptions: SecondaryOptions | undefined) {
  const file = root.source?.input?.file;
  const configFile = loadConfig(file ? dirname(file) : process.cwd());
  // Embedded syntaxes pass one extracted CSS root per block, so comments inside the block remain
  // available to the shared parser.
  return lintCssDocs(root.toString(), {
    configuration: configFile.toConfiguration(),
    rules: {
      ...(file ? configFile.ruleSeveritiesForFile(file) : configFile.ruleSeverities),
      ...secondaryOptions?.rules,
    },
    ruleOptions: configFile.ruleOptions,
    modifierConvention: secondaryOptions?.modifierConvention ?? configFile.modifierConvention,
    naming: { ...configFile.naming, ...secondaryOptions?.naming },
    structureIgnore: secondaryOptions?.structureIgnore ?? configFile.structureIgnore,
    providerEntries: resolveProviders(configFile).entries,
  });
}

/** Reports shared cssdoc diagnostics with their source spans. */
function reportViolations(
  root: RuleRoot,
  result: RuleResult,
  violations: ReturnType<typeof lintCssDocs>,
): void {
  for (const violation of violations) {
    // A full span narrows the reported range to the offending rule/tag; without one, stylelint falls
    // back to the whole `root` node's range (the entire file).
    const range = violation.span
      ? { start: violation.span.start, end: violation.span.end }
      : undefined;
    utils.report({
      result,
      ruleName,
      severity: violation.severity,
      message: messages.violation(
        `[${violation.rule}] (line ${violation.line}) ${violation.message}`,
      ),
      node: root,
      ...range,
    });
  }
}

/** Runs the shared cssdoc lint rules and reports violations through Stylelint. */
const rule: Rule<boolean, SecondaryOptions> = (primary, secondaryOptions) => (root, result) => {
  if (!validateRuleOptions(primary, secondaryOptions, result) || !primary) return;
  reportViolations(root, result, violationsFor(root, secondaryOptions));
};

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

/** A ready-to-spread config that enables the rule. */
export const configs: {
  /** Enable the cssdoc rule using its default options. */
  readonly recommended: {
    /** Plugin modules Stylelint loads. */
    readonly plugins: readonly string[];
    /** Rules enabled by this configuration. */
    readonly rules: Partial<Record<string, boolean>>;
  };
} = {
  recommended: {
    plugins: ["@cssdoc/stylelint-plugin"],
    rules: { [ruleName]: true },
  },
};

/** Stylelint plugin registration for the cssdoc rule. */
const plugin: ReturnType<typeof createPlugin> = createPlugin(ruleName, rule);

export default plugin;
