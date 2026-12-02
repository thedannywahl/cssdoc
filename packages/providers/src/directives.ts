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
import {
  AUTHOR_RULE_NAMES,
  LEGACY_RULE_ALIASES,
  LEGACY_SCOPED_RULE_ALIASES,
  RULE_CATALOG,
} from "@cssdoc/core/lite";
import type { NamedRegExp } from "@cssdoc/regex";

import { tokenize, tokenTypes } from "./css-tokenizer.ts";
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
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Matches suppression directive comments and captures their kind and rule list. */
const DIRECTIVE =
  /\/\*\s*cssdoc-(?<kind>(?:disable-next-line|disable-line|disable|enable|expect-error)\b)(?<rules>[^*]*)\*\//dgu as NamedRegExp<
    LocalCaptureNames["directives.DIRECTIVE"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Separates a trailing justification from a directive's rule list. */
const REASON_SEPARATOR = /\s-\s/u;
/** Matches whitespace separating directive entries. */
const RULE_WHITESPACE = /\s/u;
/** Rule IDs applicable to the CSS authoring hosts that process these directives. */
const AUTHOR_RULES: ReadonlySet<string> = new Set([
  ...AUTHOR_RULE_NAMES,
  ...Object.keys(LEGACY_SCOPED_RULE_ALIASES),
  ...Object.keys(LEGACY_RULE_ALIASES),
]);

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

/** Source range of a directive keyword or rule name. */
export interface DirectiveHighlight {
  /** Inclusive UTF-16 offset in the supplied CSS. */
  start: number;
  /** Exclusive UTF-16 offset in the supplied CSS. */
  end: number;
  /** Whether the range is the directive keyword or one rule name. */
  role: "directive" | "directiveRule";
}

/**
 * Find directive syntax using the same recognition and reason boundary as diagnostics.
 *
 * @param source - CSS text or an individual CSS comment.
 * @returns Non-overlapping source-relative ranges in order.
 */
export function highlightDirectives(source: string): DirectiveHighlight[] {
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
      result.push({
        start: start + rules[0] + rule.start,
        end: start + rules[0] + rule.end,
        role: "directiveRule",
      });
    }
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

/** Rule names that preserve the diagnostic's exact tag scope. */
function applicableDirectiveRuleNames(rule: string, tag?: string): string[] {
  const names = [rule];
  for (const [legacyName, currentName] of Object.entries(LEGACY_RULE_ALIASES)) {
    if (currentName === rule) names.push(legacyName);
  }
  if (tag !== undefined) {
    for (const [legacyName, target] of Object.entries(LEGACY_SCOPED_RULE_ALIASES)) {
      if (target.rule === rule && target.tags.includes(tag)) names.push(legacyName);
    }
  }
  return names;
}

/** Checks whether a directive applies to a rule and, where needed, its authored-tag scope. */
const scopesRule = (d: Directive, rule: string, tag?: string): boolean =>
  d.rules === null ||
  applicableDirectiveRuleNames(rule, tag).some((candidate) => d.rules?.includes(candidate));

/** Tracks block-wide suppression and per-rule exceptions. */
interface BlockDirectiveState {
  all: boolean;
  disabled: Set<string>;
  exceptions: Set<string>;
}

/** Applies an opening or closing block directive to the active suppression state. */
function applyBlockDirective(state: BlockDirectiveState, directive: Directive): void {
  if (directive.kind === "disable" && directive.rules === null) {
    state.all = true;
    state.exceptions.clear();
    return;
  }
  if (directive.kind === "enable" && directive.rules === null) {
    state.all = false;
    state.disabled.clear();
    state.exceptions.clear();
    return;
  }
  updateBlockRules(state, directive);
}

/** Updates disabled-rule sets for a rule-specific block directive. */
function updateBlockRules(state: BlockDirectiveState, directive: Directive): void {
  for (const rule of directive.rules ?? []) {
    if (directive.kind === "disable") {
      if (state.all) state.exceptions.delete(rule);
      else state.disabled.add(rule);
    } else if (state.all) {
      state.exceptions.add(rule);
    } else {
      state.disabled.delete(rule);
    }
  }
}

/** Determines whether a rule is disabled at a source line by block directives. */
function blockDisabled(block: Directive[], line: number, rule: string, tag?: string): boolean {
  const state: BlockDirectiveState = {
    all: false,
    disabled: new Set<string>(),
    exceptions: new Set<string>(),
  };
  for (const directive of block) {
    if (directive.startLine > line) break;
    applyBlockDirective(state, directive);
  }
  const names = applicableDirectiveRuleNames(rule, tag);
  return state.all
    ? !names.some((name) => state.exceptions.has(name))
    : names.some((name) => state.disabled.has(name));
}

/** Finds a line-scoped directive that applies to a diagnostic at the given line. */
function lineDirectiveFor(
  perLine: Directive[],
  line: number,
  rule: string,
  tag?: string,
): Directive | undefined {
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
 * @returns The surviving diagnostics.
 */
export function applyDirectives(
  diagnostics: Diagnostic[],
  source: string,
  directiveSeverity: RuleSeverity = DEFAULT_RULE_SEVERITIES["cssdoc-directive"],
): Diagnostic[] {
  const parsed = parseDirectives(source);
  if (parsed.length === 0) return diagnostics;
  const directives = parsed.map((directive) => ({
    ...directive,
    rules:
      directive.rules === null ? null : directive.rules.filter((rule) => AUTHOR_RULES.has(rule)),
  }));

  const block = directives
    .filter((d) => d.kind === "disable" || d.kind === "enable")
    .toSorted((a, b) => a.startLine - b.startLine);
  const perLine = directives.filter((d) => d.kind !== "disable" && d.kind !== "enable");
  const satisfied = new Set<Directive>();
  const kept = survivingDiagnostics(diagnostics, block, perLine, satisfied);
  kept.push(...invalidRuleDiagnostics(source, perLine, block, satisfied, directiveSeverity));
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
  perLine: Directive[],
  block: Directive[],
  satisfied: Set<Directive>,
  severity: RuleSeverity,
): Diagnostic[] {
  if (severity === "off") return [];
  const diagnostics: Diagnostic[] = [];
  for (const range of highlightDirectives(source)) {
    if (range.role !== "directiveRule") continue;
    const rule = source.slice(range.start, range.end);
    if (AUTHOR_RULES.has(rule)) continue;
    const line = lineAt(source, range.start);
    if (suppressDirectiveDiagnostic(line, perLine, block, satisfied)) continue;
    diagnostics.push(invalidRuleDiagnostic(source, rule, range.start, line, severity));
  }
  return diagnostics;
}

/** Builds the source-located diagnostic for one invalid directive rule. */
function invalidRuleDiagnostic(
  source: string,
  rule: string,
  start: number,
  line: number,
  severity: RuleSeverity,
): Diagnostic {
  const column = start - source.lastIndexOf("\n", start - 1);
  return {
    aspect: "directive",
    rule: "cssdoc-directive",
    message:
      rule === "--"
        ? 'Use " - " to introduce a directive reason, not "--".'
        : Object.hasOwn(RULE_CATALOG, rule)
          ? `Rule "${rule}" doesn't apply to CSS authoring directives.`
          : `Unknown cssdoc rule "${rule}" in directive.`,
    severity: severity === "error" ? "error" : "warning",
    span: {
      start: { line, column },
      end: { line, column: column + rule.length },
    },
  };
}

/** Filters suppressed diagnostics and records which expectations matched a diagnostic. */
function survivingDiagnostics(
  diagnostics: Diagnostic[],
  block: Directive[],
  perLine: Directive[],
  satisfied: Set<Directive>,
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
  perLine: Directive[],
  block: Directive[],
  satisfied: Set<Directive>,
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
  perLine: Directive[],
  block: Directive[],
  satisfied: Set<Directive>,
): boolean {
  const lineHit = lineDirectiveFor(perLine, line, "cssdoc-directive");
  if (lineHit) {
    satisfied.add(lineHit);
    return true;
  }
  return blockDisabled(block, line, "cssdoc-directive");
}

/** Creates the diagnostic reported for an expectation with no matching problem. */
function unusedExpectationDiagnostic(directive: Directive, severity: RuleSeverity): Diagnostic {
  return {
    aspect: "directive",
    rule: "cssdoc-directive",
    message: "Unused cssdoc-expect-error: no cssdoc problem was reported on the following line.",
    span: {
      start: { line: directive.startLine, column: 1 },
      end: { line: directive.endLine, column: 2 },
    },
    severity: severity === "error" ? "error" : "warning",
  };
}
