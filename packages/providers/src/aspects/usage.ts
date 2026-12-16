import { splitPartArg } from "@cssdoc/core";
import type { ClassUsage, CssDocIndex } from "@cssdoc/index";
import { AT_CHAR, DOT_CHAR, GREATER_THAN_CHAR, LESS_THAN_CHAR } from "@cssdoc/regex";

import type { Diagnostic } from "../types.ts";
import { warn } from "./diagnostics.ts";
import { stripDot } from "./selector-matching.ts";

/** Recognizes custom-element tag names. */
const CUSTOM_ELEMENT: RegExp = /^[a-z][\d._a-z]*-[\d\-._a-z]+$/u;

// ── consumer-side state / element usage ───────────────────────────────────────────────────────

/** A component class used on an element disallowed by the record's default `@element` profile. */
export function checkElementUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  if (!usage.base || usage.token !== usage.base) return [];
  if (!usage.elementName) return [];
  const entry = index.componentForClass(usage.base);
  if (!entry) return [];
  const profile = entry.elements?.default;
  if (!profile) return [];

  const element = usage.elementName.toLowerCase();
  // `@element` models HTML elements/groups; custom elements are out of scope.
  if (CUSTOM_ELEMENT.exec(element) !== null) return [];

  const allowed = profile.any
    ? !profile.exclude.includes(element)
    : profile.allowed.includes(element);
  if (allowed) return [];

  return [
    warn({
      aspect: "element",
      rule: "disallowed-element",
      message: `"${entry.className ?? entry.name}" is not documented for ${LESS_THAN_CHAR}${element}${GREATER_THAN_CHAR} by ${AT_CHAR}element constraints.`,
      record: entry.name,
      span: usage.loc,
    }),
  ];
}

/** A host-document class that looks like a state (via `statePrefixes`) but isn't a documented state. */
export function checkStateUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  if (!usage.base) return [];
  const entry = index.componentForClass(usage.base);
  if (!entry) return [];
  const name = stripDot(usage.token);
  if (entry.states.some((s) => s.name === name)) return [];
  return [
    warn({
      aspect: "state",
      rule: "unknown-state",
      message: `"${DOT_CHAR}${name}" is not a documented state of "${entry.name}".`,
      record: entry.name,
      span: usage.loc,
    }),
  ];
}

/** A host-document class that looks like a BEM element (`base<sep>…`) but isn't a documented part. */
export function checkPartUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[] {
  if (!usage.base) return [];
  const entry = index.componentForClass(usage.base);
  if (!entry) return [];
  const name = stripDot(usage.token);
  const known = entry.parts.some(
    (p) =>
      (p.selector ? splitPartArg(p.selector).name : p.name) === name ||
      (p.pattern && index.matcher.matchesModifier(p.name, name)) ||
      p.modifiers?.some(
        (m) => m.name === name || (m.pattern && index.matcher.matchesModifier(m.name, name)),
      ),
  );
  if (known) return [];
  return [
    warn({
      aspect: "part",
      rule: "unknown-part",
      message: `"${DOT_CHAR}${name}" is not a documented part of "${entry.name}".`,
      record: entry.name,
      span: usage.loc,
    }),
  ];
}
