/**
 * Tier 0 punctuation literals and patterns.
 * @module
 */

import type { PatternDefinition } from "../types.ts";

/** Forward slash character (literal) */
export const FORWARD_SLASH_CHAR = "/";
/** Backslash character (literal) */
export const BACKSLASH_CHAR = "\\";
/** CSS doc-comment opener as literal text */
export const DOC_COMMENT_START_TEXT = "/**";
/** CSS block comment closer as literal text */
export const COMMENT_END_TEXT = "*/";
/** Forward slash punctuation */
export const FORWARD_SLASH: RegExp = /\//;
/** Asterisk punctuation */
export const ASTERISK: RegExp = /\*/;
/** Asterisk character (literal) */
export const ASTERISK_CHAR = "*";
/** Plus character (literal) */
export const PLUS_CHAR = "+";
/** Caret character (literal) */
export const CARET_CHAR = "^";
/** Dollar sign character (literal) */
export const DOLLAR_CHAR = "$";
/** Tilde character (literal) */
export const TILDE_CHAR = "~";
/** Ampersand character (literal) */
export const AMPERSAND_CHAR = "&";
/** Equals sign character (literal) */
export const EQUALS_CHAR = "=";
/** Less-than character (literal) */
export const LESS_THAN_CHAR = "<";
/** Greater-than character (literal) */
export const GREATER_THAN_CHAR = ">";
/** Colon character (literal) */
export const COLON_CHAR = ":";
/** Period or dot character (literal) */
export const DOT_CHAR = ".";
/** Hash or pound character (literal) */
export const POUND_CHAR = "#";
/** At sign character (literal) */
export const AT_CHAR = "@";
/** Pipe character (literal) */
export const PIPE_CHAR = "|";
/** Opening parenthesis character (literal) */
export const PAREN_OPEN_CHAR = "(";
/** Closing parenthesis character (literal) */
export const PAREN_CLOSE_CHAR = ")";
/** Opening square bracket character (literal) */
export const BRACKET_OPEN_CHAR = "[";
/** Closing square bracket character (literal) */
export const BRACKET_CLOSE_CHAR = "]";
/** Single quote character (literal) */
export const QUOTE_SINGLE_CHAR = "'";
/** Double quote character (literal) */
export const QUOTE_DOUBLE_CHAR = '"';
/** Backtick character (literal) */
export const BACKTICK_CHAR = "`";
/** Opening brace character (literal) */
export const BRACE_OPEN_CHAR = "{";
/** Closing brace character (literal) */
export const BRACE_CLOSE_CHAR = "}";

/** Punctuation pattern definitions. */
export const TIER_0_PUNCTUATION_PATTERNS: Record<string, PatternDefinition> = {
  FORWARD_SLASH_CHAR: {
    name: "FORWARD_SLASH_CHAR",
    tier: 0,
    source: FORWARD_SLASH_CHAR,
    description: "Forward slash character (literal)",
    fixtures: {
      passes: [{ input: "/" }],
      fails: [
        { input: "\\", reason: "backslash" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  BACKSLASH_CHAR: {
    name: "BACKSLASH_CHAR",
    tier: 0,
    source: BACKSLASH_CHAR,
    description: "Backslash character (literal)",
    fixtures: {
      passes: [{ input: "\\" }],
      fails: [
        { input: "/", reason: "forward slash" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  DOC_COMMENT_START_TEXT: {
    name: "DOC_COMMENT_START_TEXT",
    tier: 0,
    source: DOC_COMMENT_START_TEXT,
    description: "CSS doc-comment opener as literal text",
    composedFrom: ["FORWARD_SLASH_CHAR", "ASTERISK_CHAR"],
    fixtures: {
      passes: [{ input: "/**" }],
      fails: [
        { input: "/*", reason: "ordinary comment" },
        { input: "/***", reason: "extra asterisk" },
      ],
    },
  },
  COMMENT_END_TEXT: {
    name: "COMMENT_END_TEXT",
    tier: 0,
    source: COMMENT_END_TEXT,
    description: "CSS block comment closer as literal text",
    composedFrom: ["ASTERISK_CHAR", "FORWARD_SLASH_CHAR"],
    fixtures: {
      passes: [{ input: "*/" }],
      fails: [
        { input: "/*", reason: "comment opener" },
        { input: "**/", reason: "extra asterisk" },
      ],
    },
  },
  FORWARD_SLASH: {
    name: "FORWARD_SLASH",
    tier: 0,
    regex: FORWARD_SLASH,
    description: "Forward slash punctuation",
    fixtures: {
      passes: [{ input: "/" }],
      fails: [
        { input: "\\", reason: "backslash" },
        { input: "|", reason: "pipe" },
        { input: "", reason: "empty" },
      ],
    },
  },
  ASTERISK: {
    name: "ASTERISK",
    tier: 0,
    regex: ASTERISK,
    description: "Asterisk punctuation",
    composedFrom: ["ASTERISK_CHAR"],
    fixtures: {
      passes: [{ input: "*" }],
      fails: [
        { input: "+", reason: "plus" },
        { input: "×", reason: "multiplication sign" },
        { input: "", reason: "empty" },
      ],
    },
  },
  ASTERISK_CHAR: {
    name: "ASTERISK_CHAR",
    tier: 0,
    source: ASTERISK_CHAR,
    description: "Asterisk character (literal)",
    fixtures: {
      passes: [{ input: "*" }],
      fails: [
        { input: "+", reason: "plus" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  PLUS_CHAR: {
    name: "PLUS_CHAR",
    tier: 0,
    source: PLUS_CHAR,
    description: "Plus character (literal)",
    fixtures: {
      passes: [{ input: "+" }],
      fails: [
        { input: "*", reason: "asterisk" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  CARET_CHAR: {
    name: "CARET_CHAR",
    tier: 0,
    source: CARET_CHAR,
    description: "Caret character (literal)",
    fixtures: {
      passes: [{ input: "^" }],
      fails: [
        { input: "$", reason: "dollar sign" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  DOLLAR_CHAR: {
    name: "DOLLAR_CHAR",
    tier: 0,
    source: DOLLAR_CHAR,
    description: "Dollar sign character (literal)",
    fixtures: {
      passes: [{ input: "$" }],
      fails: [
        { input: "^", reason: "caret" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  TILDE_CHAR: {
    name: "TILDE_CHAR",
    tier: 0,
    source: TILDE_CHAR,
    description: "Tilde character (literal)",
    fixtures: {
      passes: [{ input: "~" }],
      fails: [
        { input: "-", reason: "hyphen" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  AMPERSAND_CHAR: {
    name: "AMPERSAND_CHAR",
    tier: 0,
    source: AMPERSAND_CHAR,
    description: "Ampersand character (literal)",
    fixtures: {
      passes: [{ input: "&" }],
      fails: [
        { input: "+", reason: "plus" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  EQUALS_CHAR: {
    name: "EQUALS_CHAR",
    tier: 0,
    source: EQUALS_CHAR,
    description: "Equals sign character (literal)",
    fixtures: {
      passes: [{ input: "=" }],
      fails: [
        { input: "-", reason: "hyphen" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  LESS_THAN_CHAR: {
    name: "LESS_THAN_CHAR",
    tier: 0,
    source: LESS_THAN_CHAR,
    description: "Less-than character (literal)",
    fixtures: {
      passes: [{ input: "<" }],
      fails: [
        { input: ">", reason: "greater-than" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  GREATER_THAN_CHAR: {
    name: "GREATER_THAN_CHAR",
    tier: 0,
    source: GREATER_THAN_CHAR,
    description: "Greater-than character (literal)",
    fixtures: {
      passes: [{ input: ">" }],
      fails: [
        { input: "<", reason: "less-than" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  COLON_CHAR: {
    name: "COLON_CHAR",
    tier: 0,
    source: COLON_CHAR,
    description: "Colon character (literal)",
    fixtures: {
      passes: [{ input: ":" }],
      fails: [
        { input: ";", reason: "semicolon" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  DOT_CHAR: {
    name: "DOT_CHAR",
    tier: 0,
    source: DOT_CHAR,
    description: "Period or dot character (literal)",
    fixtures: {
      passes: [{ input: "." }],
      fails: [
        { input: "…", reason: "ellipsis" },
        { input: ",", reason: "comma" },
      ],
    },
  },
  POUND_CHAR: {
    name: "POUND_CHAR",
    tier: 0,
    source: POUND_CHAR,
    description: "Hash or pound character (literal)",
    fixtures: {
      passes: [{ input: "#" }],
      fails: [
        { input: "@", reason: "at sign" },
        { input: "№", reason: "numero sign" },
      ],
    },
  },
  AT_CHAR: {
    name: "AT_CHAR",
    tier: 0,
    source: AT_CHAR,
    description: "At sign character (literal)",
    fixtures: {
      passes: [{ input: "@" }],
      fails: [
        { input: "#", reason: "hash" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  PIPE_CHAR: {
    name: "PIPE_CHAR",
    tier: 0,
    source: PIPE_CHAR,
    description: "Pipe character (literal)",
    fixtures: {
      passes: [{ input: "|" }],
      fails: [
        { input: "-", reason: "dash" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  PAREN_OPEN_CHAR: {
    name: "PAREN_OPEN_CHAR",
    tier: 0,
    source: PAREN_OPEN_CHAR,
    description: "Opening parenthesis character (literal)",
    fixtures: {
      passes: [{ input: "(" }],
      fails: [
        { input: ")", reason: "closing" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  PAREN_CLOSE_CHAR: {
    name: "PAREN_CLOSE_CHAR",
    tier: 0,
    source: PAREN_CLOSE_CHAR,
    description: "Closing parenthesis character (literal)",
    fixtures: {
      passes: [{ input: ")" }],
      fails: [
        { input: "(", reason: "opening" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  BRACKET_OPEN_CHAR: {
    name: "BRACKET_OPEN_CHAR",
    tier: 0,
    source: BRACKET_OPEN_CHAR,
    description: "Opening square bracket character (literal)",
    fixtures: {
      passes: [{ input: "[" }],
      fails: [
        { input: "]", reason: "closing" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  BRACKET_CLOSE_CHAR: {
    name: "BRACKET_CLOSE_CHAR",
    tier: 0,
    source: BRACKET_CLOSE_CHAR,
    description: "Closing square bracket character (literal)",
    fixtures: {
      passes: [{ input: "]" }],
      fails: [
        { input: "[", reason: "opening" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  QUOTE_SINGLE_CHAR: {
    name: "QUOTE_SINGLE_CHAR",
    tier: 0,
    source: QUOTE_SINGLE_CHAR,
    description: "Single quote character (literal)",
    fixtures: {
      passes: [{ input: "'" }],
      fails: [
        { input: '"', reason: "double quote" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  QUOTE_DOUBLE_CHAR: {
    name: "QUOTE_DOUBLE_CHAR",
    tier: 0,
    source: QUOTE_DOUBLE_CHAR,
    description: "Double quote character (literal)",
    fixtures: {
      passes: [{ input: '"' }],
      fails: [
        { input: "'", reason: "single quote" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  BACKTICK_CHAR: {
    name: "BACKTICK_CHAR",
    tier: 0,
    source: BACKTICK_CHAR,
    description: "Backtick character (literal)",
    fixtures: {
      passes: [{ input: "`" }],
      fails: [
        { input: "'", reason: "single quote" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  BRACE_OPEN_CHAR: {
    name: "BRACE_OPEN_CHAR",
    tier: 0,
    source: BRACE_OPEN_CHAR,
    description: "Opening brace character (literal)",
    fixtures: {
      passes: [{ input: "{" }],
      fails: [
        { input: "}", reason: "closing" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
  BRACE_CLOSE_CHAR: {
    name: "BRACE_CLOSE_CHAR",
    tier: 0,
    source: BRACE_CLOSE_CHAR,
    description: "Closing brace character (literal)",
    fixtures: {
      passes: [{ input: "}" }],
      fails: [
        { input: "{", reason: "opening" },
        { input: "a", reason: "letter, not the punctuation" },
      ],
    },
  },
};
