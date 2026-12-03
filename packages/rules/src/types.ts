/** Categories used to group diagnostic rules in the reference. */
export type RuleCategoryId =
  | "doc-comments"
  | "selectors-and-class-usage"
  | "structure-and-record-relationships"
  | "properties-and-values"
  | "directives";

/** A group of related rules in display order. */
export interface RuleCategory {
  /** Stable category identifier. */
  id: RuleCategoryId;
  /** Heading displayed in the rule reference. */
  title: string;
  /** Introductory prose for the category. */
  description: string;
}

/** Example input for a diagnostic rule. */
export interface RuleFixture {
  /** Stylesheet under test. */
  css: string;
  /** Optional consumer source for usage rules. */
  consumer?: { language: "html" | "jsx" | "vue"; source: string };
  /** Configuration overrides for this example. */
  config?: Record<string, unknown>;
  /** Optional explanatory prose. */
  note?: string;
}

/** An example input that triggers a rule. */
export interface FailingRuleFixture extends RuleFixture {
  /** Why this input fails. */
  reason: string;
  /** Optional diagnostic constraints. */
  expect?: { count?: number; tag?: string };
}

/** Inputs that do and do not trigger a rule. */
export interface RuleFixtures {
  /** Inputs that don't trigger the rule. */
  passes: RuleFixture[];
  /** Inputs that trigger the rule. */
  fails: FailingRuleFixture[];
}

/** User-facing explanation and executable examples for a rule. */
export interface RuleDoc {
  /** Inline Markdown explaining the rule. */
  description: string;
  /** Inputs that do and do not trigger this rule. */
  fixtures: RuleFixtures;
}
