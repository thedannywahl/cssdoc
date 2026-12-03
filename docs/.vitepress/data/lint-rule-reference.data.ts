import { RULE_CATALOG, type RuleCategoryId, type RuleId, type RuleSeverity } from "@cssdoc/rules";
import { RULE_CATEGORIES, RULE_DESCRIPTIONS } from "@cssdoc/rules/docs";
import { MarkdownExit } from "markdown-exit";

/** A diagnostic and its default severity, listed on the lint reference page. */
interface LintRuleReferenceRow {
  name: RuleId;
  severity: RuleSeverity;
  descriptionHtml: string;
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

/** Group the rules for the reference page. */
const loader = {
  watch: "../../../packages/rules/src/**/*.ts",
  load(): LintRuleReferenceGroup[] {
    const markdown = new MarkdownExit({ html: false });
    const rules = Object.keys(RULE_CATALOG)
      .filter((name): name is RuleId => Object.hasOwn(RULE_CATALOG, name))
      .sort();
    return RULE_CATEGORIES.map(({ id, title, description }) => ({
      id,
      title,
      description,
      rules: rules
        .filter((name) => RULE_CATALOG[name].category === id)
        .map((name) => ({
          name,
          severity: RULE_CATALOG[name].severity,
          descriptionHtml: markdown.renderInline(RULE_DESCRIPTIONS[name]),
        })),
    }));
  },
};

export default loader;
