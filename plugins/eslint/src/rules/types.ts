import type { JSSyntaxElement, Rule } from "eslint";

/** Describes the metadata and visitor factory for a plugin rule. */
export interface RuleModule {
  meta: {
    type: "problem" | "suggestion";
    docs: { description: string; url?: string };
    schema: Extract<NonNullable<NonNullable<Rule.RuleModule["meta"]>["schema"]>, unknown[]>;
  };
  create: (context: unknown) => Record<string, (node: JSSyntaxElement) => void>;
}
