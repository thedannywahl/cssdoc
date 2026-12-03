import { RULE_DOCS_BASE_URL } from "@cssdoc/rules/docs";
import type { JSSyntaxElement } from "eslint";

import { isRecord, ruleContext } from "./context.ts";
import type { RuleModule } from "./types.ts";

/** Matches complete JSDoc-style comments in CSS source. */
const DOC_COMMENT = /\/\*\*[\s\S]*?\*\//;
/** Matches component names that start with an uppercase letter. */
const DEFAULT_COMPONENT_NAME = /^[A-Z]/;
/** Splits component names at punctuation or uppercase boundaries. */
const COMPONENT_NAME_SEPARATOR = /[-:]|(?=[A-Z])/;

/** Extracts a string selector from an ESLint CSS rule node. */
function ruleSelector(node: JSSyntaxElement): string | undefined {
  const selector = "selector" in node ? node.selector : undefined;
  return isRecord(selector) && typeof selector.value === "string" ? selector.value : undefined;
}

/** Extracts a component-like name from a class selector. */
function componentNameForSelector(selector: string, pattern: RegExp): string | undefined {
  if (!selector.startsWith(".")) return undefined;
  const name = selector.slice(1).split(COMPONENT_NAME_SEPARATOR)[0] ?? "";
  return pattern.test(name) ? name : undefined;
}

/** Reads the comment text immediately before a CSS rule. */
function ruleDocComment(node: JSSyntaxElement): string {
  const raws = "raws" in node ? node.raws : undefined;
  return isRecord(raws) && typeof raws.between === "string" ? raws.between : "";
}

/** Checks whether a rule has a doc comment or an allowed utility marker. */
function isRuleDocumented(docComment: string, skipUtilities: boolean): boolean {
  return (
    DOC_COMMENT.exec(docComment) !== null || (skipUtilities && docComment.includes("@utility"))
  );
}

// ── cssdoc/require-component-docs (author-side, @eslint/css) ──────────────────────────────────────

/**
 * Detects CSS rules that look like components (match naming conventions) but lack documentation.
 * Helps ensure all major components have at least a `@component` doc comment.
 */
export const requireComponentDocs: RuleModule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Require @component documentation for component-like selectors.",
      url: RULE_DOCS_BASE_URL.replace(
        "/reference/project/lint",
        "/guide/setup/linting#require-component-docs",
      ),
    },
    schema: [
      {
        type: "object",
        properties: {
          pattern: {
            type: "string",
            description: `RegExp pattern for component names (default: ${DEFAULT_COMPONENT_NAME.source})`,
          },
          skipUtilities: {
            type: "boolean",
            description: "Skip rules marked with @utility (default: true)",
          },
        },
        additionalProperties: false,
      },
    ],
  },
  create(rawContext) {
    const context = ruleContext(rawContext);
    const options = (context.options[0] ?? {}) as { pattern?: string; skipUtilities?: boolean };
    const pattern =
      options.pattern === null || options.pattern === undefined
        ? DEFAULT_COMPONENT_NAME
        : new RegExp(options.pattern);
    const skipUtilities = options.skipUtilities !== false;

    return {
      Rule(node: JSSyntaxElement): void {
        const selector = ruleSelector(node);
        if (selector === undefined) return;
        const baseName = componentNameForSelector(selector, pattern);
        if (baseName === undefined) return;
        if (isRuleDocumented(ruleDocComment(node), skipUtilities)) return;

        context.report({
          node,
          message: `Component \`.${baseName}\` should have a @component doc comment.`,
        });
      },
    };
  },
};
