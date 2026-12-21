import {
  isStandalonePartUnion,
  selectorPartClassNames,
  selectorPartFamilyName,
  splitAstPartArg,
} from "@cssdoc/core";
import { matchSelectorSubject } from "@cssdoc/core/selectors";
import {
  memberKey,
  validateSelectorMemberSubject,
  type CssDocIndex,
  type RecordInfo,
} from "@cssdoc/index";
import { AT_CHAR, DOT_CHAR } from "@cssdoc/regex";

import { isEnabledAuthoredTag } from "../diagnostics/grammar.ts";
import type { Diagnostic, ResolvedNaming } from "../types.ts";
import { scaffoldDocLine, warn } from "./diagnostics.ts";
import { matchesSelectorDefinition } from "./selector-matching.ts";

// ── part ────────────────────────────────────────────────────────────────────────────────────────

/** Reports a part with no description or authored selector coverage. */
function undocumentedPartDiagnostic(
  info: RecordInfo,
  name: string,
  index: CssDocIndex,
): Diagnostic | undefined {
  const selector = `${DOT_CHAR}${name}`;
  const covered = [...info.authoredParts.values()].some(
    (authored) => matchSelectorSubject(selector, [authored], "part") === "found",
  );
  const coveredByFamily = info.entry.parts.some(
    (part) =>
      part.pattern &&
      part.name !== name &&
      (part.description?.trim().length ?? 0) > 0 &&
      index.matcher.matchesModifier(part.name, name),
  );
  if (covered || coveredByFamily) return undefined;
  return warn({
    aspect: "part",
    rule: "undocumented-surface",
    tag: "part",
    message: `Part "${selector}" of "${info.entry.name}" has no ${AT_CHAR}part description.`,
    record: info.entry.name,
    span:
      info.memberSpans.get(memberKey("part", name)) ??
      info.authoredPartLines.get(name) ??
      info.span,
    fix: scaffoldDocLine(info.span, `${AT_CHAR}part ${selector} — TODO.`),
  });
}

/** Reports a part name that violates the configured naming rule. */
function partNameDiagnostic(
  info: RecordInfo,
  name: string,
  naming: ResolvedNaming | undefined,
): Diagnostic | undefined {
  if (!naming?.part || naming.part.test(name)) return undefined;
  return warn({
    aspect: "part",
    rule: "part-name-case",
    message: `Part "${DOT_CHAR}${name}" of "${info.entry.name}" doesn't match the configured name case.`,
    record: info.entry.name,
    span: info.memberSpans.get(memberKey("part", name)) ?? info.span,
  });
}

/** Keeps each source tag separate even when documentation names repeat. */
function authoredPartDeclarations(info: RecordInfo) {
  const tags = info.authoredDocTags?.filter((tag) => isEnabledAuthoredTag(tag, "part"));
  return tags
    ? tags.map((tag) => ({ ...splitAstPartArg(tag.argument), span: tag.span }))
    : [...info.authoredParts].map(([name, selector]) => ({
        name,
        selector,
        span: info.authoredPartLines.get(name),
      }));
}

/** Matches an authored subject against source selectors or legacy selector text. */
function partSelectorDefined(info: RecordInfo, selector: string): boolean {
  return (
    (info.selectorSources !== undefined &&
      matchSelectorSubject(selector, info.selectorSources, "part") === "found") ||
    matchesSelectorDefinition(info.selectorText, selector)
  );
}

/** Reports a compound that identifies more than one CSS-derived part. */
function ambiguousPartDiagnostic(
  info: RecordInfo,
  selector: string,
  span: Diagnostic["span"],
): Diagnostic | undefined {
  const classes = new Set(selectorPartClassNames(selector));
  const partNames = info.cssPartNames ?? info.entry.parts.map((part) => part.name);
  if (partNames.filter((name) => classes.has(name)).length < 2) return undefined;
  return warn({
    aspect: "part",
    rule: "ambiguous-surface",
    tag: "part",
    message: `Documented part "${selector}" matches multiple CSS-derived parts.`,
    record: info.entry.name,
    span,
  });
}

/** Reports an invalid authored part subject. */
function invalidPartDiagnostic(
  info: RecordInfo,
  selector: string,
  location: Diagnostic["span"],
): Diagnostic {
  return warn({
    aspect: "part",
    rule: "invalid-surface-subject",
    tag: "part",
    message: `Invalid @part subject ${JSON.stringify(selector)}.`,
    record: info.entry.name,
    span: location,
  });
}

/** Whether a wildcard family is already represented by a patterned part. */
function authoredPartFamilyIsRecorded(info: RecordInfo, family: string | undefined): boolean {
  return Boolean(family && info.entry.parts.some((part) => part.pattern && part.name === family));
}

/** Checks one authored part selector against its CSS-backed surfaces. */
function authoredPartDiagnostic(
  info: RecordInfo,
  { name, selector, span }: ReturnType<typeof authoredPartDeclarations>[number],
): Diagnostic | undefined {
  const family = selectorPartFamilyName(selector);
  if (authoredPartFamilyIsRecorded(info, family)) return undefined;
  const subjectStatus = validateSelectorMemberSubject(selector, "part");
  const location = span ?? info.authoredPartLines.get(name) ?? info.span;
  // A wildcard family is a single class selector, never a standalone :is() union.
  if (!family) {
    if (subjectStatus === "unsupported") return undefined;
    if (subjectStatus === "invalid" || isStandalonePartUnion(selector)) {
      return invalidPartDiagnostic(info, selector, location);
    }
    if (partSelectorDefined(info, selector)) {
      return ambiguousPartDiagnostic(info, selector, location);
    }
  }
  return warn({
    aspect: "part",
    rule: "surface-not-found",
    tag: "part",
    message: `Documented part "${selector}" of "${info.entry.name}" is not defined by any selector.`,
    record: info.entry.name,
    span: location,
  });
}

/** Reports authored part selectors absent from the record's CSS. */
function authoredPartDiagnostics(info: RecordInfo): Diagnostic[] {
  return authoredPartDeclarations(info).flatMap((declaration) => {
    const diagnostic = authoredPartDiagnostic(info, declaration);
    return diagnostic ? [diagnostic] : [];
  });
}

/** Checks documented part descriptions and configured naming conventions. */
function documentedPartDiagnostics(
  info: RecordInfo,
  naming: ResolvedNaming | undefined,
  index: CssDocIndex,
): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const documentedPart of info.entry.parts) {
    if (!documentedPart.description?.trim()) {
      const diagnostic = undocumentedPartDiagnostic(info, documentedPart.name, index);
      if (diagnostic) result.push(diagnostic);
    }
    const diagnostic = documentedPart.pattern
      ? undefined
      : partNameDiagnostic(info, documentedPart.name, naming);
    if (diagnostic) result.push(diagnostic);
  }
  return result;
}

/** Check class-based part documentation and optional naming conventions. */
export function partModel(index: CssDocIndex, naming?: ResolvedNaming): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const info of index.records) {
    out.push(...documentedPartDiagnostics(info, naming, index), ...authoredPartDiagnostics(info));
  }
  return out;
}
