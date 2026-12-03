import { createIndex, cssValueSites } from "@cssdoc/index";
import { checkPropertyAssignments, checkPropertyUsage } from "@cssdoc/providers";
import { RULE_DOCS_BASE_URL } from "@cssdoc/rules/docs";

import { ruleContext } from "./context.ts";
import type { RuleModule } from "./types.ts";

/**
 * Validates custom property usage against documented syntax and constraints.
 * Ensures CSS custom properties follow declared @property specifications.
 */
export const validCustomProperties: RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description: "Validate custom property usage against documented syntax.",
      url: RULE_DOCS_BASE_URL,
    },
    schema: [],
  },
  create(rawContext) {
    const context = ruleContext(rawContext);
    return {
      StyleSheet(): void {
        const source = context.sourceCode.text;
        // Give unannotated registrations a record without shifting the actual diagnostic spans.
        const index = createIndex(`/** @declaration cssdoc-registrations */\n${source}`);
        const sites = cssValueSites(source);
        const diagnostics = [
          ...checkPropertyAssignments(sites.assignments, index),
          ...checkPropertyUsage(sites.usages, index),
        ];
        for (const diagnostic of diagnostics) {
          if (!diagnostic.span) {
            throw new Error(`Missing source span for ${diagnostic.rule}`);
          }
          context.report({
            loc: diagnostic.span,
            message: `[${diagnostic.rule}] ${diagnostic.message}`,
          });
        }
      },
    };
  },
};
