import type { RuleCategory } from "./types.ts";

/** Rule categories in reference-page display order. */
export const RULE_CATEGORIES: readonly RuleCategory[] = [
  {
    id: "doc-comments",
    title: "Doc comments",
    description:
      "These rules check whether records and CSS members have the information readers need, including summaries, modifier descriptions, replacement notes, and annotation references.",
  },
  {
    id: "selectors-and-class-usage",
    title: "Selectors and class usage",
    description:
      "These rules compare selectors with their documentation and check how classes are used. Naming conventions and allowed HTML elements apply when you configure or document them.",
  },
  {
    id: "structure-and-record-relationships",
    title: "Structure and record relationships",
    description:
      "These rules check record IDs and references between records, including structure trees, family membership, and modifier effects on other components.",
  },
  {
    id: "properties-and-values",
    title: "Properties and values",
    description:
      "These rules check custom property references and values against registered syntax. They also check value changes in records marked read-only, sealed, or frozen.",
  },
  {
    id: "directives",
    title: "Directives",
    description:
      "This rule reports an expectation that matched no diagnostic. Use these directives to manage exceptions close to the CSS they apply to.",
  },
];
