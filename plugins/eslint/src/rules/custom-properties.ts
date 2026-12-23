import { createIndex, cssValueSites } from "@cssdoc/index";
import { checkPropertyAssignments, checkPropertyUsage } from "@cssdoc/providers";
import { RULE_DOCS_BASE_URL } from "@cssdoc/rules/docs";

import { ruleContext } from "./context.ts";
import type { RuleModule } from "./types.ts";

/**
 * Runs the shared property value checks. The index parses with PostCSS, which rejects some input
 * that `@eslint/css` tolerates, such as an unclosed comment while someone is typing. That source
 * gets no value diagnostics instead of crashing the lint run.
 */
function valueDiagnostics(source: string): ReturnType<typeof checkPropertyAssignments> {
  try {
    // Give unannotated registrations a record without shifting the actual diagnostic spans.
    const index = createIndex(`/** @declaration cssdoc-registrations */\n${source}`);
    const sites = cssValueSites(source);
    return [
      ...checkPropertyAssignments(sites.assignments, index),
      ...checkPropertyUsage(sites.usages, index),
    ];
  } catch (error) {
    if (
      error instanceof SyntaxError ||
      (error instanceof Error && error.name === "CssSyntaxError")
    ) {
      return [];
    }
    throw error;
  }
}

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
        const diagnostics = valueDiagnostics(context.sourceCode.text);
        for (const diagnostic of diagnostics) {
          // Value checks always carry spans; skip rather than abort the whole lint run if one doesn't.
          if (!diagnostic.span) continue;
          context.report({
            loc: diagnostic.span,
            message: `[${diagnostic.rule}] ${diagnostic.message}`,
          });
        }
      },
    };
  },
};
