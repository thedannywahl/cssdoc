import { RULE_CATALOG, type RuleCategoryId, type RuleId, type RuleSeverity } from "@cssdoc/rules";
import { RULE_CATEGORIES, RULE_DOCS, type RuleFixture } from "@cssdoc/rules/docs";
import { MarkdownExit } from "markdown-exit";
import { createMarkdownRenderer } from "vitepress";

/** A diagnostic and its default severity, listed on the lint reference page. */
interface LintRuleReferenceRow {
  name: RuleId;
  severity: RuleSeverity;
  descriptionHtml: string;
  /** Highlighted passing and failing examples. */
  examplesHtml: string;
}

/** Rules that check the same part of a stylesheet or its usage. */
interface LintRuleReferenceGroup {
  id: RuleCategoryId;
  title: string;
  description: string;
  rules: LintRuleReferenceRow[];
}

/** Data supplied to the reference page by VitePress. */
export declare const data: LintRuleReferenceGroup[];

/** Renders code with a fence longer than any backtick run in its contents. */
function codeFence(language: string, source: string): string {
  const fence = "`".repeat(
    Math.max(3, ...Array.from(source.matchAll(/`+/gu), ([run]) => run.length + 1)),
  );
  return `${fence}${language}\n${source.trim()}\n${fence}`;
}

/** The fixture's `cssdoc.json` override. `usage` holds runner-only host options, not config. */
function configOverride(fixture: RuleFixture): Record<string, unknown> | undefined {
  if (!fixture.config) return undefined;
  const { usage: _usage, ...config } = fixture.config;
  return Object.keys(config).length > 0 ? config : undefined;
}

/** Markdown for one fixture: its stylesheet, then any consumer markup and config override. */
function fixtureMarkdown(heading: string, fixture: RuleFixture): string {
  const config = configOverride(fixture);
  return [
    `**${heading}**`,
    codeFence("css", fixture.css),
    ...(fixture.consumer ? [codeFence(fixture.consumer.language, fixture.consumer.source)] : []),
    ...(config ? [codeFence("json", JSON.stringify(config, null, 2))] : []),
    ...(fixture.note ? [fixture.note] : []),
  ].join("\n\n");
}

/** Markdown for a rule's examples, passes first. */
function examplesMarkdown(name: RuleId): string {
  const { passes, fails } = RULE_DOCS[name].fixtures;
  return [
    ...passes.map((fixture) => fixtureMarkdown("Passes", fixture)),
    ...fails.map((fixture) => fixtureMarkdown(`Fails: ${fixture.reason}`, fixture)),
  ].join("\n\n");
}

/** Group the rules for the reference page. */
const loader = {
  watch: "../../../packages/rules/src/**/*.ts",
  async load(): Promise<LintRuleReferenceGroup[]> {
    const inline = new MarkdownExit({ html: false });
    const blocks = await createMarkdownRenderer(process.cwd());
    const rules = Object.keys(RULE_CATALOG)
      .filter((name): name is RuleId => Object.hasOwn(RULE_CATALOG, name))
      .sort();
    const rows = new Map<RuleId, LintRuleReferenceRow>(
      await Promise.all(
        rules.map(
          async (name) =>
            [
              name,
              {
                name,
                severity: RULE_CATALOG[name].severity,
                descriptionHtml: inline.renderInline(RULE_DOCS[name].description),
                examplesHtml: await blocks.renderAsync(examplesMarkdown(name)),
              },
            ] as const,
        ),
      ),
    );
    return RULE_CATEGORIES.map(({ id, title, description }) => ({
      id,
      title,
      description,
      rules: rules
        .filter((name) => RULE_CATALOG[name].category === id)
        .flatMap((name) => rows.get(name) ?? []),
    }));
  },
};

export default loader;
