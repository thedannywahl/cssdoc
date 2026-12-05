import type { CaptureNames } from "../generated/capture-names.ts";
import type { NamedRegExp, PatternDefinition } from "../types.ts";
/**
 * Tier 1 JavaScript-related host-scanning patterns.
 *
 * @module
 */

/** Start of input or a character that can precede a bare template-tag identifier */
export const JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY: RegExp = /(?:[^.\w$]|^)/u;
/** A dotted member or non-nested call suffix in a template-tag expression heuristic */
export const JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT: RegExp = /(?:\.[\w$]+|\([^()]*\))/u;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture names are generated from these native declarations. */

/** Captured quoted or template literal heuristic without escape handling */
export const JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE =
  /(?<quote>["'`])(?<value>(?:(?!\1)[\s\S])*)\1/u as NamedRegExp<
    CaptureNames["JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** JavaScript template-tag and literal scanning pattern definitions. */
export const TIER_1_JAVASCRIPT_PATTERNS: Record<string, PatternDefinition> = {
  JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY: {
    name: "JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY",
    tier: 1,
    regex: JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY,

    description: "Start of input or a character that can precede a bare template-tag identifier",
    composedFrom: ["DOT_CHAR", "DOLLAR_CHAR"],
    fixtures: {
      passes: [{ input: "" }, { input: " " }, { input: "=" }],
      fails: [
        { input: ".", reason: "member access" },
        { input: "$", reason: "identifier character" },
        { input: "a", reason: "identifier character" },
      ],
    },
  },
  JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT: {
    name: "JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT",
    tier: 1,
    regex: JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT,

    description: "A dotted member or non-nested call suffix in a template-tag expression heuristic",
    composedFrom: [
      "DOT",
      "ALPHA",
      "DIGIT",
      "UNDERSCORE_CHAR",
      "DOLLAR_CHAR",
      "PAREN_OPEN",
      "PAREN_OPEN_CHAR",
      "PAREN_CLOSE_CHAR",
      "PAREN_CLOSE",
    ],
    fixtures: {
      passes: [{ input: ".button" }, { input: ".$_1" }, { input: "('div')" }, { input: "()" }],
      fails: [
        { input: ".", reason: "missing member name" },
        { input: "(fn())", reason: "nested parentheses" },
        { input: "[0]", reason: "computed member" },
      ],
    },
  },
  JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE: {
    name: "JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE",
    tier: 1,
    regex: JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE,

    description: "Captured quoted or template literal heuristic without escape handling",
    composedFrom: ["QUOTE_DOUBLE_CHAR", "QUOTE_SINGLE_CHAR", "BACKTICK_CHAR"],
    fixtures: {
      passes: [{ input: '"text"' }, { input: "'text'" }, { input: "`text`" }, { input: "``" }],
      fails: [
        { input: '"text', reason: "unclosed literal" },
        { input: "text", reason: "unquoted text" },
      ],
    },
  },
};
