import { highlightDirectives } from "@cssdoc/providers";

import {
  AUTHOR_RULE_NAME_SET,
  LEGACY_RULE_ALIASES,
  LEGACY_SCOPED_RULE_ALIASES,
  LEGACY_REMOVED_TAG_SETTINGS,
} from "./settings.ts";
import type { SourceMigrationEdit, SourceMigrationIssue } from "./source.ts";

/** Exact legacy directive renames, indexed without inherited object properties. */
const DIRECTIVE_RULE_RENAMES = new Map(Object.entries(LEGACY_RULE_ALIASES));
/** Collects safe renames and source-mapped review issues from directive rule names. */
export function inspectDirectiveRules(source: string): {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
} {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  for (const token of highlightDirectives(source)) {
    if (token.role !== "directiveRule") continue;
    const rule = source.slice(token.start, token.end);
    const replacement = directiveRuleReplacement(rule);
    if (replacement !== undefined) {
      edits.push({ ...token, text: replacement });
      continue;
    }
    const open = rule.indexOf("(");
    if (!AUTHOR_RULE_NAME_SET.has(open === -1 ? rule : rule.slice(0, open))) {
      issues.push({
        code: "unsupported-legacy-syntax",
        reason: `Directive rule "${rule}" isn't a registered authoring rule; review it instead of changing its suppression scope.`,
        start: token.start,
        end: token.end,
      });
    }
  }
  issues.push(...inspectRemovedDirectiveTags(source));
  return { edits, issues };
}

/** Reports directive tag scopes that no longer exist in the 1.0 grammar. */
function inspectRemovedDirectiveTags(source: string): SourceMigrationIssue[] {
  const issues: SourceMigrationIssue[] = [];
  for (const token of highlightDirectives(source, true)) {
    if (token.role !== "directiveTag") continue;
    const tag = source.slice(token.start, token.end);
    const bare = tag.startsWith("@") ? tag.slice(1) : tag;
    if (!LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) continue;
    issues.push({
      code: "unsupported-legacy-syntax",
      reason: `Directive tag "${tag}" was removed; review the suppression scope.`,
      start: token.start,
      end: token.end,
    });
  }
  return issues;
}

/** Maps an exact legacy directive name to its equivalent 1.0 selector. */
function directiveRuleReplacement(rule: string): string | undefined {
  const replacement = DIRECTIVE_RULE_RENAMES.get(rule);
  if (replacement !== undefined) return replacement;
  const scoped = Object.hasOwn(LEGACY_SCOPED_RULE_ALIASES, rule)
    ? LEGACY_SCOPED_RULE_ALIASES[rule]
    : undefined;
  return scoped ? `${scoped.rule}(${scoped.tags.join(", ")})` : undefined;
}
