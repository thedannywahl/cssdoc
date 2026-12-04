/** @module \@cssdoc/rules/docs */
import type { RuleId } from "./catalog.ts";
import { DIRECTIVES } from "./definitions/directives.ts";
import { DOC_COMMENTS } from "./definitions/doc-comments.ts";
import { PROPERTIES_AND_VALUES } from "./definitions/properties-and-values.ts";
import { SELECTORS_AND_CLASS_USAGE } from "./definitions/selectors-and-class-usage.ts";
import { STRUCTURE_AND_RECORD_RELATIONSHIPS } from "./definitions/structure-and-record-relationships.ts";
import { DIRECTIVE_FIXTURES } from "./fixtures/directives.ts";
import { DOC_COMMENT_GRAMMAR_FIXTURES } from "./fixtures/doc-comment-grammar.ts";
import { DOC_COMMENT_FIXTURES } from "./fixtures/doc-comments.ts";
import { PROPERTY_AND_VALUE_FIXTURES } from "./fixtures/properties-and-values.ts";
import { SELECTOR_AND_CLASS_USAGE_FIXTURES } from "./fixtures/selectors-and-class-usage.ts";
import { STRUCTURE_AND_RECORD_RELATIONSHIP_FIXTURES } from "./fixtures/structure-and-record-relationships.ts";
import { WEBREF_FIXTURES } from "./fixtures/webref.ts";
import type { RuleDoc, RuleFixtures } from "./types.ts";

export { RULE_CATEGORIES } from "./categories.ts";
export type {
  FailingRuleFixture,
  RuleCategory,
  RuleDoc,
  RuleFixture,
  RuleFixtures,
} from "./types.ts";

/** Base URL for the release's lint reference. Updated by the release process. */
export const RULE_DOCS_BASE_URL = "https://cssdoc.dev/next/reference/project/lint";

/**
 * Build the version-managed reference URL for one diagnostic rule.
 *
 * @param id - Canonical catalog ID; aliases should be resolved before calling.
 * @returns The release's lint-reference URL with the rule ID as its fragment. No request is made.
 */
export function ruleDocsUrl(id: RuleId): string {
  return `${RULE_DOCS_BASE_URL}#${id}`;
}

/** Inline Markdown descriptions for the diagnostic rule reference. */
export const RULE_DESCRIPTIONS: Record<RuleId, string> = {
  ...DOC_COMMENTS,
  ...SELECTORS_AND_CLASS_USAGE,
  ...STRUCTURE_AND_RECORD_RELATIONSHIPS,
  ...PROPERTIES_AND_VALUES,
  ...DIRECTIVES,
};

/**
 * Pass and fail examples by rule. Typed as partial so a catalog entry can land before its examples;
 * the rules package tests require at least one of each for every rule.
 */
const RULE_FIXTURES: Partial<Record<RuleId, RuleFixtures>> = {
  ...DOC_COMMENT_FIXTURES,
  ...DOC_COMMENT_GRAMMAR_FIXTURES,
  ...SELECTOR_AND_CLASS_USAGE_FIXTURES,
  ...STRUCTURE_AND_RECORD_RELATIONSHIP_FIXTURES,
  ...PROPERTY_AND_VALUE_FIXTURES,
  ...DIRECTIVE_FIXTURES,
  ...WEBREF_FIXTURES,
};

/* oxlint-disable typescript/no-unsafe-type-assertion -- Entries preserve every description key exactly once. */
/** Reference descriptions and executable examples for every rule. */
export const RULE_DOCS: Record<RuleId, RuleDoc> = /* @__PURE__ */ Object.fromEntries(
  (Object.keys(RULE_DESCRIPTIONS) as RuleId[]).map((id) => [
    id,
    {
      description: RULE_DESCRIPTIONS[id],
      fixtures: RULE_FIXTURES[id] ?? { passes: [], fails: [] },
    },
  ]),
) as Record<RuleId, RuleDoc>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
