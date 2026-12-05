/**
 * A CodeMirror 6 highlighter for grammarkdown, using the same patterns as
 * `@cssdoc/grammarkdown-tmlanguage`.
 *
 * @module \@cssdoc/grammarkdown-codemirror
 */
import { RangeSetBuilder, StateField, type Extension } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { buildGrammar } from "@cssdoc/grammarkdown-tmlanguage";
import { BRACKET_CLOSE_CHAR, BRACKET_OPEN_CHAR } from "@cssdoc/regex";

/** Semantic token kind, styled with a `cm-grammarkdown-<kind>` class. */
export type GrammarkdownTokenType =
  | "comment"
  | "prose"
  | "directive"
  | "production"
  | "parameter"
  | "operator"
  | "terminal"
  | "character-class"
  | "codepoint"
  | "keyword"
  | "nonterminal"
  | "punct";

/** A highlighted span, with offsets relative to the tokenized text. */
export interface GrammarkdownToken {
  /** Inclusive start offset in the scanned text. */
  from: number;
  /** Exclusive end offset in the scanned text. */
  to: number;
  /** Highlight category for the span. */
  type: GrammarkdownTokenType;
}

/** Loads the generated TextMate grammar used as the token-pattern source. */
const grammar = buildGrammar();

/** Compiles one named TextMate match rule as an anchored, indexed regex. */
function rulePattern(name: string): RegExp {
  const source = grammar.repository[name]?.match;
  if (!source) throw new Error(`Missing grammarkdown TextMate match rule: ${name}`);
  return new RegExp(source, "dy");
}

/** Caches the grammar patterns used by the line tokenizer. */
const patterns = {
  comment: rulePattern("comment"),
  prose: rulePattern("prose"),
  directive: rulePattern("directive"),
  production: rulePattern("production"),
  terminal: rulePattern("terminal"),
  characterClass: rulePattern("characterClass"),
  codepoint: rulePattern("codepoint"),
  keyword: rulePattern("keywords"),
  optional: rulePattern("optional"),
  nonterminal: rulePattern("nonterminal"),
  parameter: rulePattern("parameters"),
};

/** Lists patterns matched outside a bracketed grammar constraint. */
const outsideRules: Array<[RegExp, GrammarkdownTokenType]> = [
  [patterns.comment, "comment"],
  [patterns.prose, "prose"],
  [patterns.directive, "directive"],
  [patterns.terminal, "terminal"],
  [patterns.characterClass, "character-class"],
  [patterns.codepoint, "codepoint"],
  [patterns.keyword, "keyword"],
  [patterns.optional, "operator"],
  [patterns.nonterminal, "nonterminal"],
];
/** Lists patterns matched inside a bracketed grammar constraint. */
const constraintRules: Array<[RegExp, GrammarkdownTokenType]> = [
  [patterns.keyword, "keyword"],
  [patterns.terminal, "terminal"],
  [/[+~?∈∉≠]|!=/dy, "operator"],
  [patterns.parameter, "parameter"],
];

/** Executes a pattern at a specific offset in a line. */
function matchAt(pattern: RegExp, text: string, pos: number): RegExpExecArray | null {
  pattern.lastIndex = pos;
  return pattern.exec(text);
}

/** Adds a token span in line-relative coordinates. */
type AddToken = (from: number, to: number, type: GrammarkdownTokenType) => void;

/** Recognizes and emits a production declaration at the current position. */
function productionAt(line: string, pos: number, add: AddToken): number | undefined {
  const production = matchAt(patterns.production, line, pos);
  if (!production?.indices) return undefined;
  const [, name, parameters, separator] = production.indices;
  if (name) add(name[0], name[1], "production");
  if (parameters) {
    add(parameters[0], parameters[0] + 1, "punct");
    let p = parameters[0] + 1;
    while (p < parameters[1] - 1) {
      const parameter = matchAt(patterns.parameter, line, p);
      if (parameter) {
        add(p, p + parameter[0].length, "parameter");
        p += parameter[0].length;
      } else {
        p++;
      }
    }
    add(parameters[1] - 1, parameters[1], "punct");
  }
  if (separator) add(separator[0], separator[1], "operator");
  return production[0].length;
}

/** Applies the first matching pattern from a rule set at the current position. */
function ruleAt(
  rules: Array<[RegExp, GrammarkdownTokenType]>,
  line: string,
  pos: number,
  add: AddToken,
): number | undefined {
  for (const [pattern, type] of rules) {
    const match = matchAt(pattern, line, pos);
    if (match) {
      add(pos, pos + match[0].length, type);
      return match[0].length;
    }
  }
  return undefined;
}

/** Emits a grammar-constraint delimiter and updates the constraint state. */
function consumeConstraintDelimiter(
  line: string,
  pos: number,
  constraint: boolean,
  add: AddToken,
): boolean | undefined {
  const opens = !constraint && line[pos] === BRACKET_OPEN_CHAR;
  const closes = constraint && line[pos] === BRACKET_CLOSE_CHAR;
  if (!opens && !closes) return undefined;
  add(pos, pos + 1, "punct");
  return !constraint;
}

/** Tokenizes one line while carrying bracketed-constraint state across lines. */
function tokenizeLine(
  line: string,
  lineOffset: number,
  inConstraint: boolean,
  tokens: GrammarkdownToken[],
): boolean {
  let constraint = inConstraint;
  const add = (from: number, to: number, type: GrammarkdownTokenType): void => {
    if (from < to) tokens.push({ from: lineOffset + from, to: lineOffset + to, type });
  };
  for (let pos = 0; pos < line.length;) {
    const production = constraint ? undefined : productionAt(line, pos, add);
    if (production !== undefined) {
      pos += production;
      continue;
    }

    const nextConstraint = consumeConstraintDelimiter(line, pos, constraint, add);
    if (nextConstraint !== undefined) {
      constraint = nextConstraint;
      pos++;
      continue;
    }

    const rules = constraint ? constraintRules : outsideRules;
    pos += ruleAt(rules, line, pos, add) ?? 1;
  }
  return constraint;
}

/**
 * Tokenize Grammarkdown into ordered, nonoverlapping highlight spans without creating an editor.
 *
 * @param text - Complete source text; positions are offsets in its JavaScript UTF-16 string.
 * @returns Token kind and half-open from/to ranges in source order. This tokenizer provides
 * presentation hints, not formal grammar validation, and does not mutate its input.
 */
export function tokenizeGrammarkdown(text: string): GrammarkdownToken[] {
  const tokens: GrammarkdownToken[] = [];
  let offset = 0;
  let inConstraint = false;
  for (const line of text.split("\n")) {
    inConstraint = tokenizeLine(line, offset, inConstraint, tokens);
    offset += line.length + 1;
  }

  return tokens;
}

/** Converts tokenizer spans into a CodeMirror decoration set. */
function decorations(text: string): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  for (const token of tokenizeGrammarkdown(text)) {
    builder.add(token.from, token.to, Decoration.mark({ class: `cm-grammarkdown-${token.type}` }));
  }
  return builder.finish();
}

/** Keeps the current grammarkdown decorations synchronized with editor changes. */
const highlights = StateField.define<DecorationSet>({
  create: (state) => decorations(state.doc.toString()),
  update: (value, transaction) =>
    transaction.docChanged ? decorations(transaction.newDoc.toString()) : value,
  provide: (field) => EditorView.decorations.from(field),
});

/**
 * Install Grammarkdown highlighting and its light/dark CodeMirror base theme.
 *
 * The returned extension retokenizes when the document changes and stores decorations in the editor
 * state. It doesn't need a separate language parser and doesn't validate grammar productions.
 * Override cm-grammarkdown-* classes in the consuming editor to customize presentation.
 *
 * @returns A CodeMirror 6 extension containing the decoration state field and base theme.
 *
 * @example
 * ```ts
 * import { EditorView } from "@codemirror/view";
 * import { grammarkdownHighlight } from "@cssdoc/grammarkdown-codemirror";
 * new EditorView({ doc: "Name : Identifier", extensions: [grammarkdownHighlight()] });
 * ```
 */
export function grammarkdownHighlight(): Extension {
  return [
    highlights,
    EditorView.baseTheme({
      "&light .cm-grammarkdown-comment": { color: "#6a737d" },
      "&dark .cm-grammarkdown-comment": { color: "#a1a1aa" },
      "&light .cm-grammarkdown-prose": { color: "#22863a" },
      "&dark .cm-grammarkdown-prose": { color: "#85e89d" },
      "&light .cm-grammarkdown-directive, &light .cm-grammarkdown-keyword": { color: "#d73a49" },
      "&dark .cm-grammarkdown-directive, &dark .cm-grammarkdown-keyword": { color: "#f97583" },
      "&light .cm-grammarkdown-production, &light .cm-grammarkdown-nonterminal": {
        color: "#6f42c1",
      },
      "&dark .cm-grammarkdown-production, &dark .cm-grammarkdown-nonterminal": { color: "#b392f0" },
      "&light .cm-grammarkdown-terminal, &light .cm-grammarkdown-character-class": {
        color: "#032f62",
      },
      "&dark .cm-grammarkdown-terminal, &dark .cm-grammarkdown-character-class": {
        color: "#9ecbff",
      },
      "&light .cm-grammarkdown-parameter, &light .cm-grammarkdown-codepoint": { color: "#005cc5" },
      "&dark .cm-grammarkdown-parameter, &dark .cm-grammarkdown-codepoint": { color: "#79b8ff" },
      "&light .cm-grammarkdown-operator, &light .cm-grammarkdown-punct": { color: "#d73a49" },
      "&dark .cm-grammarkdown-operator, &dark .cm-grammarkdown-punct": { color: "#f97583" },
    }),
  ];
}
