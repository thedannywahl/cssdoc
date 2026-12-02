/**
 * \@cssdoc/regex/definitions/tier-0-primitives
 * Tier 0 character class patterns
 * @module
 */

import type { PatternDefinition } from "../types.ts";

/** Carriage return character (literal) */
export const CARRIAGE_RETURN_CHAR = "\r";
/** Line feed character (literal) */
export const LINE_FEED_CHAR = "\n";
/** Carriage return character (regex pattern) */
export const CARRIAGE_RETURN: RegExp = /\r/;
/** Line feed character (regex pattern) */
export const LINE_FEED: RegExp = /\n/;
/** A character with special meaning in a regular expression */
export const REGEX_METACHARACTER: RegExp = /[\\^$.|?*+()[\]{}]/;
/** Alphabetic character (ASCII letters) */
export const ALPHA: RegExp = /[A-Za-z]/;
/** Lowercase alphabetic character */
export const ALPHA_LOWER: RegExp = /[a-z]/;
/** Uppercase alphabetic character */
export const ALPHA_UPPER: RegExp = /[A-Z]/;
/** Alphanumeric character (letter or digit) */
export const ALPHANUMERIC: RegExp = /[0-9A-Za-z]/;
/** Alphanumeric with underscore and hyphen */
export const ALPHANUMERIC_EXTENDED: RegExp = /[\w\-]/;
/** Single digit */
export const DIGIT: RegExp = /\d/;
/** Hyphen-minus character */
export const DASH: RegExp = /-/;
/** Double hyphen */
export const DOUBLE_DASH: RegExp = /--/;
/** Underscore character (literal) */
export const UNDERSCORE_CHAR = "_";
/** Hexadecimal digit */
export const HEX_DIGIT: RegExp = /[0-9a-fA-F]/;
/** Hexadecimal digit or wildcard */
export const HEX_DIGIT_OR_WILDCARD: RegExp = /[0-9a-fA-F?]/;
/** Space or tab whitespace */
export const SPACE_TAB: RegExp = /[ \t]/;
/** Zero-width word boundary */
export const WORD_BOUNDARY: RegExp = /\b/;
/** CSS identifier start */
export const CSS_IDENTIFIER_START: RegExp = /[a-zA-Z_\u0080-\uFFFF]/;
/** CSS identifier continuation */
export const CSS_IDENTIFIER_CONT: RegExp = /[\w\-\u0080-\uFFFF]/;
/** CSS identifier continuation (no dash) */
export const CSS_IDENTIFIER_CONT_NO_DASH: RegExp = /[\w\u0080-\uFFFF]/;
/** CSS identifier start (with dash) */
export const CSS_IDENTIFIER_START_WITH_DASH: RegExp = /[a-zA-Z_\-\u0080-\uFFFF]/;
/** Primitive character and punctuation pattern definitions. */
export const TIER_0_PRIMITIVES_PATTERNS: Record<string, PatternDefinition> = {
  CARRIAGE_RETURN_CHAR: {
    name: "CARRIAGE_RETURN_CHAR",
    tier: 0,
    source: CARRIAGE_RETURN_CHAR,
    description: "Carriage return character (literal)",
    fixtures: {
      passes: [{ input: "\r" }],
      fails: [
        { input: "\n", reason: "line feed" },
        { input: " ", reason: "space" },
      ],
    },
  },
  LINE_FEED_CHAR: {
    name: "LINE_FEED_CHAR",
    tier: 0,
    source: LINE_FEED_CHAR,
    description: "Line feed character (literal)",
    fixtures: {
      passes: [{ input: "\n" }],
      fails: [
        { input: "\r", reason: "carriage return" },
        { input: " ", reason: "space" },
      ],
    },
  },
  CARRIAGE_RETURN: {
    name: "CARRIAGE_RETURN",
    tier: 0,
    regex: CARRIAGE_RETURN,
    description: "Carriage return character (regex pattern)",
    fixtures: {
      passes: [{ input: "\r" }],
      fails: [
        { input: "\n", reason: "line feed" },
        { input: " ", reason: "space" },
      ],
    },
  },
  LINE_FEED: {
    name: "LINE_FEED",
    tier: 0,
    regex: LINE_FEED,
    description: "Line feed character (regex pattern)",
    fixtures: {
      passes: [{ input: "\n" }],
      fails: [
        { input: "\r", reason: "carriage return" },
        { input: " ", reason: "space" },
      ],
    },
  },
  REGEX_METACHARACTER: {
    name: "REGEX_METACHARACTER",
    tier: 0,
    regex: REGEX_METACHARACTER,
    description: "A character with special meaning in a regular expression",
    fixtures: {
      passes: [{ input: "." }, { input: "[" }, { input: "]" }, { input: "\\" }],
      fails: [
        { input: "-", reason: "ordinary character" },
        { input: "a", reason: "ordinary character" },
      ],
    },
  },
  ALPHA: {
    name: "ALPHA",
    grammarRule: "Letter",
    grammarSource: "cssdoc",
    grammarRelation: "exact",
    tier: 0,
    regex: ALPHA,
    description: "Alphabetic character (ASCII letters)",
    fixtures: {
      passes: [{ input: "a" }, { input: "Z" }, { input: "m" }, { input: "A" }],
      fails: [
        { input: "1", reason: "digit" },
        { input: "-", reason: "punctuation" },
        { input: " ", reason: "space" },
        { input: "", reason: "empty" },
      ],
    },
  },
  ALPHA_LOWER: {
    name: "ALPHA_LOWER",
    tier: 0,
    regex: ALPHA_LOWER,
    description: "Lowercase alphabetic character",
    fixtures: {
      passes: [{ input: "a" }, { input: "z" }, { input: "m" }],
      fails: [
        { input: "A", reason: "uppercase" },
        { input: "Z", reason: "uppercase" },
        { input: "1", reason: "digit" },
        { input: "", reason: "empty" },
      ],
    },
  },
  ALPHA_UPPER: {
    name: "ALPHA_UPPER",
    tier: 0,
    regex: ALPHA_UPPER,
    description: "Uppercase alphabetic character",
    fixtures: {
      passes: [{ input: "A" }, { input: "Z" }, { input: "M" }],
      fails: [
        { input: "a", reason: "lowercase" },
        { input: "z", reason: "lowercase" },
        { input: "1", reason: "digit" },
        { input: "", reason: "empty" },
      ],
    },
  },
  ALPHANUMERIC: {
    name: "ALPHANUMERIC",
    tier: 0,
    regex: ALPHANUMERIC,
    description: "Alphanumeric character (letter or digit)",
    composedFrom: ["DIGIT", "ALPHA"],
    fixtures: {
      passes: [{ input: "0" }, { input: "a" }, { input: "Z" }],
      fails: [
        { input: "-", reason: "punctuation" },
        { input: " ", reason: "space" },
        { input: "", reason: "empty" },
      ],
    },
  },
  ALPHANUMERIC_EXTENDED: {
    name: "ALPHANUMERIC_EXTENDED",
    tier: 0,
    regex: ALPHANUMERIC_EXTENDED,
    description: "Alphanumeric with underscore and hyphen",
    composedFrom: ["ALPHA", "DIGIT", "UNDERSCORE_CHAR"],
    fixtures: {
      passes: [{ input: "a" }, { input: "0" }, { input: "_" }, { input: "-" }],
      fails: [
        { input: " ", reason: "space" },
        { input: "", reason: "empty" },
        { input: ".", reason: "period is not an identifier character" },
      ],
    },
  },
  DIGIT: {
    name: "DIGIT",
    grammarRule: "Digit",
    grammarSource: "cssdoc",
    grammarRelation: "exact",
    tier: 0,
    regex: DIGIT,
    description: "Single digit",
    fixtures: {
      passes: [{ input: "0" }, { input: "5" }, { input: "9" }],
      fails: [
        { input: "a", reason: "letter" },
        { input: "-", reason: "punctuation" },
        { input: " ", reason: "space" },
        { input: "", reason: "empty" },
      ],
    },
  },
  DASH: {
    name: "DASH",
    tier: 0,
    regex: DASH,
    description: "Hyphen-minus character",
    fixtures: {
      passes: [{ input: "-" }],
      fails: [
        { input: "—", reason: "em dash" },
        { input: "_", reason: "underscore" },
        { input: "", reason: "empty" },
      ],
    },
  },
  DOUBLE_DASH: {
    name: "DOUBLE_DASH",
    tier: 0,
    regex: DOUBLE_DASH,
    description: "Double hyphen",
    fixtures: {
      passes: [{ input: "--" }],
      fails: [
        { input: "-", reason: "single dash" },
        { input: "", reason: "empty" },
        { input: "---", reason: "three dashes" },
      ],
    },
  },
  UNDERSCORE_CHAR: {
    name: "UNDERSCORE_CHAR",
    tier: 0,
    source: UNDERSCORE_CHAR,
    description: "Underscore character (literal)",
    fixtures: {
      passes: [{ input: "_" }],
      fails: [
        { input: "-", reason: "hyphen" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  HEX_DIGIT: {
    name: "HEX_DIGIT",
    tier: 0,
    regex: HEX_DIGIT,
    description: "Hexadecimal digit",
    fixtures: {
      passes: [{ input: "0" }, { input: "f" }, { input: "F" }],
      fails: [
        { input: "g", reason: "not hex" },
        { input: "-", reason: "punctuation" },
        { input: "", reason: "empty" },
      ],
    },
  },
  HEX_DIGIT_OR_WILDCARD: {
    name: "HEX_DIGIT_OR_WILDCARD",
    tier: 0,
    regex: HEX_DIGIT_OR_WILDCARD,
    description: "Hexadecimal digit or wildcard",
    fixtures: {
      passes: [{ input: "0" }, { input: "f" }, { input: "?" }],
      fails: [
        { input: "g", reason: "not hex" },
        { input: "*", reason: "not wildcard format" },
        { input: "", reason: "empty" },
      ],
    },
  },
  SPACE_TAB: {
    name: "SPACE_TAB",
    tier: 0,
    regex: SPACE_TAB,
    description: "Space or tab whitespace",
    fixtures: {
      passes: [{ input: " " }, { input: "\t" }],
      fails: [
        { input: "\n", reason: "newline" },
        { input: "", reason: "empty" },
        { input: "\r", reason: "carriage return" },
      ],
    },
  },
  WORD_BOUNDARY: {
    name: "WORD_BOUNDARY",
    tier: 0,
    regex: WORD_BOUNDARY,
    description: "Zero-width word boundary",
    fixtures: {
      passes: [{ input: "a ", note: "boundary after word char" }, { input: "a" }, { input: "_!" }],
      fails: [
        { input: "  ", reason: "no word characters" },
        { input: "---", reason: "no word characters" },
      ],
    },
  },
  CSS_IDENTIFIER_START: {
    name: "CSS_IDENTIFIER_START",
    tier: 0,
    regex: CSS_IDENTIFIER_START,
    description: "CSS identifier start",
    fixtures: {
      passes: [{ input: "a" }, { input: "_" }, { input: "é" }],
      fails: [
        { input: "0", reason: "digit" },
        { input: "-", reason: "hyphen not allowed at start" },
        { input: "", reason: "empty" },
      ],
    },
  },
  CSS_IDENTIFIER_CONT: {
    name: "CSS_IDENTIFIER_CONT",
    tier: 0,
    regex: CSS_IDENTIFIER_CONT,
    description: "CSS identifier continuation",
    fixtures: {
      passes: [{ input: "a" }, { input: "0" }, { input: "_" }, { input: "-" }, { input: "é" }],
      fails: [
        { input: " ", reason: "space" },
        { input: "", reason: "empty" },
        { input: ".", reason: "period is not an identifier continuation" },
      ],
    },
  },
  CSS_IDENTIFIER_CONT_NO_DASH: {
    name: "CSS_IDENTIFIER_CONT_NO_DASH",
    tier: 0,
    regex: CSS_IDENTIFIER_CONT_NO_DASH,
    description: "CSS identifier continuation (no dash)",
    fixtures: {
      passes: [{ input: "a" }, { input: "0" }, { input: "_" }, { input: "é" }],
      fails: [
        { input: "-", reason: "dash not allowed" },
        { input: " ", reason: "space" },
        { input: "", reason: "empty" },
      ],
    },
  },
  CSS_IDENTIFIER_START_WITH_DASH: {
    name: "CSS_IDENTIFIER_START_WITH_DASH",
    tier: 0,
    regex: CSS_IDENTIFIER_START_WITH_DASH,
    description: "CSS identifier start (with dash)",
    fixtures: {
      passes: [{ input: "a" }, { input: "_" }, { input: "-" }, { input: "é" }],
      fails: [
        { input: "0", reason: "digit" },
        { input: " ", reason: "space" },
        { input: "", reason: "empty" },
      ],
    },
  },
};
