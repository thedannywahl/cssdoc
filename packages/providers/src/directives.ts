/**
 * Inline suppression via CSS comment directives, in the spirit of `eslint-disable` / `stylelint-disable`.
 * Authors write them as CSS comments, so they ride along in embedded CSS too (the projection keeps
 * comments in place):
 *
 * - `/* cssdoc-disable [rules] *\/` … `/* cssdoc-enable [rules] *\/` — disable a block (all rules, or a list).
 * - `/* cssdoc-disable-line [rules] *\/` — the line the comment sits on.
 * - `/* cssdoc-disable-next-line [rules] *\/` — the following line.
 * - `/* cssdoc-expect-error [rules] *\/` — like disable-next-line, but a problem is *required*; if none
 *   appears, an `cssdoc-directive` diagnostic is raised (an unused expectation, like ts-expect-error).
 *
 * Any directive may carry a trailing ` - <reason>` explaining why the rule(s) are disabled, e.g.
 * `/* cssdoc-disable-line missing-summary - generated file, documented upstream *\/`. The reason is
 * captured on the {@link Directive} and otherwise ignored, so it never counts as a rule name.
 *
 * @module
 */
import { AUTHOR_RULE_NAMES, CssDocConfiguration, RULE_CATALOG } from "@cssdoc/core/lite";
import type { NamedRegExp } from "@cssdoc/regex";

import { tokenize, tokenTypes } from "./css-tokenizer.ts";
import { diagnosticSeverity } from "./diagnostic-severity.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { DEFAULT_RULE_SEVERITIES, type Diagnostic, type RuleSeverity } from "./types.ts";

/** Names the supported comment-based diagnostic suppression directives. */
type DirectiveKind = "disable" | "enable" | "disable-line" | "disable-next-line" | "expect-error";

/** Stores a parsed directive's target rules and source lines. */
interface Directive {
  kind: DirectiveKind;
  /** Rule ids the directive scopes to, or `null` for every rule. */
  rules: string[] | null;
  /** The author's justification, from a trailing ` - <reason>` on the directive, when present. */
  reason?: string;
  /** 1-based line the comment starts / ends on. */
  startLine: number;
  endLine: number;
}

/** One validated rule selection; absent tags select every diagnostic for the rule. */
interface DirectiveSelector {
  rule: string;
  tags?: readonly string[];
}

/** A directive whose rule selections have been validated and canonicalized. */
type ActiveDirective = Omit<Directive, "rules"> & { rules: DirectiveSelector[] | null };

/** Source-relative validation problem in one directive entry. */
interface DirectiveProblem {
  start: number;
  end: number;
  message: string;
}

/** A valid rule selection or its validation problems. */
type SelectorParseResult =
  | { selector: DirectiveSelector; problems: [] }
  | { problems: DirectiveProblem[] };

/** Catalog metadata used to check tag applicability. */
const SCOPED_RULES: Readonly<
  Record<string, { severity: RuleSeverity; tags?: "*" | readonly string[] }>
> = RULE_CATALOG;
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches suppression directive comments and captures their kind and rule list. */
const DIRECTIVE =
  /\/\*\s*cssdoc-(?<kind>(?:disable-next-line|disable-line|disable|enable|expect-error)\b)(?<rules>(?:[^*]|\*(?!\/))*)\*\//dgu as NamedRegExp<
    LocalCaptureNames["directives.DIRECTIVE"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Separates a trailing justification from a directive's rule list. */
const REASON_SEPARATOR = /\s-\s/u;
/** Matches whitespace separating directive entries. */
const RULE_WHITESPACE = /\s/u;
/** Rule IDs applicable to the CSS authoring hosts that process these directives. */
const AUTHOR_RULES: ReadonlySet<string> = new Set(AUTHOR_RULE_NAMES);

/** Splits directive entries without splitting tag lists inside parentheses. */
function directiveRuleTokens(text: string): Array<{ start: number; end: number }> {
  const tokens: Array<{ start: number; end: number }> = [];
  let start = -1;
  let depth = 0;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (depth === 0 && directiveSeparator(character)) {
      if (start !== -1) tokens.push({ start, end: index });
      start = -1;
      continue;
    }
    if (start === -1) start = index;
    depth = nextDirectiveDepth(character, depth);
  }
  if (start !== -1) tokens.push({ start, end: text.length });
  return tokens;
}

/** Keeps the invalid separator for a diagnostic but excludes its reason text from rule names. */
function directiveEntries(text: string): Array<{ start: number; end: number }> {
  const tokens = directiveRuleTokens(text);
  const reason = tokens.findIndex(({ start, end }) => text.slice(start, end) === "--");
  return reason === -1 ? tokens : tokens.slice(0, reason + 1);
}

/** Tracks nested parentheses while preserving unmatched closing tokens for validation. */
function nextDirectiveDepth(character: string, depth: number): number {
  if (character === "(") return depth + 1;
  if (character === ")" && depth > 0) return depth - 1;
  return depth;
}

/** Tests for a rule-entry separator outside a tag list. */
function directiveSeparator(character: string): boolean {
  return character === "," || RULE_WHITESPACE.test(character);
}

/** Finds recognized directive comments and retains their source offsets. */
function directiveMatches(source: string): Array<{ start: number; match: RegExpMatchArray }> {
  const matches: Array<{ start: number; match: RegExpMatchArray }> = [];
  tokenize(source, (type, start, end) => {
    if (type !== tokenTypes.Comment) return;
    const match = [...source.slice(start, end).matchAll(DIRECTIVE)][0];
    if (match?.index === 0) matches.push({ start, match });
  });
  return matches;
}

/** A completion position inside a scoped directive's tag list. */
export interface DirectiveTagCompletion {
  /** Inclusive source offset of the tag being edited. */
  start: number;
  /** Exclusive source offset of the tag being edited. */
  end: number;
  /** Valid canonical tag names, including `@` when the author typed it. */
  tags: string[];
}

/**
 * Find applicable tag completions inside a CSS directive, including an unfinished comment.
 *
 * @param source - CSS text, or a character-preserving projection of embedded CSS.
 * @param offset - Cursor offset in the supplied text.
 * @param configuration - Effective tag vocabulary.
 * @returns Completion context, or undefined outside a scoped directive.
 */
export function completeDirectiveTags(
  source: string,
  offset: number,
  configuration: CssDocConfiguration,
): DirectiveTagCompletion | undefined {
  const context = directiveTagContext(source, offset);
  if (!context) return undefined;
  const { partial, applicable } = context;
  const tagStart = offset - partial.length;
  let end = offset;
  while (end < source.length && directiveTagCharacter(source[end])) end++;
  const prefixAt = partial.startsWith("@") ? "@" : "";
  const tags = configuration.supportedTagDefinitions
    .filter(
      (tag) =>
        tag.syntaxKind !== "inline" &&
        tag.tagNameWithoutAt === tag.canonicalName &&
        (applicable === "*" || applicable.includes(tag.canonicalName)),
    )
    .map((tag) => `${prefixAt}${tag.canonicalName}`);
  return { start: tagStart, end, tags };
}

/** Finds the active rule and partially authored tag at the cursor. */
function directiveTagContext(
  source: string,
  offset: number,
): { partial: string; applicable: "*" | readonly string[] } | undefined {
  const prefix = source.slice(0, offset);
  const closed = `${prefix}*/`;
  const candidate = directiveMatches(closed).find(
    ({ start, match }) => start + match[0].length === closed.length,
  );
  if (!candidate) return undefined;
  const text = activeDirectiveEntry(candidate.match[2]);
  if (text === undefined) return undefined;
  const open = text.indexOf("(");
  if (open === -1 || text.includes(")", open + 1) || text.includes("(", open + 1)) return undefined;
  const applicable = SCOPED_RULES[text.slice(0, open)]?.tags;
  if (applicable === undefined) return undefined;
  const tagPart = text.slice(open + 1);
  const lastComma = tagPart.lastIndexOf(",");
  const partial = tagPart.slice(lastComma + 1).trimStart();
  if (RULE_WHITESPACE.test(partial)) return undefined;
  return { partial, applicable };
}

/** Finds the active rule entry without treating a reason as directive syntax. */
function activeDirectiveEntry(rules: string): string | undefined {
  if (rules.search(REASON_SEPARATOR) !== -1) return undefined;
  const entry = directiveEntries(rules).at(-1);
  return entry && entry.end === rules.length ? rules.slice(entry.start, entry.end) : undefined;
}

/** Whether a character can continue a directive tag identifier. */
function directiveTagCharacter(character: string): boolean {
  return "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-".includes(character);
}

/** Source range of a directive keyword or rule name. */
export interface DirectiveHighlight {
  /** Inclusive UTF-16 offset in the supplied CSS. */
  start: number;
  /** Exclusive UTF-16 offset in the supplied CSS. */
  end: number;
  /** Whether the range is the directive keyword, one rule entry, or a scoped tag. */
  role: "directive" | "directiveRule" | "directiveTag";
}

/**
 * Find directive syntax using the same recognition and reason boundary as diagnostics.
 *
 * @param source - CSS text or an individual CSS comment.
 * @param splitScopes - Highlight scoped tags separately from their rule names.
 * @returns Non-overlapping source-relative ranges in order.
 */
export function highlightDirectives(
  source: string,
  splitScopes: boolean = false,
): DirectiveHighlight[] {
  const result: DirectiveHighlight[] = [];
  for (const { start, match } of directiveMatches(source)) {
    const kind = match.indices?.[1];
    const rules = match.indices?.[2];
    if (!kind || !rules) throw new Error("Missing directive source offsets");
    result.push({
      start: start + kind[0] - "cssdoc-".length,
      end: start + kind[1],
      role: "directive",
    });
    const reasonAt = match[2].search(REASON_SEPARATOR);
    const ruleText = reasonAt < 0 ? match[2] : match[2].slice(0, reasonAt);
    for (const rule of directiveEntries(ruleText)) {
      const base = start + rules[0];
      const text = ruleText.slice(rule.start, rule.end);
      result.push(...directiveEntryHighlights(text, base + rule.start, splitScopes));
    }
  }
  return result;
}

/** Returns either a whole entry or its separate rule and tag ranges. */
function directiveEntryHighlights(
  text: string,
  start: number,
  splitScopes: boolean,
): DirectiveHighlight[] {
  const open = text.indexOf("(");
  return splitScopes && open !== -1
    ? directiveScopeHighlights(text, start, open)
    : [{ start, end: start + text.length, role: "directiveRule" }];
}

/** Splits a scoped rule into non-overlapping rule and tag ranges. */
function directiveScopeHighlights(text: string, start: number, open: number): DirectiveHighlight[] {
  const result: DirectiveHighlight[] = [];
  if (open > 0) result.push({ start, end: start + open, role: "directiveRule" });
  const end = text.endsWith(")") ? text.length - 1 : text.length;
  let offset = open + 1;
  for (const piece of text.slice(open + 1, end).split(",")) {
    const tag = piece.trim();
    if (tag) {
      const tagStart = start + offset + piece.indexOf(tag);
      result.push({ start: tagStart, end: tagStart + tag.length, role: "directiveTag" });
    }
    offset += piece.length + 1;
  }
  return result;
}

/** Returns the 1-based line containing a source offset. */
const lineAt = (source: string, index: number): number => {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i++) if (source[i] === "\n") line += 1;
  return line;
};

/** Parse every `cssdoc-*` directive comment out of a CSS source. */
export function parseDirectives(source: string): Directive[] {
  const out: Directive[] = [];
  for (const { start: at, match: m } of directiveMatches(source)) {
    const kind = m[1];
    switch (kind) {
      case "disable":
      case "enable":
      case "disable-line":
      case "disable-next-line":
      case "expect-error":
        break;
      default:
        throw new Error(`Unexpected cssdoc directive kind: ${kind}`);
    }
    // A ` - <reason>` suffix (space-hyphen-space) splits the justification off the rule list. Rule ids
    // never contain a standalone ` - `, so this can't swallow one (e.g. `missing-summary` is untouched).
    const reasonAt = m[2].search(REASON_SEPARATOR);
    const rulesPart = (reasonAt === -1 ? m[2] : m[2].slice(0, reasonAt)).trim();
    const reason = reasonAt === -1 ? undefined : m[2].slice(reasonAt + 3).trim();
    out.push({
      kind,
      rules: rulesPart
        ? directiveEntries(rulesPart).map(({ start, end }) => rulesPart.slice(start, end))
        : null,
      reason: reason || undefined,
      startLine: lineAt(source, at),
      endLine: lineAt(source, at + m[0].length - 1),
    });
  }
  return out;
}

/** Validates one rule and its optional comma-separated canonical tag list. */
function directiveSelector(raw: string, configuration: CssDocConfiguration): SelectorParseResult {
  const open = raw.indexOf("(");
  const rule = open === -1 ? raw : raw.slice(0, open);
  if (!AUTHOR_RULES.has(rule)) {
    return {
      problems: [{ start: 0, end: Math.max(rule.length, 1), message: invalidRuleMessage(rule) }],
    };
  }
  if (open === -1) return { selector: { rule }, problems: [] };
  if (!raw.endsWith(")") || raw.includes("(", open + 1) || raw.indexOf(")") !== raw.length - 1) {
    return {
      problems: [{ start: open, end: raw.length, message: "Invalid directive tag scope." }],
    };
  }
  const applicable = SCOPED_RULES[rule]?.tags;
  if (applicable === undefined) {
    return {
      problems: [
        { start: 0, end: rule.length, message: `Rule "${rule}" doesn't support tag scopes.` },
      ],
    };
  }
  return directiveTagScope(raw, rule, open, applicable, configuration);
}

/** Explains why a rule name cannot be used in authoring directives. */
function invalidRuleMessage(rule: string): string {
  if (rule === "--") return 'Use " - " to introduce a directive reason, not "--".';
  return Object.hasOwn(RULE_CATALOG, rule)
    ? `Rule "${rule}" doesn't apply to CSS authoring directives.`
    : `Unknown cssdoc rule "${rule}" in directive.`;
}

/** Resolves the selected tags or returns precise source-relative errors. */
function directiveTagScope(
  raw: string,
  rule: string,
  open: number,
  applicable: "*" | readonly string[],
  configuration: CssDocConfiguration,
): SelectorParseResult {
  const contents = raw.slice(open + 1, -1);
  const tags: string[] = [];
  const problems: DirectiveProblem[] = [];
  let offset = open + 1;
  for (const piece of contents.split(",")) {
    const text = piece.trim();
    const start = offset + piece.indexOf(text);
    const end = start + Math.max(text.length, 1);
    const definition = text ? configuration.tryGetTagDefinition(text) : undefined;
    if (!definition || definition.syntaxKind === "inline") {
      problems.push({ start, end, message: `Unknown block tag "${text}" in directive.` });
    } else if (applicable !== "*" && !applicable.includes(definition.canonicalName)) {
      problems.push({
        start,
        end,
        message: `Rule "${rule}" doesn't report for "@${definition.canonicalName}".`,
      });
    } else {
      tags.push(definition.canonicalName);
    }
    offset += piece.length + 1;
  }
  return problems.length > 0 ? { problems } : { selector: { rule, tags }, problems: [] };
}

/** Checks whether a directive applies to a rule and, where needed, its authored-tag scope. */
const scopesRule = (d: ActiveDirective, rule: string, tag?: string): boolean =>
  d.rules === null ||
  d.rules.some(
    (selector) =>
      selector.rule === rule &&
      (selector.tags === undefined || (tag !== undefined && selector.tags.includes(tag))),
  );

/** Determines whether a rule is disabled at a source line by block directives. */
function blockDisabled(
  block: ActiveDirective[],
  line: number,
  rule: string,
  tag?: string,
): boolean {
  let disabled = false;
  for (const directive of block) {
    if (directive.startLine > line) break;
    if (scopesRule(directive, rule, tag)) disabled = directive.kind === "disable";
  }
  return disabled;
}

/** Finds a line-scoped directive that applies to a diagnostic at the given line. */
function lineDirectiveFor(
  perLine: ActiveDirective[],
  line: number,
  rule: string,
  tag?: string,
): ActiveDirective | undefined {
  return perLine.find((directive) => {
    if (!scopesRule(directive, rule, tag)) return false;
    if (directive.kind === "disable-line") {
      return line >= directive.startLine && line <= directive.endLine;
    }
    return line === directive.endLine + 1;
  });
}

/**
 * Drop diagnostics suppressed by directive comments in `source`, and add a `cssdoc-directive`
 * diagnostic for invalid rule names and any `cssdoc-expect-error` that matched nothing.
 *
 * @param diagnostics - The diagnostics to filter (author-side, with CSS spans).
 * @param source - The CSS the diagnostics came from (the same text passed to the linter).
 * @param directiveSeverity - The configured severity for directive diagnostics.
 * @param configuration - Effective tag vocabulary for scoped directive validation.
 * @returns The surviving diagnostics.
 */
export function applyDirectives(
  diagnostics: Diagnostic[],
  source: string,
  directiveSeverity: RuleSeverity = DEFAULT_RULE_SEVERITIES["cssdoc-directive"],
  configuration?: CssDocConfiguration,
): Diagnostic[] {
  const parsed = parseDirectives(source);
  if (parsed.length === 0) return diagnostics;
  const effectiveConfiguration = configuration ?? new CssDocConfiguration();
  const directives = parsed.map((directive) => ({
    ...directive,
    rules:
      directive.rules === null
        ? null
        : directive.rules.flatMap((rule) => {
            const result = directiveSelector(rule, effectiveConfiguration);
            return "selector" in result ? [result.selector] : [];
          }),
  }));

  const block = directives
    .filter((d) => d.kind === "disable" || d.kind === "enable")
    .toSorted((a, b) => a.startLine - b.startLine);
  const perLine = directives.filter((d) => d.kind !== "disable" && d.kind !== "enable");
  const satisfied = new Set<ActiveDirective>();
  const kept = survivingDiagnostics(diagnostics, block, perLine, satisfied);
  kept.push(
    ...invalidRuleDiagnostics(
      source,
      perLine,
      block,
      satisfied,
      directiveSeverity,
      effectiveConfiguration,
    ),
  );
  const directiveDiagnostics = unusedExpectationDiagnostics(
    perLine,
    block,
    satisfied,
    directiveSeverity,
  );
  kept.push(...directiveDiagnostics.reverse());
  return kept;
}

/** Reports unregistered and inapplicable names without broadening directive scope. */
function invalidRuleDiagnostics(
  source: string,
  perLine: ActiveDirective[],
  block: ActiveDirective[],
  satisfied: Set<ActiveDirective>,
  severity: RuleSeverity,
  configuration: CssDocConfiguration,
): Diagnostic[] {
  if (severity === "off") return [];
  const diagnostics: Diagnostic[] = [];
  for (const range of highlightDirectives(source)) {
    if (range.role !== "directiveRule") continue;
    const rule = source.slice(range.start, range.end);
    const parsed = directiveSelector(rule, configuration);
    for (const problem of parsed.problems) {
      const start = range.start + problem.start;
      const line = lineAt(source, start);
      if (suppressDirectiveDiagnostic(line, perLine, block, satisfied)) continue;
      diagnostics.push(
        invalidRuleDiagnostic(
          source,
          problem.message,
          start,
          problem.end - problem.start,
          line,
          severity,
        ),
      );
    }
  }
  return diagnostics;
}

/** Builds the source-located diagnostic for one invalid directive rule. */
function invalidRuleDiagnostic(
  source: string,
  message: string,
  start: number,
  length: number,
  line: number,
  severity: RuleSeverity,
): Diagnostic {
  const end = start + length;
  const column = start - source.lastIndexOf("\n", start - 1);
  const endLine = lineAt(source, end);
  const endColumn = end - source.lastIndexOf("\n", end - 1);
  return {
    aspect: "directive",
    rule: "cssdoc-directive",
    message,
    severity: diagnosticSeverity(severity),
    span: {
      start: { line, column },
      end: { line: endLine, column: endColumn },
    },
  };
}

/** Filters suppressed diagnostics and records which expectations matched a diagnostic. */
function survivingDiagnostics(
  diagnostics: Diagnostic[],
  block: ActiveDirective[],
  perLine: ActiveDirective[],
  satisfied: Set<ActiveDirective>,
): Diagnostic[] {
  const kept: Diagnostic[] = [];
  for (const diagnostic of diagnostics) {
    const line = diagnostic.span?.start.line;
    if (line === undefined) {
      kept.push(diagnostic);
      continue;
    }
    const lineHit = lineDirectiveFor(perLine, line, diagnostic.rule, diagnostic.tag);
    if (lineHit) {
      satisfied.add(lineHit);
      continue;
    }
    if (!blockDisabled(block, line, diagnostic.rule, diagnostic.tag)) kept.push(diagnostic);
  }
  return kept;
}

/** Creates diagnostics for unsatisfied expectations not themselves suppressed. */
function unusedExpectationDiagnostics(
  perLine: ActiveDirective[],
  block: ActiveDirective[],
  satisfied: Set<ActiveDirective>,
  severity: RuleSeverity,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (severity === "off") return diagnostics;
  for (const directive of perLine.toReversed()) {
    if (
      directive.kind !== "expect-error" ||
      directive.rules?.length === 0 ||
      satisfied.has(directive)
    ) {
      continue;
    }
    if (suppressDirectiveDiagnostic(directive.startLine, perLine, block, satisfied)) continue;
    diagnostics.push(unusedExpectationDiagnostic(directive, severity));
  }
  return diagnostics;
}

/** Checks whether a directive diagnostic is suppressed by another directive. */
function suppressDirectiveDiagnostic(
  line: number,
  perLine: ActiveDirective[],
  block: ActiveDirective[],
  satisfied: Set<ActiveDirective>,
): boolean {
  const lineHit = lineDirectiveFor(perLine, line, "cssdoc-directive");
  if (lineHit) {
    satisfied.add(lineHit);
    return true;
  }
  return blockDisabled(block, line, "cssdoc-directive");
}

/** Creates the diagnostic reported for an expectation with no matching problem. */
function unusedExpectationDiagnostic(
  directive: ActiveDirective,
  severity: RuleSeverity,
): Diagnostic {
  return {
    aspect: "directive",
    rule: "cssdoc-directive",
    message: "Unused cssdoc-expect-error: no cssdoc problem was reported on the following line.",
    span: {
      start: { line: directive.startLine, column: 1 },
      end: { line: directive.endLine, column: 2 },
    },
    severity: diagnosticSeverity(severity),
  };
}
