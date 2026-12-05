/**
 * Match a CSS value against a registered custom property's `@property` `syntax` descriptor, using
 * css-tree's lexer. This is what lets the value rules reject `--gap: red` when `--gap` is declared
 * `<length>`. Values that are runtime-substituted (`var()`, `env()`) or CSS-wide keywords can't be
 * validated statically, so they're skipped rather than flagged (we never warn on what we can't check).
 * Function names are decoded first, so an escaped name like `\76 ar(` is skipped too. A mismatch is
 * skipped as well when the value uses a function the lexer doesn't define, a vendor-prefixed name,
 * or a function whose spec grammar still has placeholder keywords.
 *
 * @module
 */

import { CSS_SUBSTITUTION_FUNCTION, CSS_VENDOR_PREFIX, CSS_WIDE_KEYWORD } from "@cssdoc/regex";
import { type CssNode, type Lexer, fork, ident, parse, walk } from "css-tree";

import { CSS_SYNTAX, UNVERIFIED_FUNCTIONS } from "./generated/css-syntax.ts";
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

/** Functions whose spec grammar uses placeholder keywords, so a mismatch is skipped. */
const UNVERIFIED = new Set(UNVERIFIED_FUNCTIONS);

/**
 * Lists a value's function names, with CSS escapes decoded and lowercased, or returns null when
 * css-tree can't parse the value.
 */
function functionNames(value: string): string[] | null {
  let ast: CssNode;
  try {
    ast = parse(value, { context: "value" });
  } catch {
    return null;
  }
  const names: string[] = [];
  walk(ast, (node) => {
    if (node.type === "Function") names.push(ident.decode(node.name).toLowerCase());
  });
  return names;
}

/**
 * Whether a mismatch comes from something the lexer can't judge: a function it doesn't define, a
 * vendor-prefixed name, or a spec grammar with placeholder keywords.
 */
function uncheckable(lexer: Lexer, value: string, functions: string[]): boolean {
  return (
    CSS_VENDOR_PREFIX.test(value) ||
    functions.some((name) => UNVERIFIED.has(name) || !lexer.getType(`${name}()`))
  );
}

/** The result of matching a value against a syntax. */
export interface SyntaxMatch {
  /** Whether the value conforms. True when skipped — we don't flag what we can't check. */
  ok: boolean;
  /**
   * True when the value couldn't be checked statically: universal `*`, a substitution function, a
   * CSS-wide keyword, or a mismatch involving an unknown, vendor-prefixed, or placeholder function.
   */
  skipped: boolean;
}

/** The result for a value that can't be checked statically. */
const SKIPPED: SyntaxMatch = Object.freeze({ ok: true, skipped: true });

/**
 * Returns the value's function names when the pair can be checked, or null when the syntax is
 * universal or invalid, or the value is empty, a CSS-wide keyword, or uses a substitution function.
 */
function checkableFunctions(syntax: string, value: string): string[] | null {
  if (!syntax || syntax === "*" || propertySyntaxError(syntax)) return null;
  if (!value || CSS_WIDE_KEYWORD.test(value) || CSS_SUBSTITUTION_FUNCTION.test(value)) return null;
  const functions = functionNames(value);
  // An escaped name such as `\76 ar(` is still `var()`.
  if (functions?.some((name) => CSS_SUBSTITUTION_FUNCTION.test(`${name}(`))) return null;
  return functions;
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
  const functions = checkableFunctions(s, v);
  const lexer = functions && lexerFor(s);
  if (!functions || !lexer) return SKIPPED;
  // css-tree reports a match by leaving `error` null.
  try {
    const result = lexer.matchProperty(PROBE, v);
    if (result.error === null) return { ok: true, skipped: false };
    return uncheckable(lexer, v, functions) ? SKIPPED : { ok: false, skipped: false };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Bad syntax reference:")) return SKIPPED;
    throw error;
  }
}
