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

/**
 * One complete diagnostic scenario shared by rule tests and reference rendering.
 *
 * The CSS provides documentation and selector evidence. Optional consumer markup exercises usage
 * checks; optional config supplies scenario-specific policy, and note explains context to readers.
 * Render all provided fields together: dropping config or consumer text can reverse the example's
 * meaning. This object is structured data, not an executable script or a published model snapshot.
 */
export interface RuleFixture {
  /** Stylesheet under test. */
  css: string;
  /** Source language, when the CSS is embedded in a host document. */
  language?: "javascript";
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

/**
 * User-facing rule explanation and the executable examples that establish its behavior.
 *
 * Documentation loaders consume this shape from `@cssdoc/rules/docs`. Keep a rule's explanation and
 * passing/failing scenarios here so generated reference pages, editors, and tests share one owner.
 * Descriptions are inline Markdown; fixture bodies are source text and must be rendered as code.
 */
export interface RuleDoc {
  /** Inline Markdown explaining the rule. */
  description: string;
  /** Inputs that do and do not trigger this rule. */
  fixtures: RuleFixtures;
}
