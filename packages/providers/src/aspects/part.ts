import { splitAstPartArg } from "@cssdoc/core";
import { matchSelectorSubject } from "@cssdoc/core/selectors";
import {
  memberKey,
  validateSelectorMemberSubject,
  type CssDocIndex,
  type RecordInfo,
} from "@cssdoc/index";
import { AT_CHAR, DOT_CHAR } from "@cssdoc/regex";

import type { Diagnostic, ResolvedNaming } from "../types.ts";
import { scaffoldDocLine, warn } from "./diagnostics.ts";
import { matchesSelectorDefinition } from "./selector-matching.ts";

// ── part ────────────────────────────────────────────────────────────────────────────────────────

/** Reports a part with no description or authored selector coverage. */
function undocumentedPartDiagnostic(info: RecordInfo, name: string): Diagnostic | undefined {
  const selector = `${DOT_CHAR}${name}`;
  const covered = [...info.authoredParts.values()].some(
    (authored) => matchSelectorSubject(selector, [authored], "part") === "found",
  );
  if (covered) return undefined;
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
  const tags = info.authoredDocTags?.filter(
    (tag) => tag.canonicalName === "part" && tag.known && tag.enabled,
  );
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

/** Reports authored part selectors absent from the record's CSS. */
function authoredPartDiagnostics(info: RecordInfo): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const { name, selector, span } of authoredPartDeclarations(info)) {
    const subjectStatus = validateSelectorMemberSubject(selector, "part");
    if (subjectStatus === "unsupported") continue;
    if (subjectStatus === "invalid") {
      result.push(
        warn({
          aspect: "part",
          rule: "invalid-surface-subject",
          tag: "part",
          message: `Invalid @part subject ${JSON.stringify(selector)}.`,
          record: info.entry.name,
          span: span ?? info.authoredPartLines.get(name) ?? info.span,
        }),
      );
      continue;
    }
    if (partSelectorDefined(info, selector)) continue;
    result.push(
      warn({
        aspect: "part",
        rule: "surface-not-found",
        tag: "part",
        message: `Documented part "${selector}" of "${info.entry.name}" is not defined by any selector.`,
        record: info.entry.name,
        span: span ?? info.authoredPartLines.get(name) ?? info.span,
      }),
    );
  }
  return result;
}

/** Checks documented part descriptions and configured naming conventions. */
function documentedPartDiagnostics(
  info: RecordInfo,
  naming: ResolvedNaming | undefined,
): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const documentedPart of info.entry.parts) {
    if (!documentedPart.description?.trim()) {
      const diagnostic = undocumentedPartDiagnostic(info, documentedPart.name);
      if (diagnostic) result.push(diagnostic);
    }
    const diagnostic = partNameDiagnostic(info, documentedPart.name, naming);
    if (diagnostic) result.push(diagnostic);
  }
  return result;
}

/** Check class-based part documentation and optional naming conventions. */
export function partModel(index: CssDocIndex, naming?: ResolvedNaming): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const info of index.records) {
    out.push(...documentedPartDiagnostics(info, naming), ...authoredPartDiagnostics(info));
  }
  return out;
}
