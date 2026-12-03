/**
 * Match a CSS value against a registered custom property's `@property` `syntax` descriptor, using
 * css-tree's lexer. This is what lets the value rules reject `--gap: red` when `--gap` is declared
 * `<length>`. Values that are runtime-substituted (`var()`, `env()`) or CSS-wide keywords can't be
 * validated statically, so they're skipped rather than flagged (we never warn on what we can't check).
 *
 * @module
 */

import { CSS_SUBSTITUTION_FUNCTION, CSS_WIDE_KEYWORD } from "@cssdoc/regex";
import { type Lexer, fork } from "css-tree";

import { CSS_SYNTAX } from "./generated/css-syntax.ts";
import { propertySyntaxError } from "./property-syntax.ts";

// css-tree matches values against *property* grammars, so we register the syntax under a throwaway
// property name and match against that. Forked lexers are cached per syntax string.
/** Temporary property name used to register custom syntax descriptors with css-tree. */
const PROBE = "-cssdoc-syntax-probe";
/** Reuses the spec data when compiling each descriptor. */
const baseSyntax = fork(CSS_SYNTAX);

/** Caches css-tree lexers, including null for syntax descriptors that cannot be parsed. */
const lexerCache = new Map<string, Lexer | null>();

/** Returns a cached lexer for a syntax descriptor, or null when it cannot be compiled. */
function lexerFor(syntax: string): Lexer | null {
  const cached = lexerCache.get(syntax);
  if (cached !== undefined) return cached;
  let lexer: Lexer | null;
  try {
    lexer = baseSyntax.fork({ properties: { [PROBE]: syntax } }).lexer;
  } catch {
    lexer = null; // unparseable syntax — treat as "can't check"
  }
  lexerCache.set(syntax, lexer);
  return lexer;
}

/** The result of matching a value against a syntax. */
export interface SyntaxMatch {
  /** Whether the value conforms. True when skipped — we don't flag what we can't check. */
  ok: boolean;
  /** True when the value couldn't be checked statically (universal `*`, `var()`/`env()`, CSS-wide keyword). */
  skipped: boolean;
}

/**
 * Whether `value` conforms to a `@property` `syntax` string (e.g. `<length>`, `<color> | none`,
 * `<length>+`). Universal syntax (`*`), substitution values, and CSS-wide keywords are skipped.
 *
 * @param syntax - The `@property` `syntax` descriptor.
 * @param value - The CSS value to check.
 * @returns Whether it matches, and whether the check was skipped.
 */
export function matchesSyntax(syntax: string, value: string): SyntaxMatch {
  const s = syntax.trim();
  const v = value.trim();
  if (!s || s === "*" || propertySyntaxError(s)) return { ok: true, skipped: true };
  if (!v || CSS_WIDE_KEYWORD.test(v) || CSS_SUBSTITUTION_FUNCTION.test(v)) {
    return { ok: true, skipped: true };
  }
  const lexer = lexerFor(s);
  if (!lexer) return { ok: true, skipped: true };
  // css-tree reports a match by leaving `error` null.
  try {
    const result = lexer.matchProperty(PROBE, v);
    return { ok: result.error === null, skipped: false };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Bad syntax reference:")) {
      return { ok: true, skipped: true };
    }
    throw error;
  }
}
