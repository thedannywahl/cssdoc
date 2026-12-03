import type { RuleId } from "./catalog.ts";
import { DIRECTIVES } from "./definitions/directives.ts";
import { DOC_COMMENTS } from "./definitions/doc-comments.ts";
import { PROPERTIES_AND_VALUES } from "./definitions/properties-and-values.ts";
import { SELECTORS_AND_CLASS_USAGE } from "./definitions/selectors-and-class-usage.ts";
import { STRUCTURE_AND_RECORD_RELATIONSHIPS } from "./definitions/structure-and-record-relationships.ts";

export { RULE_CATEGORIES } from "./categories.ts";
export type { RuleCategory, RuleDoc, RuleFixture } from "./types.ts";

/** Base URL for the release's lint reference. Updated by the release process. */
export const RULE_DOCS_BASE_URL = "https://cssdoc.dev/next/reference/project/lint";

/** Returns the reference URL for a rule. */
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
