/**
 * `@cssdoc/grammarkdown-tmlanguage` — a TextMate grammar for
 * [grammarkdown](https://github.com/rbuckton/grammarkdown), the ECMAScript-style grammar notation used
 * by TSDoc and by cssdoc's own doc-comment spec. The default export is the grammar as a Shiki
 * `LanguageRegistration` (it carries `name` and `scopeName`), so it drops straight into a Shiki or
 * VitePress config; a generated snapshot is also published at `./grammarkdown.tmLanguage.json` for
 * editors and other TextMate consumers.
 *
 * @example
 * ```ts
 * // .vitepress/config.ts
 * import grammarkdown from "@cssdoc/grammarkdown-tmlanguage";
 * export default { markdown: { languages: [grammarkdown] } };
 * ```
 *
 * @module \@cssdoc/grammarkdown-tmlanguage
 */
import {
  ALPHA,
  ALPHA_UPPER,
  ALPHANUMERIC,
  AT,
  BRACKET_CLOSE,
  BRACKET_OPEN,
  COLON,
  FORWARD_SLASH,
  HEX_DIGIT,
  WORD_BOUNDARY,
} from "@cssdoc/regex";

/** TextMate rule shape used to build the grammarkdown repository. */
interface TmRule {
  name?: string;
  match?: string;
  begin?: string;
  end?: string;
  captures?: Record<string, TmRule>;
  patterns?: TmRule[];
  include?: string;
}

/** A grammarkdown TextMate grammar. */
export interface GrammarkdownGrammar {
  /** TextMate grammar schema URL. */
  $schema: string;
  /** Human-readable grammar name. */
  name: string;
  /** Scope assigned to grammarkdown source. */
  scopeName: string;
  /** File extensions associated with the grammar. */
  fileTypes: string[];
  /** Top-level TextMate patterns. */
  patterns: TmRule[];
  /** Named rules referenced by the patterns. */
  repository: Record<string, TmRule>;
}

/** Regex source for a grammarkdown identifier. */
const identifier = `${ALPHA.source}${ALPHANUMERIC.source}*`;
/** Regex source for an identifier bounded from adjacent word characters. */
const boundedIdentifier = `${WORD_BOUNDARY.source}${identifier}${WORD_BOUNDARY.source}`;

/** Build the grammarkdown TextMate grammar. */
export function buildGrammar(): GrammarkdownGrammar {
  return {
    $schema: "https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json",
    name: "grammarkdown",
    scopeName: "source.grammarkdown",
    fileTypes: ["grammarkdown"],
    patterns: [
      { include: "#comment" },
      { include: "#prose" },
      { include: "#directive" },
      { include: "#production" },
      { include: "#constraint" },
      { include: "#terminal" },
      { include: "#characterClass" },
      { include: "#codepoint" },
      { include: "#keywords" },
      { include: "#optional" },
      { include: "#nonterminal" },
    ],
    repository: {
      ...grammarRules(),
    },
  };
}

/** Builds the named TextMate rules used by the top-level grammar patterns. */
function grammarRules(): GrammarkdownGrammar["repository"] {
  return {
    ...grammarDefinitionRules(),
    ...grammarLexicalRules(),
  };
}

/** Returns the comment, prose, directive, and production patterns. */
function grammarDefinitionRules(): Record<string, TmRule> {
  return {
    comment: {
      match: `${FORWARD_SLASH.source}${FORWARD_SLASH.source}.*$`,
      name: "comment.line.double-slash.grammarkdown",
    },
    prose: {
      match: String.raw`^\s*>.*$`,
      name: "string.unquoted.prose.grammarkdown",
    },
    directive: {
      match: `${AT.source}(import|define|line|augments|noStrictParametricRedeclaration|noSyntacticPredicates)${WORD_BOUNDARY.source}`,
      name: "keyword.control.directive.grammarkdown",
    },
    production: {
      match: `^\\s*(${identifier})\\s*(${BRACKET_OPEN.source}[^\\]]*${BRACKET_CLOSE.source})?\\s*(${COLON.source}{3}|${COLON.source}{2}|${COLON.source})`,
      captures: {
        "1": { name: "entity.name.type.production.grammarkdown" },
        "2": {
          name: "meta.parameter-list.grammarkdown",
          patterns: [{ include: "#parameters" }],
        },
        "3": { name: "keyword.operator.definition.grammarkdown" },
      },
    },
  };
}

/** Returns the token and constraint patterns referenced by the grammar. */
function grammarLexicalRules(): Record<string, TmRule> {
  return {
    constraint: {
      begin: BRACKET_OPEN.source,
      end: BRACKET_CLOSE.source,
      name: "meta.annotation.grammarkdown",
      patterns: [
        { include: "#keywords" },
        { include: "#terminal" },
        { match: "[+~?]", name: "keyword.operator.parameter.grammarkdown" },
        { match: "[∈∉≠]|!=", name: "keyword.operator.assertion.grammarkdown" },
        { match: boundedIdentifier, name: "variable.parameter.grammarkdown" },
      ],
    },
    terminal: {
      match: "`[^`]*`",
      name: "constant.character.terminal.grammarkdown",
    },
    characterClass: {
      match: String.raw`<[^>\n]+>`,
      name: "constant.language.character-class.grammarkdown",
    },
    codepoint: {
      match: `${WORD_BOUNDARY.source}U\\+${HEX_DIGIT.source}{2,6}${WORD_BOUNDARY.source}`,
      name: "constant.numeric.codepoint.grammarkdown",
    },
    keywords: {
      match: `${WORD_BOUNDARY.source}(but\\s+not|one\\s+of|lookahead|empty|here|but|not|or|of|no)${WORD_BOUNDARY.source}`,
      name: "keyword.control.grammarkdown",
    },
    optional: {
      match: String.raw`\?`,
      name: "keyword.operator.optional.grammarkdown",
    },
    nonterminal: {
      match: `${WORD_BOUNDARY.source}${ALPHA_UPPER.source}${ALPHANUMERIC.source}*${WORD_BOUNDARY.source}`,
      name: "variable.other.nonterminal.grammarkdown",
    },
    parameters: {
      match: boundedIdentifier,
      name: "variable.parameter.grammarkdown",
    },
  };
}

/** The grammarkdown TextMate grammar, shaped as a Shiki `LanguageRegistration`. */
export const grammarkdown: GrammarkdownGrammar = buildGrammar();

export default grammarkdown;
