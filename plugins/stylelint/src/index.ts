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

import { type CssDocConfigFile, createConfigLoader, resolveProvidersOrThrow } from "@cssdoc/config";
import type { ModifierConventionInput } from "@cssdoc/core";
import {
  type NamingRules,
  type RuleName,
  type RuleSeverity,
  type RuleSeveritiesByTag,
  lintCssDocs,
} from "@cssdoc/lint-core";
import stylelint, { type Rule } from "stylelint";

/** Retains Stylelint's typed plugin factory for the default export. */
const createPlugin: typeof stylelint.createPlugin = stylelint.createPlugin;
/** Retains Stylelint's typed utility surface for validation and reporting. */
const utils: typeof stylelint.utils = stylelint.utils;

/** Loads and caches valid configs per source folder. */
const loadConfig = createConfigLoader();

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
 * Secondary options: per-rule and tag-scoped severities plus parser conventions, e.g.
 * `{ ruleSeveritiesByTag: { modifier: { "undocumented-surface": "error" } } }`.
 */
interface SecondaryOptions {
  rules?: Partial<Record<RuleName, RuleSeverity | boolean>>;
  ruleSeveritiesByTag?: RuleSeveritiesByTag;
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
        ruleSeveritiesByTag: [
          (value) => value !== null && typeof value === "object" && !Array.isArray(value),
        ],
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
  const ruleSeveritiesByTag = mergeSecondaryTagSeverities(configFile, file, secondaryOptions);
  // Embedded syntaxes pass one extracted CSS root per block, so comments inside the block remain
  // available to the shared parser.
  return lintCssDocs(root.toString(), {
    configuration: configFile.toConfiguration(),
    rules: {
      ...(file ? configFile.ruleSeveritiesForFile(file) : configFile.ruleSeverities),
      ...secondaryOptions?.rules,
    },
    ruleSeveritiesByTag,
    ruleOptions: configFile.ruleOptions,
    membership: configFile.membership,
    modifierConvention:
      secondaryOptions?.modifierConvention ?? configFile.modifierConvention ?? undefined,
    naming: { ...configFile.naming, ...secondaryOptions?.naming },
    structureIgnore: secondaryOptions?.structureIgnore ?? configFile.structureIgnore,
    providerEntries: resolveProvidersOrThrow(configFile).entries,
  });
}

/** Reads tag severities from the Stylelint rule's optional secondary settings. */
function mergeSecondaryTagSeverities(
  config: CssDocConfigFile,
  file: string | undefined,
  secondaryOptions: SecondaryOptions | undefined,
): RuleSeveritiesByTag {
  return mergeTagSeverities(
    config.ruleSeveritiesByTagForFile(file, secondaryOptions?.rules),
    secondaryOptions?.ruleSeveritiesByTag,
  );
}

/** Merges inline Stylelint tag severities over the resolved cssdoc config. */
function mergeTagSeverities(
  base: RuleSeveritiesByTag,
  override?: RuleSeveritiesByTag,
): RuleSeveritiesByTag {
  const merged: Record<string, Record<string, RuleSeverity | undefined>> = {};
  for (const [tag, rules] of Object.entries(base)) merged[tag] = { ...rules };
  for (const [tag, rules] of Object.entries(override ?? {})) {
    merged[tag] = { ...merged[tag], ...rules };
  }
  return merged;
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
