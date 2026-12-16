import type { CssDocConfiguration, CssDocEntry, CssInterpolationRange } from "@cssdoc/core";
import { resolveParser, type CssDialect, type CssParse } from "@cssdoc/dialects";
import type { CssDocIndex, CssValueSites, SourceSpan } from "@cssdoc/index";
import { lintIndexedCssDocs } from "@cssdoc/lint-core";
import type {
  Diagnostic,
  RuleSeverities,
  RuleSeveritiesByTag,
  UndocumentedSelectorReference,
} from "@cssdoc/providers";
import { isRuleId } from "@cssdoc/rules";
import { ruleDocsUrl } from "@cssdoc/rules/docs";

import type { ConfigScope, LspDiagnostic, LspRange } from "./types.ts";

/** Deferred parser-backed evidence for the current host source. */
type UndocumentedReferences = (
  entries: readonly CssDocEntry[],
) => readonly UndocumentedSelectorReference[];

/**
 * Restore a masked interpolation in a diagnostic message. `projected` is the CSS the linter saw
 * (interpolations blanked to filler); `source` is the original document. Since the projection is
 * character-for-character with the source, the token at `projected.indexOf(maskedName)` occupies the
 * same offsets in `source`, where it still reads `${…}`. No-op when there's nothing masked (direct CSS,
 * or the token isn't found).
 */
function unmask(
  message: string,
  maskedName: string | undefined,
  projected: string,
  source: string,
): string {
  if (!maskedName || source === projected) return message;
  const at = projected.indexOf(maskedName);
  if (at === -1) return message;
  const original = source.slice(at, at + maskedName.length);
  return original === maskedName ? message : message.split(maskedName).join(original);
}

/** Convert a 1-based PostCSS {@link SourceSpan} to a 0-based LSP range. */
function spanToRange(span: SourceSpan): LspRange {
  return {
    start: {
      line: Math.max(0, span.start.line - 1),
      character: Math.max(0, span.start.column - 1),
    },
    end: { line: Math.max(0, span.end.line - 1), character: Math.max(0, span.end.column - 1) },
  };
}

/** Translates a shared lint diagnostic back to the editor's source coordinates. */
function authoringDiagnostic(d: Diagnostic, text: string, source: string): LspDiagnostic {
  return {
    range: d.span
      ? spanToRange(d.span)
      : { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } },
    message: unmask(d.message, d.data?.maskedName, text, source),
    severity: d.severity === "error" ? 1 : 2,
    code: d.rule,
    ...(isRuleId(d.rule) ? { codeDescription: { href: ruleDocsUrl(d.rule) } } : {}),
  };
}

/** Selects file-specific global rule settings, falling back to the scope defaults. */
export function severitiesForPath(scope: ConfigScope, path?: string): RuleSeverities {
  return path ? (scope.severitiesForFile?.(path) ?? scope.severities) : scope.severities;
}

/** Selects file-specific tag rule settings when a document path is available. */
function tagSeveritiesForPath(scope: ConfigScope, path?: string): RuleSeveritiesByTag | undefined {
  return path ? scope.tagSeveritiesForFile?.(path) : scope.tagSeverities;
}

/** Selects lint-only file policies while retaining the project membership policy. */
function lintPolicyForPath(scope: ConfigScope, path?: string) {
  const policy = path ? scope.lintPolicyForFile?.(path) : undefined;
  return {
    naming: policy?.naming ?? scope.naming,
    structureIgnore: policy ? policy.ruleOptions.structureIgnore : scope.structureIgnore,
    ruleOptions: {
      ...(policy?.ruleOptions ?? scope.ruleOptions),
      ...(scope.membership ? { membership: scope.membership } : {}),
    },
  };
}

/** Convert recoverable CSS syntax errors into editor diagnostics; propagate unexpected failures. */
function cssParserDiagnostic(error: unknown): LspDiagnostic {
  if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
  const line = "line" in error && typeof error.line === "number" ? Math.max(0, error.line - 1) : 0;
  const character =
    "column" in error && typeof error.column === "number" ? Math.max(0, error.column - 1) : 0;
  return {
    range: { start: { line, character }, end: { line, character } },
    message: error.message,
    severity: 1,
    code: "cssdoc-parser",
  };
}

/**
 * Lint an open stylesheet against its governing scope: doc hygiene + registered-property checks.
 * `source` is the original document text; it differs from `text` only for embedded hosts, where `text`
 * is the CSS projection (interpolations masked). The projection is character-for-character with the
 * source, so a diagnostic's `maskedName` — the masked class token — can be restored for display by
 * slicing `source` at the token's offset (found in `text`).
 */
export function cssDiagnostics(
  text: string,
  path: string | undefined,
  dialect: CssDialect,
  source: string,
  scopeForPath: (path?: string) => ConfigScope,
  documentIndex: (
    text: string,
    path: string | undefined,
    dialect: CssDialect,
    configuration: CssDocConfiguration | undefined,
    parse: CssParse,
    cacheKey: string,
    interpolations?: readonly CssInterpolationRange[],
    recordEndOffsets?: readonly number[],
  ) => { index: CssDocIndex; valueSites: CssValueSites },
  parseOverride?: () => CssParse,
  cacheKey = "",
  interpolations?: readonly CssInterpolationRange[],
  recordEndOffsets?: readonly number[],
  undocumentedSelectorReferences?: UndocumentedReferences,
): LspDiagnostic[] {
  try {
    const scope = scopeForPath(path);
    const severities = severitiesForPath(scope, path);
    const policy = lintPolicyForPath(scope, path);
    let selectedParser: CssParse | undefined;
    const parse: CssParse = (input) =>
      (selectedParser ??= parseOverride?.() ?? resolveParser(dialect))(input);
    const { index, valueSites } = documentIndex(
      text,
      path,
      dialect,
      scope.configuration,
      parse,
      cacheKey,
      interpolations,
      recordEndOffsets,
    );
    const context = scope.lintContext?.(path, source, index);
    const diags = lintIndexedCssDocs(text, {
      index,
      configuration: scope.configuration,
      siblingIndex: context?.siblingIndex ?? scope.siblingIndex ?? scope.index,
      referenceLookup: context?.referenceLookup,
      severities,
      naming: policy.naming,
      structureIgnore: policy.structureIgnore,
      ruleOptions: policy.ruleOptions,
      ruleSeveritiesByTag: tagSeveritiesForPath(scope, path),
      providerScopeComplete: context?.complete ?? scope.providerScopeComplete,
      interpolations,
      valueSites,
      undocumentedSelectorReferences,
    });
    return diags.map((diagnostic) => authoringDiagnostic(diagnostic, text, source));
  } catch (error) {
    return [cssParserDiagnostic(error)];
  }
}
