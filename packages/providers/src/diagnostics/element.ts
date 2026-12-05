import { parseElementToken } from "@cssdoc/core/lite";
import { HTML_CUSTOM_ELEMENT_NAME } from "@cssdoc/regex";
import { KNOWN_ELEMENTS, OBSOLETE_ELEMENTS } from "@cssdoc/spec";

import type { Diagnostic } from "../types.ts";
import {
  authoredTagRange,
  enabledAuthoredGrammarTag,
  grammarDiagnostic,
  headerArgumentWithoutMetadata,
  type AuthoredTag,
} from "./grammar.ts";

/** Case-normalized known HTML elements. */
const knownElements = new Set(KNOWN_ELEMENTS.map((name) => name.toLowerCase()));
/** Case-normalized obsolete HTML elements. */
const obsoleteElements = new Set(OBSOLETE_ELEMENTS.map((name) => name.toLowerCase()));

/** Selects the diagnostic for an obsolete or unrecognized element name. */
function elementRule(name: string): string | undefined {
  if (obsoleteElements.has(name)) return "obsolete-element";
  if (!knownElements.has(name) && HTML_CUSTOM_ELEMENT_NAME.exec(name)?.[0] !== name) {
    return "unknown-element";
  }
  return undefined;
}

/** Checks a single element term and preserves its authored source range. */
function elementDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  term: string,
  start: number,
): Diagnostic | undefined {
  const selection = parseElementToken(term.startsWith("!") ? term.slice(1) : term);
  if (selection?.kind !== "tag") return undefined;
  const { name } = selection;
  const rule = elementRule(name);
  if (!rule) return undefined;
  return grammarDiagnostic(
    rule,
    rule === "obsolete-element"
      ? `Element "${name}" is obsolete.`
      : `Element "${name}" isn't a known element or valid custom element name.`,
    recordName,
    start === -1 ? tag.span : authoredTagRange(tag, start, start + term.length),
    "element",
  );
}

/** Checks well-formed element names against the web platform's element lists. */
export function elementNameDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  if (tag.canonicalName !== "element" || !enabledAuthoredGrammarTag(tag)) return [];
  const diagnostics: Diagnostic[] = [];
  let cursor = tag.text.indexOf("@") + tag.name.length + 1;
  for (const item of headerArgumentWithoutMetadata(tag).split(",")) {
    const term = item.trim();
    const start = tag.text.indexOf(term, cursor);
    if (start !== -1) cursor = start + term.length;
    const diagnostic = elementDiagnostic(tag, recordName, term, start);
    if (diagnostic) diagnostics.push(diagnostic);
  }
  return diagnostics;
}
