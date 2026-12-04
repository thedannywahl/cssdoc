import { isAbsolute, matchesGlob, relative, sep } from "node:path";

import { mergeStringMap } from "./merge.ts";
import type {
  AuthoredParserSettings,
  AuthoredRuleSeverities,
  AuthoredRuleSeveritiesByTag,
  ResolvedRuleOverrideBlock,
  RuleSeverityOverride,
} from "./types.ts";

/** Matches a source path against an override relative to the declaring config. */
export function matchesOverride(
  override: ResolvedRuleOverrideBlock,
  absoluteFilePath: string,
): boolean {
  const relativeFilePath = relative(override.basePath, absoluteFilePath).split(sep).join("/");
  return (
    relativeFilePath !== ".." &&
    !relativeFilePath.startsWith("../") &&
    !isAbsolute(relativeFilePath) &&
    override.files.some((pattern) =>
      matchesGlob(relativeFilePath, pattern.startsWith("./") ? pattern.slice(2) : pattern),
    )
  );
}

/** Applies authored severities, clearing explicit settings where requested. */
export function applyRuleSeverities(
  target: Record<string, RuleSeverityOverride>,
  authored: AuthoredRuleSeverities,
): void {
  mergeStringMap(target, authored);
}

/** Applies canonical-tag severity maps, preserving omission and explicit resets. */
export function applyTagRuleSeverities(
  target: Record<string, Record<string, RuleSeverityOverride>>,
  authored: AuthoredRuleSeveritiesByTag | undefined,
): void {
  if (authored === null) {
    for (const tag of Object.keys(target)) delete target[tag];
    return;
  }
  if (authored === undefined) return;
  for (const [tag, rules] of Object.entries(authored)) {
    applyTagRuleSeverity(target, tag, rules);
  }
}

/** Applies one tag's rules and removes empty effective maps after resets. */
function applyTagRuleSeverity(
  target: Record<string, Record<string, RuleSeverityOverride>>,
  tag: string,
  rules: AuthoredRuleSeverities | null,
): void {
  if (rules === null) {
    delete target[tag];
    return;
  }
  const severities = target[tag] ?? {};
  target[tag] = severities;
  applyRuleSeverities(severities, rules);
  if (Object.keys(severities).length === 0) delete target[tag];
}

/** A later general severity supersedes an earlier per-tag severity for the same rule. */
export function supersedeTagSeverities(
  target: Record<string, Record<string, RuleSeverityOverride>>,
  authored: Readonly<Record<string, RuleSeverityOverride | null | undefined>> | null,
): void {
  if (authored === null) return;
  for (const [rule, severity] of Object.entries(authored)) {
    if (severity === null || severity === undefined) continue;
    for (const [tag, severities] of Object.entries(target)) {
      delete severities[rule];
      if (Object.keys(severities).length === 0) delete target[tag];
    }
  }
}

/** Applies replacement and reset semantics to source lists across config layers. */
export function resolveSources(
  layers: readonly AuthoredParserSettings[],
): readonly string[] | undefined {
  let sources: readonly string[] | undefined;
  for (const layer of layers) {
    if (layer.sources !== undefined) sources = layer.sources ?? undefined;
  }
  return sources === undefined ? undefined : [...sources];
}
